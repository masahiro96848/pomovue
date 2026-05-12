「ポモドーロ完了したのに、DBに記録されていない」

[前回の記事](./zenn-article-04.md)でポモドーロタイマーの全体像を紹介した。設計の話が中心だったが、実装中に厄介なバグが3つ重なった。UIは正常に動いているように見えるのに、肝心のデータがデータベースに保存されていない——そんな状況が発生した。

今回はそのバグの原因になった「React の setState にまつわる3つのアンチパターン」を実際のコードをもとに解説する。

---

## 発見の経緯

ポモドーロタイマーが 25 分カウントダウンして 0 になると、以下の処理が走る。

1. 完了モーダルを表示する
2. Web 通知を発火する
3. TimeEntry（作業記録）を API 経由で DB に自動保存する

UI の動作は完璧だった。モーダルは表示されるし、通知も届く。しかし DB を確認すると、TimeEntry が記録されていなかった。あるいは2件、3件と重複していた。

本番環境ではなく、`npm run dev` の**開発環境でのみ**再現した。これが調査を難しくした。

原因を特定するまでに気づいた「やってはいけないこと」が3つあった。

---

## アンチパターン① — setState updater 内で副作用を実行する

### Before（問題のある擬似コード）

```tsx
// アンチパターン: setState updater の中で API を呼んでいる
setInterval(() => {
  setState((prev) => {
    const next = { ...prev, timeRemaining: prev.timeRemaining - 1 };

    if (next.timeRemaining === 0) {
      // updater の中で副作用を実行している ← NG
      autoRecord(prev.taskId, prev.sessionCount);
      fireNotification("working_complete");
    }

    return next;
  });
}, 1000);
```

### なぜ問題か

React の `setState` の updater 関数（`setState(prev => next)` の形）は、**純粋関数であることが前提**になっている。

React 18 の Strict Mode では、この前提を検証するために **updater 関数を開発環境において2回呼び出す**。これは意図的な動作で、副作用を updater に書いた場合に問題が顕在化するように設計されている。

上記のコードでは、タイマーがゼロに達するたびに `autoRecord`（API 呼び出し）が2回実行された。2件の TimeEntry が DB に作成されてしまう原因はここにあった。

:::message
Strict Mode は開発環境でのみ有効。本番では1回しか呼ばれないため、問題が見えにくい。
:::

### After（実際のコード）

```ts
// project/src/features/pomodoro-timer/hooks/provider/usePomodoroInterval.ts

// ゼロ到達を setState の外に伝えるためのフラグ
const pendingZeroRef = useRef(false);

// setState updater 内では「状態の計算」だけ。副作用はここで起こさない
const decrementTime = (prev: PomodoroState): PomodoroState => {
  if (prev.status === POMODORO_STATUS.IDLE) return prev;
  const next = prev.timeRemaining <= 1 ? 0 : prev.timeRemaining - 1;
  return { ...prev, timeRemaining: next };
};

// 前回と今回の状態を比較し、ゼロに到達した瞬間かを判定する
const hasTimerReachedZero = (prev: PomodoroState, next: PomodoroState): boolean =>
  next.timeRemaining === 0 && prev.timeRemaining > 0;

intervalRef.current = setInterval(() => {
  // 1. カウントダウン（純粋な状態更新のみ）
  setState((prev) => {
    const next = decrementTime(prev);
    if (hasTimerReachedZero(prev, next)) {
      pendingZeroRef.current = true;
      // ゼロ到達時の最新値をスナップショットに保存
      snapshotRef.status = prev.status;
      snapshotRef.taskId = prev.taskId;
      snapshotRef.sessionCount = prev.sessionCount;
    }
    return next;
  });

  // 2. ゼロ到達時の副作用を setState の外で実行
  if (!pendingZeroRef.current) return;

  const isRestored = isRestoredZeroRef.current;
  pendingZeroRef.current = false;
  isRestoredZeroRef.current = false;

  handleTimerZeroReached(
    snapshotRef.status,
    snapshotRef.taskId,
    snapshotRef.sessionCount,
    isRestored,
  );
}, 1000);
```

**updater の外でフラグをポーリングする**設計にした。`setState` の updater はフラグを立てるだけで、副作用はインターバルのコールバック後半に移した。これで Strict Mode の2回呼び出しが起きても、副作用は1回しか走らない。

---

## アンチパターン② — useCallback の stale closure（taskId が null になる）

### Before（問題のある擬似コード）

```ts
// アンチパターン: state.taskId を直接クロージャで参照している
const autoRecord = useCallback(async (sessionCount: number) => {
  if (!state.taskId) return; // ← stale な taskId を参照している

  await createTimeEntry({
    taskId: state.taskId,
    // ... 省略 ...
  });
}, [setState, setTodayPomodoroCount]); // state.taskId が deps に入っていない ← NG
```

### なぜ問題か

`useCallback` でメモ化した関数は、**依存配列に含まれた値のスナップショットを捕捉する**。`state.taskId` を依存配列に入れ忘れると、コールバックは最初にレンダリングされたときの古い値（stale な値）を見続ける。

ポモドーロタイマーでは次の流れが問題になった。

1. タスクを選択すると `state.taskId` が更新される
2. しかし `autoRecord` のクロージャが古い `taskId = null` を捕捉したまま
3. タイマー完了時に `!state.taskId` の条件が `true` になり、早期リターンしてしまう
4. API が呼ばれず、TimeEntry が記録されない

### After（実際のコード）

```ts
// project/src/features/pomodoro-timer/hooks/provider/usePomodoroSession.ts

// 25分経過時に自動記録（focusLevel: null）
// taskId と sessionCount は引数で受け取る（stale closure 回避）
const autoRecord = useCallback(
  async (taskId: string, sessionCount: number) => {
    // 二重記録防止
    if (autoRecordedEntryIdRef.current) return;

    const newCount = sessionCount + 1;
    const startedAt =
      sessionStartRef.current ?? new Date(Date.now() - WORK_DURATION * 1000).toISOString();

    const entryId = await createTimeEntryMutation({
      taskId,
      startedAt,
      endedAt: new Date().toISOString(),
      durationMinutes: WORK_MINUTES,
      focusLevel: null,
      sessionType: "pomodoro",
      completed: true,
    });
    autoRecordedEntryIdRef.current = entryId;
    setAutoRecordedEntryId(entryId);
    // ... 省略 ...
  },
  [setState, setTodayPomodoroCount, setAutoRecordedEntryId, onSessionCompleteListeners],
);
```

修正のポイントは2つ。

1. **`taskId` と `sessionCount` を引数で受け取るようにした**。stale closure を回避するために、クロージャで捕捉するのではなく、呼び出し側が最新値を渡す設計に変えた
2. **呼び出し側（`usePomodoroInterval`）では、setState updater 内でスナップショットとして保存した値を渡す**。これで updater の外から最新の `taskId` を確実に取得できる

:::message
「クロージャで参照する」のではなく「引数で渡す」という発想の転換が、stale closure を根本から回避する。
:::

---

## アンチパターン③ — `void promise()` でエラーを握り潰す

### Before（問題のある擬似コード）

```ts
// アンチパターン: void で Promise を捨てている
const onWorkingComplete = (taskId: string | null, sessionCount: number) => {
  setShowCompletionModal(true);
  void fireNotification("working_complete"); // エラーが握り潰される ← NG
  void autoRecord(taskId, sessionCount);     // 失敗しても何も起きない ← NG
};
```

### なぜ問題か

`void expression` は式の評価結果を `undefined` に捨てる JavaScript の演算子だ。非同期関数に `void` を付けると、**Promise が reject されてもエラーが握り潰される**。

```ts
void failingAsyncFn(); // エラーが起きても console にも出ない
```

ポモドーロの完了処理では、API 呼び出しに失敗しても画面は何も変わらない。ユーザーには「記録された」ように見えるが、DB には何も保存されていない——という最悪のサイレント障害になっていた。

:::message
`void asyncFn()` はエラーを握り潰す。`eslint-plugin-@typescript-eslint` の `no-floating-promises` ルールを有効にすると、これをコンパイル時に検出できる。
:::

### After（実際のコード）

```ts
// project/src/features/pomodoro-timer/hooks/provider/usePomodoroInterval.ts

// ── セッションの自動記録（TimeEntry 作成）──
// タスク未設定・記録済み・他タブがロック取得済みの場合はスキップ
const recordSessionIfEligible = (taskId: string | null, sessionCount: number): void => {
  if (!taskId) return;
  if (autoRecordFiredRef.current) return;
  if (!acquireAutoRecordLock()) return;

  autoRecordFiredRef.current = true;
  autoRecordRef.current(taskId, sessionCount).catch(() => {
    toast.error("作業記録の保存に失敗しました。ページをリロードしてください。");
  });
};
```

`void` を外して `.catch()` でエラーを捕捉するようにした。API が失敗した場合には `toast.error` でユーザーに通知する。「記録できなかった」ことが見える形で伝わるようになった。

なお `fireNotification`（Web 通知）側は、通知 API の失敗をユーザーに伝えても混乱を招くだけなので、エラーをログに流すにとどめている。詳細は別の記事（[zenn-article-06](./zenn-article-06.md)で触れる。

---

## 3つが重なると何が起きるか

3つのアンチパターンが同時に存在すると、症状が複合して再現が困難になる。

| # | アンチパターン | 症状 |
|---|---|---|
| ① | setState updater 内の副作用 | Strict Mode で API が2回呼ばれ TimeEntry が重複 |
| ② | stale closure | taskId が null → 早期リターン → API が呼ばれない |
| ③ | void でエラー握り潰し | 失敗してもコンソールに何も出ない |

**① と ② が組み合わさると**、「updater が2回呼ばれたが、2回とも taskId = null で早期リターン → 0件」という状況になる。Strict Mode 起因の重複と stale closure 起因の欠落が打ち消し合って、**本番と開発で挙動が変わる**ため、問題に気づきにくい。

**③ があると**、いずれかの呼び出しが API エラーで失敗してもコンソールに何も出ない。「再現しない」のではなく「エラーが見えていない」だけだった。

---

## 修正の全体像

### Before（問題の構造）

```ts
// setState updater の中で副作用
// stale closure で taskId を参照
// void で Promise を捨てる
setInterval(() => {
  setState((prev) => {
    const next = { ...prev, timeRemaining: prev.timeRemaining - 1 };
    if (next.timeRemaining === 0) {
      void autoRecord(state.taskId, state.sessionCount); // ← 3つ全部アウト
      void fireNotification("working_complete");
    }
    return next;
  });
}, 1000);
```

### After（修正後の構造）

```ts
// project/src/features/pomodoro-timer/hooks/provider/usePomodoroInterval.ts

// setState updater の外に出し、snapshotRef 経由で最新値を渡す
intervalRef.current = setInterval(() => {
  // 1. 純粋な状態更新のみ
  setState((prev) => {
    const next = decrementTime(prev);
    if (hasTimerReachedZero(prev, next)) {
      pendingZeroRef.current = true;
      snapshotRef.status = prev.status;
      snapshotRef.taskId = prev.taskId;     // ← updater 内でスナップショット取得
      snapshotRef.sessionCount = prev.sessionCount;
    }
    return next;
  });

  // 2. 副作用は updater の外で実行
  if (!pendingZeroRef.current) return;
  pendingZeroRef.current = false;

  handleTimerZeroReached(
    snapshotRef.status,
    snapshotRef.taskId,   // ← stale でない最新の taskId
    snapshotRef.sessionCount,
    isRestoredZeroRef.current,
  );
}, 1000);

// autoRecord は .catch() でエラーを捕捉
const recordSessionIfEligible = (taskId: string | null, sessionCount: number): void => {
  if (!taskId) return;
  if (autoRecordFiredRef.current) return;
  if (!acquireAutoRecordLock()) return;

  autoRecordFiredRef.current = true;
  autoRecordRef.current(taskId, sessionCount).catch(() => {
    toast.error("作業記録の保存に失敗しました。ページをリロードしてください。");
  });
};
```

---

## 教訓まとめ + チェックリスト

3つのアンチパターンに共通するのは「副作用の置き場所」と「エラーの可視性」の問題だった。

**setState updater は純粋関数として書く**
Strict Mode は開発環境でのみ有効だが、本番でも正しく動くコードを書くためには、副作用を updater の外に出すことが原則になる。

**useCallback の依存配列を正確に書く、あるいは引数で渡す**
stale closure は気づきにくく、症状が断続的になりやすい。クロージャで捕捉するのではなく引数で渡す設計が、根本的な解決になる。

**void Promise は使わない**
ESLint の `no-floating-promises` を有効にして、コンパイル時に検出できるようにする。非同期処理は常に `.catch()` か `try/catch` でエラーを受け取る。

:::message alert
**実装前チェックリスト**

- [ ] `setState(prev => ...)` の中で API・副作用を呼んでいないか
- [ ] `useCallback` の deps に必要な値が漏れていないか
- [ ] `void asyncFn()` で Promise を捨てていないか
- [ ] ESLint の `no-floating-promises` が有効になっているか
:::

---

次の記事では、このタイマーで使っている Web 通知（Push API / Web Notification API）の技術選定と、バックグラウンドタブでの通知をどう実現したかを書いていく。

[zenn-article-06](./zenn-article-06.md)
