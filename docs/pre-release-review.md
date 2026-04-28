# Pomovue プレリリースレビュー

## 概要

リリース前の品質チェックとして、全コードベースを精査し、不具合・エッジケース・追加機能の洗い出しを行った。
通知系機能は対象外とする。

**対象スタック:** Next.js 16 (App Router) / TypeScript / Prisma 7 / Supabase Auth / Tailwind CSS v4

---

## 検出事項サマリー

| 深刻度 | 件数 | 主な影響 |
|--------|------|----------|
| Critical | 5 | データ損失、タイマー不具合、削除時の整合性 |
| High | 9 | 状態破壊、レースコンディション、タイムゾーンバグ |
| Medium | 9 | バリデーション不足、キャッシュ不整合 |
| Low | 7 | コード品質、UX 改善 |

---

## Critical

### 1. PomodoroContext タイマー完了時のレースコンディション

**ファイル:** `src/features/pomodoroTimer/PomodoroContext.tsx` (186-221行目)

タイマーが 0 に到達した際、`pendingZeroRef` フラグを使った 2 ティック方式にレースコンディションがある。

- Tick 1: `timeRemaining` が 0 になり `pendingZeroRef.current = true` をセット
- Tick 2: フラグを読んで zero-transition を処理

この間にユーザーが pause/resume/stop を操作すると、フラグが読み飛ばされる可能性がある。

```typescript
// Tick 1: timeRemaining が 0 になる
if (next === 0 && prev.timeRemaining > 0) {
  pendingZeroRef.current = true;
}
// Tick 2: フラグチェック（この間に状態が変わる可能性）
if (pendingZeroRef.current) {
  // state.timeRemaining が 0 でない可能性
}
```

**影響:** 完了モーダルが表示されない、または不正なタイミングで表示される。

---

### 2. ロングブレイク後のセッションカウントリセットバグ

**ファイル:** `src/features/pomodoroTimer/PomodoroContext.tsx` (414行目)

```typescript
sessionCount: isLongBreak ? 0 : newCount,
```

ロングブレイク完了後にセッションカウントが 0 にリセットされるが、`newCount` は既にインクリメント済み。

- セッション 4 完了 → カウント 4
- ロングブレイク終了 → カウント 0 にリセット
- 次のセッション開始時に "1" として表示されるが、実際は 5 回目

**影響:** セッションカウント表示とロングブレイクのタイミングが不正確になる。

---

### 3. 完了モーダルを集中度未選択で閉じられる

**ファイル:** `src/features/pomodoroTimer/components/PomodoroCompletionModal.tsx` (85-89行目)

バックドロップクリックでモーダルを閉じることができる。

```typescript
<div className="animate-in fade-in absolute inset-0 bg-black/50 backdrop-blur-sm duration-200"
  onClick={dismissCompletionModal}  // 集中度未選択で閉じられる
/>
```

自動クローズ時に `"medium"` がデフォルトとしてハードコードされており（69行目）、ユーザーが意図しない集中度で記録される。

**影響:** タイムエントリーに不正確な集中度が記録され、分析データの品質が低下する。

---

### 4. ポモドーロ実行中のタスク削除

**ファイル:** `src/features/pomodoroTimer/PomodoroContext.tsx` + `src/app/api/tasks/[id]/route.ts`

ポモドーロセッション中のタスクを削除するバリデーションがない。`stopPomodoro()` 実行時（297-329行目）に `state.taskId` を参照するが、タスクが既に削除されていると `createTimeEntry` 呼び出し（349行目）が失敗する。

```typescript
const task = await prisma.task.findUnique({
  where: { id: taskId, userId: user.id },
});
if (!task) return errorResponse("not_found", "タスクが見つかりません");
```

**影響:** 作業セッションの記録が失われる。タイムエントリー作成がサイレントに失敗する。

---

### 5. タスク削除後のポモドーロ状態の孤立

**ファイル:** `prisma/schema.prisma` (189行目)

TimeEntry には `onDelete: Cascade` が設定されている。しかし、ポモドーロセッション状態は localStorage に保存されているため、タスク削除後もブラウザ側の状態が残り続ける。

**影響:** UI の不整合。ブラウザに残った古いポモドーロ状態が参照される。

---

## High

### 6. ブレイク時間の連打による混乱

**ファイル:** `src/features/pomodoroTimer/PomodoroContext.tsx` (287-295行目)

`shortenBreak` は `Math.max(60, prev.timeRemaining - reduction)` で 60 秒を下限にしているが、連続クリックへの制御がない。

**影響:** ブレイク時間の操作が予測しにくい。

---

### 7. localStorage 破損時のサイレント失敗

**ファイル:** `src/features/pomodoroTimer/PomodoroContext.tsx` (80-89行目)

```typescript
try {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return null;
  return JSON.parse(stored) as PomodoroState;
} catch {
  return null;  // エラーが飲み込まれる
}
```

localStorage が破損した場合、ユーザーに通知なくアクティブなセッション状態が消失する。

**影響:** ユーザーが進行状況の消失に困惑する。

---

### 8. 一時停止中にタブ切り替え後の時間計算ズレ

**ファイル:** `src/features/pomodoroTimer/PomodoroContext.tsx` (152-167行目)

`handleVisibilityChange` は `!isPaused` 時のみ時間を再計算する。一時停止 → 長時間タブ切り替え → 復帰 → 再開の流れで、`startedAt` が null（253行目で pause 時にクリア）のため経過時間計算が不正になる。

**影響:** 長時間の一時停止後に再開すると不正なカウントダウンが表示される。

---

### 9. ダッシュボードタスク移動のレースコンディション

**ファイル:** `src/features/dashboard/components/client/DashboardContainer.tsx` (102-123行目)

楽観的更新（`setTasks`）後に API 呼び出し。エラー時は `loadTasks()` でロールバック。

```typescript
setTasks((prev) => prev.map(...));  // 楽観的更新

try {
  await moveTask(taskId, payload);
} catch (e: unknown) {
  await loadTasks();  // ロールバック
}
```

エラーレスポンス完了前にユーザーが同じタスクを再度ドラッグすると状態が不整合になる。

**影響:** UI 上のタスク位置が実際のサーバー状態と乖離する。

---

### 10. 週境界の遷移時に表示が不安定

**ファイル:** `src/app/api/dashboard/tasks/route.ts` (32-67行目)

OR 条件で今週のタスク・過去の未完了タスク（繰り越し）・未割り当てタスク・今日の追加/完了を読み込む。UTC 深夜 0 時前後で、旧週と新週のクエリが重複する可能性がある。

**影響:** 特に UTC 以外のタイムゾーンのユーザーで、タスクの重複表示や一時的な非表示が発生し得る。

---

### 11. ゴール削除時のカスケードが不完全

**ファイル:** `prisma/schema.prisma` (103行目) + `src/app/api/goals/[id]/route.ts` (86行目)

ゴール削除は `onDelete: Cascade` で全タスクを削除する。しかし、アクティブなポモドーロセッションの存在をチェックしていない。

```typescript
await prisma.goal.delete({ where: { id } });  // チェックなし
```

**影響:** アクティブセッションのデータ整合性違反。

---

### 12. 日付計算のタイムゾーン未対応

**ファイル:** 複数ファイル（`src/app/api/time-entries/route.ts`, `src/shared/lib/date.ts` 等）

```typescript
const today = new Date();
today.setHours(0, 0, 0, 0);
```

全ての日付計算がローカル JavaScript Date オブジェクトを使用しており、タイムゾーンを考慮していない。DB は UTC で保存するため、日本 (UTC+9) ユーザーの「今日」と DB の日付にズレが生じる。

**影響:** ストリーク計算・日別アクティビティ・カレンダーデータが不正確になる。

---

### 13. 複数タブでのポモドーロ状態競合

**ファイル:** `src/features/pomodoroTimer/PomodoroContext.tsx` (145-149行目)

複数タブが同一の localStorage キーに独立して読み書きする。

```typescript
useEffect(() => {
  if (!isHydrated) return;
  saveState(state);
}, [state, isHydrated]);
```

**影響:** タブ間でポモドーロ状態が非同期化。片方のタブで動作中、もう片方で停止表示になる。

---

### 14. 中断モーダルの状態がリセットされない

**ファイル:** `src/features/pomodoroTimer/components/InterruptionModal.tsx` (23-24行目)

`saveEntry` と `selectedReason` の状態が `useState` で初期化されるが、モーダルの再表示時にリセットする `useEffect` がない。ボタンクリック時（86-87, 97-98行目）にのみリセットされる。

**影響:** 前回の選択が残り、誤った中断理由で記録される可能性がある。

---

## Medium

### 15. API ルートの入力バリデーション不足（日付）

**ファイル:** `src/app/api/time-entries/route.ts` (27-35行目)

日付パラメータが文字列から直接 `new Date()` に変換される。不正な日付文字列（例: `"2025-13-45"`）でも Date コンストラクタはエラーを出さずに Invalid Date を生成する。

**影響:** 不正な日付クエリがサイレントに不正なデータを返す。

---

### 16. ウィークリーレビュー自動生成が冪等でない

**ファイル:** `src/app/api/weekly-reviews/route.ts` (22-45行目)

レビューが存在しない場合のみ自動生成するが、`completedTaskCount` はリクエスト時点の値。同一ミリ秒の複数リクエストで `findFirst` が並行ライト前の状態を読む可能性がある。

**影響:** 週の完了タスク数が不正になる場合がある。

---

### 17. マイルストーン削除後のタスク孤立

**ファイル:** `prisma/schema.prisma` (156行目)

マイルストーンは `onDelete: SetNull` で Task の `milestoneId` を null にする。未完了タスクの有無をチェックせずに削除可能。

**影響:** タスクがマイルストーンコンテキストを失い、分析が不正確になる。

---

### 18. 中断セッションの集中度が固定値

**ファイル:** `src/features/pomodoroTimer/components/PomodoroCompletionModal.tsx` (11-17行目) / `PomodoroContext.tsx` (343行目付近)

中断セッションの集中度が常に `"low"` で記録される。ユーザーが変更する手段がない。

**影響:** 中断セッションの分析が常に「集中度: 低」として計上され、実態と乖離する。

---

### 19. ダッシュボードのゴールキャッシュが古い

**ファイル:** `src/features/dashboard/components/client/DashboardContainer.tsx` (65-75行目)

```typescript
useEffect(() => {
  async function init() {
    const [, goalsData] = await Promise.all([loadTasks(), fetchGoals("active")]);
    setGoals(goalsData);
  }
  init();
}, [loadTasks]);  // ゴールは loadTasks 変更時のみ再取得
```

新しいゴールを作成してもダッシュボードのドロップダウンに反映されない（ページリロードが必要）。

**影響:** ゴールドロップダウンに最新データが表示されない。

---

### 20. スケジュール時間のバリデーション欠如

**ファイル:** `src/app/api/tasks/[id]/route.ts` (51-65行目)

`scheduledStartTime` と `scheduledEndTime` を独立して受け付けるが、start < end のバリデーションがない。

**影響:** 開始時刻が終了時刻より後のタスクが作成可能。表示・クエリロジックに影響する。

---

### 21. API ルート間のアクセス制御の一貫性

**ファイル:** `src/app/api/milestones/[id]/route.ts` (19-25行目)

マイルストーンのアクセスチェック（`milestone.goal.userId !== user.id`）は正しいが、全ルートで同じレベルのチェックが行われているか一貫性に懸念がある。

**影響:** ルートによっては他ユーザーのデータへの間接アクセスが可能になる潜在リスク。

---

### 22. 中断理由が任意だが UI と不整合

**ファイル:** `src/features/pomodoroTimer/components/InterruptionModal.tsx` (52-78行目)

`saveEntry` が true の場合のみ中断理由を表示するが、理由は任意。`saveEntry` が false の場合は理由なしで終了可能だが、API は null を許容する。

**影響:** UX として中断理由が必須に見えるが実際は任意。ユーザーの混乱を招く。

---

### 23. セッションタイプのバリデーション不足

**ファイル:** `src/app/api/time-entries/route.ts`

`sessionType`（"pomodoro" | "manual"）は Prisma enum で定義されているが、API 側でポモドーロフローとの整合性を検証していない。手動エントリーにポモドーロフラグを付けることが可能。

**影響:** 分析でセッションが二重カウントされる可能性。

---

## Low

### 24. セッションカウント表示の視覚的な不整合

**ファイル:** `src/features/pomodoroTimer/components/PomodoroTimer.tsx` (193-207行目)

セッション進捗表示は 4 つの丸をハードコードしているが、`sessionCount` はリセット前に 4 を超える場合がある。

**影響:** 軽微な視覚的グリッチ。

---

### 25. ブレイクチップス配列が空の場合

**ファイル:** `src/features/pomodoroTimer/components/PomodoroTimer.tsx` (110行目)

```typescript
breakTipRef.current.textContent = tips[Math.floor(Math.random() * tips.length)] ?? "";
```

BREAK_TIPS 配列が空の場合は空文字にフォールバックする。安全だがロバストではない。

**影響:** 最小リスク。ブレイクチップが表示されないだけ。

---

### 26. useCreateTimeEntry のコード重複

**ファイル:** `src/features/pomodoroTimer/hooks/mutation/useCreateTimeEntry.ts` (11-28行目)

非同期関数とフックの両方で fetch ロジックが重複している。

**影響:** メンテナンスリスク。片方の修正がもう片方に反映されない可能性。

---

### 27. ダッシュボードの非 null アサーション

**ファイル:** `src/features/dashboard/components/client/DashboardContainer.tsx` (41行目)

```typescript
return { weekStart: dateStrings["mon"]!, weekEnd: dateStrings["sun"]! };
```

`!` アサーションは `getWeekDateStrings` がリファクタリングされた場合にランタイムエラーを引き起こす可能性がある。

**影響:** リファクタリング時の潜在的なランタイムエラー。

---

### 28. タイムエントリーの 100 件制限がハードコード

**ファイル:** `src/app/api/time-entries/route.ts` (41行目)

```typescript
take: 100,
```

ページネーションなし。100 件を超えるエントリーは取得されない。

**影響:** ヘビーユーザーのデータが不完全になる。

---

### 29. API ルートにペイロードサイズ制限なし

全 API POST ルートで JSON をサイズ検証なしに受け入れている。

```typescript
const body = await req.json();
```

**影響:** 大容量ペイロードによるメモリ消費（DoS ベクター）。

---

### 30. エラーメッセージがユーザーにとって不親切

**ファイル:** 全 API エラーレスポンス共通

```typescript
showErrorToast(e, "タスクの移動に失敗しました");
```

ネットワークエラー・権限エラー・サーバーエラーの区別なく一律のメッセージが表示される。

**影響:** トラブルシューティング時の UX 低下。

---

## リリース前の推奨アクション

### 必須（リリースブロッカー）

1. **Critical 5 件の修正** — データ損失やコア機能の障害に直結する
2. **タスク削除時のポモドーロセッションチェック追加** — 削除 API にアクティブセッション検証を追加
3. **タイムゾーン対応の日付計算** — 全ての日付計算を UTC ベースに統一するか、クライアントタイムゾーンを考慮する仕組みを導入

### 強く推奨

4. 複数タブのポモドーロ状態同期（`StorageEvent` の活用）
5. 楽観的更新のロールバック改善（操作キューの導入）
6. 中断モーダルの状態リセット（`useEffect` での初期化）
7. エラーバウンダリとロギングの追加

### 推奨

8. API ルートのレートリミティング導入
9. ページネーション対応（タイムエントリー等）
10. ポモドーロタイマーの E2E テスト追加
11. スケジュール時間のバリデーション追加
