「25分タイマーを作るだけ」のつもりが、クロスタブ同期・ロック機構・二段階記録まで実装することになった話。

ポモドーロタイマーは仕組みが単純に見える。25分カウントダウンして、通知して、記録する。
でも「ブラウザで動く、ちゃんとしたやつ」を作ろうとした瞬間に、想定外の問題が次々と出てきた。

- リロードしたらタイマーがリセットされる
- 別タブで開いたら二重に通知が飛ぶ
- バックグラウンドでタブを放置したらカウントがズレる
- 完了と同時に記録が走るが、集中度はその後に選んでほしい

この記事では、Pomovue というポモドーロ × タイムトラッキングアプリで実装したタイマーの設計を、コードと設計の意図を交えて解説する。

---

## 1. 完成形の紹介

Pomovue のポモドーロタイマーは以下の機能を持つ。

- **タイマーの開始・一時停止・再開・中断**
- **25分作業 → 5分休憩サイクル**
- **ブラウザリロード後の状態復元**（localStorage）
- **タブを閉じていた間の時間を補正**（`visibilitychange`）
- **複数タブ間の状態同期**（`storage` イベント）
- **タイマー完了時の自動 TimeEntry 記録**（focusLevel: null）
- **完了モーダルで集中度を後から PATCH**（2段階設計）
- **重複通知・重複記録の防止**（localStorage ロック）
- **通知**（Service Worker 経由、詳細は [zenn-article-06](./zenn-article-06.md) で解説）

技術スタックは Next.js 16 (App Router) + TypeScript + React Context。状態管理にサードパーティライブラリは使わず、React の `useState` / `useRef` / `useEffect` だけで実装している。

---

## 2. 全体アーキテクチャ — なぜ 1 つの巨大 hook ではなく 5 つに分けたか

最初の実装は単一の `usePomodoroTimer` hook にすべての処理を詰め込んでいた。200行を超えた頃から、テストが書きにくく、バグの原因が追いにくくなってきた。

リファクタリングで採用した設計は「**Provider Hook 分割**」。`PomodoroProvider` は統合と組み立てのみを担当し、各関心事を独立した hook に委譲する。

```
src/features/pomodoro-timer/
├── context/
│   ├── PomodoroContext.tsx   # 型定義・Context 生成
│   └── PomodoroProvider.tsx  # 統合・状態管理・操作関数
├── hooks/provider/
│   ├── usePomodoroInterval.ts    # setInterval カウントダウン
│   ├── usePomodoroHydration.ts   # localStorage 永続化・復元・タブ間同期
│   ├── usePomodoroSession.ts     # TimeEntry 自動記録・集中度 PATCH
│   ├── usePomodoroNotification.ts # デスクトップ通知・サウンド
│   └── useWakeLock.ts            # 画面スリープ防止
└── lib/
    └── pomodoro-storage.ts  # localStorage 操作の純粋関数
```

各 hook の責務はこうなっている。

| hook | 責務 |
|------|------|
| `usePomodoroInterval` | 1秒カウントダウン、ゼロ到達時の処理分岐 |
| `usePomodoroHydration` | localStorage 保存・復元、タブ復帰補正、タブ間同期 |
| `usePomodoroSession` | TimeEntry 自動作成、集中度 PATCH、セッション完了コールバック |
| `usePomodoroNotification` | デスクトップ通知、サウンド再生 |
| `useWakeLock` | Screen Wake Lock API によるスリープ防止 |

分割の基準は「**テスト境界**」。タイマーのカウントダウン（Interval）と localStorage 操作（Hydration）は独立してテストできる。分割することで各 hook に `vi.useFakeTimers()` や `localStorage` モックを個別に適用できるようになった。

`PomodoroProvider` はこれらを組み合わせて Context に提供するだけ。

```tsx
// project/src/features/pomodoro-timer/context/PomodoroProvider.tsx

const { sessionStartRef, autoRecord, updateFocusLevel } = usePomodoroSession({ ... });
const { fireNotification } = usePomodoroNotification();
const { isHydrated } = usePomodoroHydration({ ... });
const { requestWakeLock, releaseWakeLock } = useWakeLock({ state, isPaused });
const { clearTimer } = usePomodoroInterval({ ... });
```

---

## 3. PomodoroState の型設計 — `timeRemaining` と `startedAt` の二重管理の理由

```tsx
// project/src/features/pomodoro-timer/context/PomodoroContext.tsx

export type PomodoroState = {
  status: Status;
  taskId: string | null;
  taskTitle: string;
  goalId: string | null;
  goalColor: string | null;
  timeRemaining: number;   // 残り秒数（表示用）
  totalDuration: number;   // セッションの総秒数
  sessionCount: number;    // 完了セッション数
  startedAt: string | null; // セッション開始時刻（ISO 8601）
};
```

`timeRemaining` と `startedAt` の両方を持つのは、それぞれ別の目的があるから。

**`timeRemaining`** は UI 表示に使う。数値を直接円形プログレスバーに渡せばいい。

**`startedAt`** はリロード・タブ復帰時の「正確な残り時間の再計算」に使う。setInterval は必ずしも 1000ms 間隔で動くわけではない。長時間バックグラウンドにいたタブが復帰したとき、`timeRemaining` の累積値は実際の経過時間とずれている。

`startedAt` があれば次の式で正確に再計算できる。

```ts
// project/src/features/pomodoro-timer/lib/pomodoro-storage.ts

export const recalculateTimeRemaining = (state: PomodoroState): number => {
  if (!state.startedAt) return state.timeRemaining;
  const elapsed = Math.floor((Date.now() - new Date(state.startedAt).getTime()) / 1000);
  return Math.max(0, state.totalDuration - elapsed);
};
```

`startedAt` が `null` の場合は一時停止中を意味する。一時停止したとき `startedAt` を `null` にリセットし、再開時に「現在時刻 - 経過済み秒数」で `startedAt` を逆算してセットする。

```tsx
// project/src/features/pomodoro-timer/context/PomodoroProvider.tsx

// 一時停止: startedAt を null に
const pausePomodoro = useCallback(() => {
  setIsPaused(true);
  setState((prev) => ({ ...prev, startedAt: null }));
  // ... 省略 ...
}, [releaseWakeLock]);

// 再開: 経過済み秒数を差し引いて startedAt を逆算
const resumePomodoro = useCallback(() => {
  const { totalDuration, timeRemaining } = state;
  const elapsed = totalDuration - timeRemaining;
  const resumeAt = new Date(now.getTime() - elapsed * 1000);
  setState((prev) => ({ ...prev, startedAt: resumeAt.toISOString() }));
  setIsPaused(false);
  // ... 省略 ...
}, [state, requestWakeLock]);
```

この設計により、`startedAt` だけ見れば「そのセッションが何時に（仮想的に）始まったか」が常に分かる。

---

## 4. ステータス遷移の設計

ステータスは 3 つ。

```tsx
// project/src/features/pomodoro-timer/context/PomodoroContext.tsx

export const POMODORO_STATUS = {
  IDLE: "idle",
  WORKING: "working",
  BREAK: "break",
} as const;
```

遷移図はこうなっている。

```
[idle]
  ↓ startPomodoro()
[working]
  ↓ 25分経過 or 手動完了
[working / timeRemaining=0] → 完了モーダル表示
  ↓ startBreak()
[break]
  ↓ 5分経過 or stopBreak()
[idle]

[working] → stopPomodoro() → 中断確認モーダル → [idle]
[working] → pausePomodoro() → [working / isPaused=true]
[working / isPaused=true] → resumePomodoro() → [working]
```

`isPaused` はステータスとは別の State として持つ。「一時停止中の WORKING」という状態は `status === "working" && isPaused === true` で表現し、ステータスを増やさずに済むようにしている。

中断時（`stopPomodoro`）は、中断した時点での経過時間を `InterruptionModal` に渡して確認させる。ユーザーが「記録する」を選んだ場合のみ TimeEntry を作成する。

```tsx
// project/src/features/pomodoro-timer/context/PomodoroProvider.tsx

const stopPomodoro = useCallback(() => {
  const isNotWorking = state.status !== POMODORO_STATUS.WORKING;
  if (isNotWorking) return;

  const elapsedSeconds = state.totalDuration - state.timeRemaining;
  const interruptedDurationMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
  // ... 省略 ...
  setInterruptedMinutes(interruptedDurationMinutes);
  setShowInterruptionModal(true);
  resetTimer();
}, [state.status, state.totalDuration, state.timeRemaining, state.taskId, resetTimer]);
```

---

## 5. setInterval カウントダウン — `pendingZeroRef` パターン

タイマーの心臓部は `usePomodoroInterval`。1秒ごとに `timeRemaining` をデクリメントし、ゼロに到達したら完了処理を実行する。

**設計上の制約**: React の `setState` updater 関数の中で副作用（通知・API 呼び出し）を実行してはいけない。

これが問題になる。ゼロ到達を検知する最も自然な場所は updater 関数の中だが、そこで直接 `autoRecord()` を呼ぶのは React のルール違反になる（Strict Mode でのダブル実行や、将来的な concurrent features との相性問題）。

解決策が `pendingZeroRef` パターン。

```ts
// project/src/features/pomodoro-timer/hooks/provider/usePomodoroInterval.ts

const pendingZeroRef = useRef(false);

intervalRef.current = setInterval(() => {
  // 1. 純粋な状態更新のみ（副作用なし）
  setState((prev) => {
    const next = decrementTime(prev);
    if (hasTimerReachedZero(prev, next)) {
      pendingZeroRef.current = true;          // フラグだけ立てる
      snapshotRef.status = prev.status;       // ゼロ時の値をスナップショット
      snapshotRef.taskId = prev.taskId;
      snapshotRef.sessionCount = prev.sessionCount;
    }
    return next;
  });

  // 2. setState の外で副作用を実行
  if (!pendingZeroRef.current) return;
  pendingZeroRef.current = false;
  // ... リセット処理 ...

  handleTimerZeroReached(
    snapshotRef.status,
    snapshotRef.taskId,
    snapshotRef.sessionCount,
    isRestored,
  );
}, 1000);
```

`snapshotRef` が必要な理由：`setInterval` のコールバックは closure を参照するが、`setState` の updater 内の `prev` は最新の React state のスナップショット。`snapshotRef` に updater 内の値を書き出すことで、updater の外から最新の `taskId` や `status` を安全に参照できる。

`decrementTime` と `hasTimerReachedZero` は純粋関数として切り出してある。

```ts
// project/src/features/pomodoro-timer/hooks/provider/usePomodoroInterval.ts

const decrementTime = (prev: PomodoroState): PomodoroState => {
  if (prev.status === POMODORO_STATUS.IDLE) return prev;
  const next = prev.timeRemaining <= 1 ? 0 : prev.timeRemaining - 1;
  return { ...prev, timeRemaining: next };
};

const hasTimerReachedZero = (prev: PomodoroState, next: PomodoroState): boolean =>
  next.timeRemaining === 0 && prev.timeRemaining > 0;
```

:::message
`setState` updater の中での副作用実行は避けること。フラグを使って updater の外に処理を移すのが React の作法。
この設計が生まれた背景には、最初に「updater の中で直接副作用を呼ぶ」実装をして問題が起きた経験がある。詳しくは [zenn-article-05](./zenn-article-05.md) で解説している。
:::

---

## 6. localStorage 永続化 — 保存 / 復元 / ハイドレーション

### 保存ロジック

```ts
// project/src/features/pomodoro-timer/lib/pomodoro-storage.ts

export const STORAGE_KEY = "pomovue:pomodoro";

export const saveState = (state: PomodoroState): void => {
  if (typeof window === "undefined") return;
  if (state.status === POMODORO_STATUS.IDLE) {
    localStorage.removeItem(STORAGE_KEY);  // idle は保存しない
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
};
```

idle 状態のときはキーを削除する。「何も保存されていない = idle」として扱えるので、復元ロジックがシンプルになる。

### 復元ロジック

```ts
// project/src/features/pomodoro-timer/lib/pomodoro-storage.ts

export const loadState = (): PomodoroState | null => {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    return JSON.parse(stored) as PomodoroState;
  } catch {
    // データ破損時はクリアしてユーザーに通知
    localStorage.removeItem(STORAGE_KEY);
    toast.error("タイマーの保存データが破損していたためリセットしました", {
      duration: 5000,
    });
    return null;
  }
};
```

JSON が破損していた場合（ストレージ容量超過時に起きることがある）は、黙って `null` を返すのではなく、ユーザーにトーストで通知して破損データを削除する。

### ハイドレーション処理

マウント時に一度だけ復元する。**ハイドレーション前は `saveState` を呼ばない**ことが重要。マウント直後の初期状態（`initialState`）が localStorage を上書きしてしまうのを防ぐ。

```ts
// project/src/features/pomodoro-timer/hooks/provider/usePomodoroHydration.ts

const [isHydrated, setIsHydrated] = useState<boolean>(false);

// 1. 復元
useEffect(() => {
  let cancelled = false;
  Promise.resolve(loadState()).then((saved) => {
    if (cancelled) return;
    if (saved) {
      restoreState(saved, setState, setShowCompletionModal);
    }
    setIsHydrated(true);
  });
  return () => { cancelled = true; };
}, []);

// 2. 永続化（ハイドレーション前はスキップ）
useEffect(() => {
  if (!isHydrated) return;
  saveState(state);
}, [state, isHydrated]);
```

`cancelled` フラグは `useEffect` の cleanup で非同期処理を安全にキャンセルするための慣用パターン。Promise が resolve する前にアンマウントされた場合に setState を呼ばないようにする。

復元時には `recalculateTimeRemaining` で残り時間を再計算してから state にセットする。

```ts
// project/src/features/pomodoro-timer/hooks/provider/usePomodoroHydration.ts

const restoreState = (
  saved: PomodoroState,
  setState: React.Dispatch<React.SetStateAction<PomodoroState>>,
  setShowCompletionModal: React.Dispatch<React.SetStateAction<boolean>>,
): void => {
  if (saved.status === POMODORO_STATUS.IDLE) return;

  const remaining = recalculateTimeRemaining(saved);

  if (remaining > 0) {
    setState({ ...saved, timeRemaining: remaining });
    return;
  }

  // WORKING が時間切れ → 完了モーダルを表示
  if (saved.status === POMODORO_STATUS.WORKING) {
    deletePomodoroSchedule();
    setState({ ...saved, timeRemaining: 0 });
    setShowCompletionModal(true);
  }
};
```

---

## 7. `visibilitychange` でタブ復帰時の再計算

setInterval はバックグラウンドタブでは throttle される（モダンブラウザでは約 1分に 1回程度）。10分タブを放置して戻ってきたら `timeRemaining` は 9分以上ずれていることになる。

`visibilitychange` イベントで補正する。

```ts
// project/src/features/pomodoro-timer/hooks/provider/usePomodoroHydration.ts

const recalculateOnVisible = (prev: PomodoroState): PomodoroState => {
  if (prev.status === POMODORO_STATUS.IDLE || !prev.startedAt) return prev;
  const remaining = recalculateTimeRemaining(prev);
  return { ...prev, timeRemaining: Math.max(0, remaining) };
};

useEffect(() => {
  const handleVisibilityChange = () => {
    if (document.visibilityState !== "visible" || isPaused) return;
    setState((prev) => {
      const next = recalculateOnVisible(prev);
      // タブ非表示中にゼロに到達していた場合
      if (prev.timeRemaining > 0 && next.timeRemaining === 0) {
        queueMicrotask(() => {
          onVisibilityZeroRef.current?.(prev.status, prev.taskId, prev.sessionCount);
        });
      }
      return next;
    });
  };
  document.addEventListener("visibilitychange", handleVisibilityChange);
  return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
}, [isPaused, setState, onVisibilityZeroRef]);
```

**タブ非表示中にゼロに到達した場合**（バックグラウンドでタイマーが終了した場合）は、`onVisibilityZeroRef` コールバックを `queueMicrotask` で発火する。`queueMicrotask` を使う理由は、`setState` updater の外で非同期的に実行する必要があるため。

`onVisibilityZeroRef` は `PomodoroProvider` から `usePomodoroInterval` と `usePomodoroHydration` の橋渡し役として渡す。

```tsx
// project/src/features/pomodoro-timer/context/PomodoroProvider.tsx

const onVisibilityZeroRef = useRef<
  ((status: string, taskId: string | null, sessionCount: number) => void) | null
>(null);

// usePomodoroHydration が visibilitychange でゼロ検知 → このコールバックを呼ぶ
// usePomodoroInterval がこのコールバックを登録する
```

---

## 8. `storage` イベントによるクロスタブ同期

同じユーザーが複数タブでアプリを開いている場合、一方のタブでタイマーを開始したら他のタブにも反映させたい。`storage` イベントを使う。

```ts
// project/src/features/pomodoro-timer/hooks/provider/usePomodoroHydration.ts

useEffect(() => {
  const handleStorageChange = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return;

    // 他タブで削除された → リセット
    if (!e.newValue) {
      setState(initialState);
      setIsPaused(false);
      setShowCompletionModal(false);
      return;
    }

    const synced = parseStorageEvent(e.newValue);
    if (!synced) return;

    const remaining = recalculateTimeRemaining(synced);

    // ここが重要: 完了済みの状態は同期しない
    if (synced.status === POMODORO_STATUS.WORKING && remaining <= 0) {
      return;
    }

    setState((prev) => {
      // 自タブが IDLE なら他タブからの同期を無視
      if (prev.status === POMODORO_STATUS.IDLE && synced.status !== POMODORO_STATUS.IDLE) {
        return prev;
      }
      return { ...synced, timeRemaining: Math.max(0, remaining) };
    });
  };
  window.addEventListener("storage", handleStorageChange);
  return () => window.removeEventListener("storage", handleStorageChange);
}, [setState, setIsPaused, setShowCompletionModal]);
```

**「何を同期しないか」の設計**が重要なポイント。

| 状況 | 同期するか | 理由 |
|------|-----------|------|
| 他タブでタイマー開始 | する | 複数タブで同じタイマーを見たい |
| 他タブで一時停止 | する | 操作を即時反映させたい |
| 他タブでタイマー完了（WORKING & remaining=0） | **しない** | 完了モーダル＋花吹雪が再トリガーされるため |
| 他タブで IDLE に戻った | する | リセットを反映させたい |
| 自タブが IDLE、他タブが WORKING | **しない** | 自タブでリセット済みなら上書きしない |

完了状態を同期しない理由は実装コメントにも書いた通り。同期してしまうと、完了した瞬間に全タブで完了モーダルが開き、セッション記録も重複して走ってしまう。

---

## 9. タブ間ロック — 重複記録・重複通知の防止

複数タブが同じタイマーを監視している場合、タイマーがゼロに到達した瞬間に全タブが同時に「通知を発火しよう」「TimeEntry を記録しよう」と動く。

これを防ぐのが **localStorage を使ったロック機構**。

```ts
// project/src/features/pomodoro-timer/hooks/provider/usePomodoroInterval.ts

const NOTIFICATION_LOCK_KEY = "pomovue:notification:lock";
const NOTIFICATION_LOCK_TTL = 3000; // ms

const acquireNotificationLock = (): boolean => {
  const now = Date.now();
  const last = localStorage.getItem(NOTIFICATION_LOCK_KEY);
  if (last && now - Number(last) < NOTIFICATION_LOCK_TTL) return false;
  localStorage.setItem(NOTIFICATION_LOCK_KEY, String(now));
  return true;
};

const AUTO_RECORD_LOCK_KEY = "pomovue:auto-record:lock";
const AUTO_RECORD_LOCK_TTL = 5000;

const acquireAutoRecordLock = (): boolean => {
  const now = Date.now();
  const last = localStorage.getItem(AUTO_RECORD_LOCK_KEY);
  if (last && now - Number(last) < AUTO_RECORD_LOCK_TTL) return false;
  localStorage.setItem(AUTO_RECORD_LOCK_KEY, String(now));
  return true;
};
```

「最初に書き込んだタブが勝つ」という楽観的ロック。`TTL` 以内に書き込まれた記録があれば、後から来たタブはスキップする。

通知と自動記録で TTL を分けている。通知は 3秒で十分（ほぼ同時に発火するため）、自動記録は API 呼び出しが含まれるため余裕を持って 5秒にしている。

タブ内の重複も防ぐ。

```ts
// project/src/features/pomodoro-timer/hooks/provider/usePomodoroInterval.ts

const notificationFiredRef = useRef<boolean>(false);
const autoRecordFiredRef = useRef<boolean>(false);

const notifyOnceIfEligible = (isRestored: boolean, type: NotificationType): boolean => {
  if (isRestored) return false;              // 復元ゼロはスキップ
  if (notificationFiredRef.current) return false; // タブ内で発火済み
  if (!acquireNotificationLock()) return false;   // 他タブがロック取得済み

  notificationFiredRef.current = true;
  fireNotificationRef.current(type);
  return true;
};
```

3層のガードになっている。

1. `isRestored` フラグ：ページリロード復元時はスキップ
2. `notificationFiredRef`：同一タブ内での重複防止
3. `acquireNotificationLock()`：タブ間での重複防止

---

## 10. 完了時の自動記録フロー（2段階設計）

タイマー完了時の記録フローは意図的に 2段階に分けている。

### なぜ2段階か

ポモドーロ完了直後にユーザーに「集中度」を問うモーダルを表示したい。でも「集中度を選ぶまで記録されない」だと、モーダルを閉じ忘れたまま席を離れたら記録が残らない。

解決策: **完了と同時に即座に記録 → 後から集中度を PATCH**。

```
タイマーゼロ到達
    ↓
autoRecord(): TimeEntry 作成（focusLevel: null）
    ↓
完了モーダル表示（花吹雪 + 集中度選択）
    ↓
ユーザーが集中度を選択
    ↓
updateFocusLevel(): 既存 TimeEntry に PATCH
```

### 自動記録（Stage 1）

```ts
// project/src/features/pomodoro-timer/hooks/provider/usePomodoroSession.ts

const autoRecord = useCallback(
  async (taskId: string, sessionCount: number) => {
    // 二重記録防止（タブ内ガード）
    if (autoRecordedEntryIdRef.current) return;

    const newCount = sessionCount + 1;
    const startedAt =
      sessionStartRef.current ?? new Date(Date.now() - WORK_DURATION * 1000).toISOString();

    const entryId = await createTimeEntryMutation({
      taskId,
      startedAt,
      endedAt: new Date().toISOString(),
      durationMinutes: WORK_MINUTES,  // 25
      focusLevel: null,               // 後から PATCH
      sessionType: "pomodoro",
      completed: true,
    });
    autoRecordedEntryIdRef.current = entryId;
    setAutoRecordedEntryId(entryId);
    onSessionCompleteListeners.current.forEach((cb) => cb());

    setTodayPomodoroCount((prev) => prev + 1);
    setState((prev) => buildCompletedState(prev, newCount));
    sessionStartRef.current = null;
  },
  [setState, setTodayPomodoroCount, setAutoRecordedEntryId, onSessionCompleteListeners],
);
```

### 集中度 PATCH（Stage 2）

```ts
// project/src/features/pomodoro-timer/hooks/provider/usePomodoroSession.ts

const updateFocusLevel = useCallback(async (focusLevel: FocusLevel) => {
  const entryId = autoRecordedEntryIdRef.current;
  if (!entryId) return;
  await updateTimeEntryMutation(entryId, { focusLevel });
}, []);
```

`autoRecordedEntryIdRef` に API から返った `entryId` を保持し、集中度選択時にそのまま使う。ref を使うのは、モーダル表示中に `autoRecordedEntryId` state が変化しても closure のずれが起きないようにするため。

### `buildCompletedState` の競合ガード

```ts
// project/src/features/pomodoro-timer/hooks/provider/usePomodoroSession.ts

export const buildCompletedState = (
  prev: PomodoroState,
  newSessionCount: number,
): PomodoroState => {
  // startBreak() が先に呼ばれて BREAK になっていた場合は status を上書きしない
  if (prev.status === POMODORO_STATUS.BREAK) {
    return { ...prev, sessionCount: newSessionCount };
  }
  return {
    ...prev,
    status: POMODORO_STATUS.IDLE as typeof POMODORO_STATUS.IDLE,
    timeRemaining: 0,
    totalDuration: 0,
    sessionCount: newSessionCount,
    startedAt: null,
  };
};
```

`autoRecord` は非同期（API 呼び出しを含む）。その間にユーザーが「休憩開始」ボタンを押して状態が `BREAK` になることがある。この場合、`autoRecord` 完了後に `setState` で `IDLE` に上書きしてしまうと休憩が中断される。`buildCompletedState` でこの競合を防いでいる。

---

## 11. バグ集（記事②への導線）

実装の過程でいくつかのバグを踏んだ。代表的なものを挙げる。

**タイマーが完了しても記録されないバグ**：`setInterval` の中で `setState` updater を使って副作用を呼んでいた初期実装で発生。updater が Strict Mode で2回呼ばれ、`autoRecord` が2回実行されるケースがあった。→ `pendingZeroRef` パターンで解決。

**stale closure によるゼロ到達検知漏れ**：`setInterval` の closure が古い `autoRecord` 関数を参照し続けていた。→ `autoRecordRef` を導入して常に最新の関数を参照するようにした。

**一時停止後の再開でゼロに瞬時到達するバグ**：再開時の `startedAt` 計算が誤っていたため、`recalculateTimeRemaining` が 0 を返してしまっていた。→ `resumePomodoro` の逆算ロジックで修正。

これらの `setState` 関連のバグのパターンと解決策は [zenn-article-05](./zenn-article-05.md) で詳しく解説している。

---

## 12. テスト戦略

テストはソースファイルと同じディレクトリにコロケーション配置する。

```
hooks/provider/usePomodoroInterval.ts
hooks/provider/usePomodoroInterval.test.ts
hooks/provider/usePomodoroSession.ts
hooks/provider/usePomodoroSession.test.ts
lib/pomodoro-storage.ts
lib/pomodoro-storage.test.ts
```

### 純粋関数のテスト

`pomodoro-storage.ts` の関数は副作用が `localStorage` のみで、ほぼ純粋関数として扱える。テストが書きやすい。

```ts
// project/src/features/pomodoro-timer/lib/pomodoro-storage.test.ts

describe("recalculateTimeRemaining", () => {
  it("startedAt がない場合 timeRemaining をそのまま返す", () => {
    const state = { ...workingState, startedAt: null, timeRemaining: 1500 };
    expect(recalculateTimeRemaining(state)).toBe(1500);
  });

  it("startedAt がある場合に経過時間を差し引いて返す", () => {
    const now = Date.now();
    const startedAt = new Date(now - 60_000).toISOString(); // 60秒前に開始
    const state = { ...workingState, startedAt, totalDuration: 1500, timeRemaining: 1500 };
    const result = recalculateTimeRemaining(state);
    expect(result).toBeCloseTo(1440, -1); // 1500 - 60 = 1440
  });
});
```

### フック のテスト

`usePomodoroSession` のテストは `renderHook` を使う。`createTimeEntryMutation` と `updateTimeEntryMutation` は `vi.mock` でモックする。

```ts
// project/src/features/pomodoro-timer/hooks/provider/usePomodoroSession.test.ts

it("BREAK 状態で autoRecord が呼ばれても status を上書きしない", async () => {
  const { result, getCurrentState } = setup({ state: breakState });

  await act(async () => {
    await result.current.autoRecord("task-1", 0);
  });

  const finalState = getCurrentState();
  expect(finalState.status).toBe(POMODORO_STATUS.BREAK);
  expect(finalState.sessionCount).toBe(1);
});
```

### インターバルのテスト

`usePomodoroInterval` のテストは `vi.useFakeTimers()` で setInterval を制御する。

```ts
// project/src/features/pomodoro-timer/hooks/provider/usePomodoroInterval.test.ts

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});
```

`acquireNotificationLock` / `acquireAutoRecordLock` は `localStorage` を直接使うため、`localStorage.clear()` で初期化することでリセットできる。

---

## 13. まとめ

25分カウントダウンという単純な機能でも、「ブラウザで安定動作する」を目指すと設計の幅が広がる。

今回の実装で得た知見をまとめると:

- **`timeRemaining` + `startedAt` の二重管理**：表示精度とリロード耐性を両立させる設計
- **`pendingZeroRef` パターン**：setState updater 内の副作用禁止を守りつつゼロ到達を安全に処理する
- **ハイドレーションガード**：マウント直後に localStorage を上書きしないための `isHydrated` フラグ
- **「何を同期しないか」の設計**：storage イベントで完了状態を同期しない判断
- **localStorage ロック**：クロスタブでの重複通知・重複記録をタイムスタンプベースで防止
- **2段階記録**：完了時即時記録 → 集中度 PATCH で「記録漏れ」と「UX」を両立

バックグラウンドタブ・スマホスリープ時の通知については FCM Push を使った仕組みが別途あるが、それは [zenn-article-06](./zenn-article-06.md) で詳しく解説している。

また、実装中に踏んだ `setState` 関連のバグパターンと解決策は [zenn-article-05](./zenn-article-05.md) にまとめている。React で非同期タイマーを実装する際の参考になるはず。
