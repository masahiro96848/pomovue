# Growvie — 来週の計画（Weekly Plan）仕様

**作成日**: 2026-06-10

ゴールに向けて「来週やること」を決め、週として可視化し、やれたかを把握して振り返りに繋ぐ新しい画面（`/plan`）。
**Plan（計画）→ Do（Today で実行）→ Review（振り返り）** のループを閉じる。

> 本ドキュメントは設計＋実装方針の要点。元はビジュアル版 HTML（`growvie-weekly-plan.html`）で検討し、本 md を正とする。

---

## 1. なぜ「来週の計画」ページか

Today（実行）と Review（振り返り）の間には「来週どうするか」を決める場所がない。計画はタスクの `scheduledDate` に散らばり、週として俯瞰できない。これを **1 画面に束ねて**、立てる → やる → 振り返る のループを閉じる。

### Plan → Do → Review ループでの位置づけ

```
Plan（来週の計画／新）→ Do（Today で実行）→ Review（計画達成率で振り返り）↺ Plan（やり残しを次週へ）
```

**ループが閉じる鍵**: Review で見えた「計画したのにやらなかったタスク」が、次の Plan の「先週のやり残し」として戻る。計画が立てっぱなしにならず、毎週繰り越し・取捨選択される。

### この画面が解く 4 つの要望

| 要望 | 解き方 | 主に効くセクション |
|---|---|---|
| 来週のタスクを可視化したい | 7 日の週グリッドに配置。各日の見積もり pomo 合計で「負荷」を表示 | §2 |
| ゴールに向けてやることを決めたい | ゴール別の未スケジュールタスクから週グリッドへドラッグ配置 | §2 |
| しっかりやれているか把握したい | 計画（置いたタスク・見積 pomo）vs 実績（完了・実 pomo）を週内で可視化 | §6 |
| 振り返りに活かしたい | Review に「先週の計画達成率」を追加。未消化は次週へ送る | §7 |

---

## 2. ワークフロー — 3 画面の責務と UI

タスクは **作る（ゴール / インボックス）→ 仕分ける（/plan）→ 段取って実行する（Today）** の 3 層を流れる。各画面は書き込むカラムが違うだけで、同じ `tasks` を別の角度から触る。「いつやるか」の意思決定は **/plan に集約**し、ゴールは供給源、Today は実行に専念させる。

### 全体フロー — 2 つの capture → 仕分け → 実行

```
① ゴール詳細（やることを作る）↘
                              ② /plan（今週どの日にやるか仕分け）→ ③ Today（何時にやるか段取って実行）
Today インボックス（雑務を capture）↗
```

**capture は 2 導線**: ゴール直結の仕事は ① ゴール画面で、思いつきの雑務は ③ Today のインボックスで（どちらも実装済み）。両方とも ② /plan で「来週やるか」を仕分ける。

### 3 画面の責務

| 画面 | 責務 | 主に書くカラム | やらないこと |
|---|---|---|---|
| ① ゴール詳細 | バックログを作る・並べる（何を / 見積 / 優先度 / 進捗） | `goalId` `title` `estimatedPomodoros` `priority` | スケジュール（いつ）は持たない |
| ② /plan | 今週どの日にやるか仕分ける（意思決定の主役） | `scheduledDate` | 時刻は決めない（任意） |
| ③ Today | 今日を何時にやるか段取り、実行 | `scheduledStartTime/EndTime`（`scheduledDate=今日` が今日リスト） | 週全体の計画は持たない |

### ① ゴール詳細 — バックログを「作る」

ゴールを開き [+ タスクを追加] で作業を積む（見積 pomo も入れる）。ここでは *いつやるか* は決めない。書くのは `goalId` / `title` / `estimatedPomodoros` / `priority` だけ。**「未計画 / 今週予定」の区別は `scheduledDate` の有無で出す**ので新カラム不要（今週予定 = この週に `scheduledDate` が入っているタスク）。

### ② /plan — 「仕分ける」

左にタスクの供給源（① 先週のやり残し / ② ゴール別バックログ）、右に来週の 7 日グリッド。各日の pomo 負荷と容量を見ながら、来週やるものを曜日へドラッグ。**1 操作 = タスクの `scheduledDate` を変えるだけ。**

3 ブロックと操作 → API マッピング:

| ブロック | 取得 | 操作 → 反映 |
|---|---|---|
| ① 先週のやり残し（予定日を過ぎた未完） | `GET /api/tasks?status=todo&overdueBefore={今日JST}`（新フィルタ。基準は対象週でなく「今日」→ §3.3） | 来週へ=`PATCH scheduledDate` / 完了=`PATCH status=done` / やめる=`PATCH scheduledDate=null` |
| ② ゴールから追加（未スケジュールの todo） | `GET /api/tasks?status=todo&scheduled=none`（新フィルタ。ゴール別 group はクライアント側） | 週グリッドへドラッグ=`PATCH scheduledDate` |
| ③ 来週グリッド（7 日 × 見積負荷） | `GET /api/tasks/calendar?from={来週月}&to={来週日}`（既存） | 日移動=`PATCH scheduledDate` / 時間ブロック化=`PATCH scheduledStartTime/EndTime`（任意） |

**新規 API はクエリフィルタ 2 つだけ**。操作はすべて既存の `PATCH /api/tasks/:id` で完結（新エンドポイント・新テーブル不要）。

配置（既存規約に沿う）:

```
ルート    : router.tsx authenticated children に { path: "/plan", element: <Plan /> }
shell     : src/pages/(authenticated)/plan.tsx        # <PlanPage /> を呼ぶだけ
画面実装  : src/components/pages/tasks/plan/          # tasks/shared の time-grid / map-task / DnD を再利用
ナビ      : src/shared/components/layouts/navigation.ts に { href: "/plan", label: "来週の計画" }
```

### ③ Today — 3 レーンで「段取って実行」

朝 Today を開くと「今日やることリスト」に /plan で今日に置いたタスクが並ぶ。やる順に右の時間軸へドラッグして段取る（= `scheduledStartTime` 確定）。

**3 レーン = 既存カラムの組み合わせだけ（A 案）**:

- ① インボックス … `scheduledDate === null`（真の未計画）
- ② 今日やることリスト … `scheduledDate === 今日` かつ `scheduledStartTime === null`（今日やる・時間未確定）
- ③ カレンダー … `scheduledStartTime !== null`（時間ブロック確定）

**v1 の変更点**: 現状の Today はインボックス判定が `scheduledStartTime === null` の 1 軸で ② と ① が混ざっている（`today/index.tsx:97`）。これを **2 段（`scheduledDate` → `scheduledStartTime`）に分ける**のが本機能の山場。これで /plan で今日に置いたタスクが「今日やることリスト」に正しく現れる。

---

## 3. 週境界とタイミングの制御

計画は「いつからいつまでを 1 週とするか」で全部決まる。アプリ全体と同じ **月曜始まり・JST** に揃える。

### 3.1 基準曜日 — 月曜始まり・JST（既存を流用）

| 項目 | 定義 | 流用ヘルパー |
|---|---|---|
| 1 週間 | 月曜 00:00 JST 〜 翌月曜 00:00 JST（日曜 23:59:59 まで） | `getMonday()` |
| 今日 | JST の "YYYY-MM-DD" | `getTodayJST()` / `toDateStringJST()` |

**新しい週境界を作らないこと。** Today バナー・週次レビュー・ストリークと境界がズレると達成率が合わなくなる。`src/shared/lib/date.ts` のヘルパーをそのまま使う。

### 3.2 計画対象週 — 既定は「来週」、前後ナビで移動

対象週の月曜を `anchorMonday` として状態で持つ（Today カレンダーの `anchorDate` + prev/next がそのまま使える）。

```
todayJST     = getTodayJST()
thisMonday   = getMonday(todayJST)        // 今いる週の月曜
nextMonday   = addDays(thisMonday, +7)    // 来週の月曜
anchorMonday = useState(nextMonday)       // 既定は「来週」（画面名と一致）
‹ prev : setAnchorMonday(addDays(anchorMonday, -7))
› next : setAnchorMonday(addDays(anchorMonday, +7))
```

- 既定の対象週 = **来週**（週末に来週を組む儀式に最適、画面名と一致）
- 月曜朝は ‹ で `thisMonday` へ切り替え可
- ガード: `thisMonday` より前へは戻さない（過去週の計画は無意味）
- ラベル: anchor = `thisMonday` →「今週」 / `nextMonday` →「来週」

### 3.3 やり残しの境界 — 「過ぎた予定で未完」

やり残しは**対象週の月曜ではなく「今日」を基準**にする。こうすると、いつ開いても「予定日を過ぎたのに残っているもの」だけが正確に出る。

```
GET /api/tasks?status=todo&overdueBefore=toDateStringJST(todayJST)
```

判定: `scheduledDate < 今日(JST) AND status=todo`。**下限を付ける**（過去 14 日以内 or 新しい順 + 「もっと見る」）で古すぎる未完の山を防ぐ。

### 3.4 いつ計画するか（タイミング）

| 種別 | 内容 | 段階 |
|---|---|---|
| 推奨タイミング | 日曜夜 〜 月曜朝（週境界） | v1 |
| 導線 | `/review` 末尾の「来週の計画を立てる →」から `/plan` へ（§7） | v1 |
| リマインダー | 日曜/月曜にバナー。条件: 対象週の計画タスクが N 件未満。`/api/weekly-reviews/readiness` の空き枠を流用 | v2 |

**まとめ**: 計画の制御は 3 つの値で決まる — `anchorMonday`（対象週・既定=来週）/ `overdueBefore=今日`（やり残し）/ 月曜始まり JST（境界）。

---

## 4. データモデル — 新テーブルは不要

「来週の計画」は新エンティティではなく、既存 `tasks` テーブルへの **ビュー**。タスクを来週に置く ＝ その `scheduledDate` を来週の日付にするだけ。

| 既存カラム | 計画における役割 |
|---|---|
| `scheduledDate`（"YYYY-MM-DD"） | どの日にやるか（計画の出力）。週グリッドの列を決める |
| `scheduledStartTime / EndTime` | 何時にやるか（当日の時間ブロック、任意）。Today で精緻化 |
| `goalId` / `status` | ゴール別グルーピング / やり残し・完了の判定 |
| `estimatedPomodoros` | 各日の負荷（見積合計）と、計画 vs 実績の分母 |

**要決定（今回の方針）: インボックスの意味を「時刻なし」→「日付なし」へ。** 現状の Today は `scheduledStartTime` が null なら日付があってもインボックス扱いで、「水曜に計画したタスク」が Today の水曜列に出ずインボックスへ埋もれる。→ **判定軸を `scheduledDate` に変更**し、`scheduledDate` あり・時刻なし＝その日の「終日タスク」として列上部に表示、`scheduledDate` なし＝真の未計画＝インボックス、とする。

**影響範囲**: Today 側のインボックス判定（`scheduledStartTime === null` → `scheduledDate === null`）と、日カラムへの「終日行」追加に波及。Plan を完全独立させ v1 では Today に触れない割り切りも可能だが、「計画したのに Today で見えない」分断が残る。**推奨は同時対応。**

---

## 5. タイムボックス連動 — カレンダーに「時間を置く」

タスクを「いつやるか」だけでなく **「どれだけ時間を投資するか」**で捉えるのがタイムボックス。Today の時間軸グリッドが既にその面になっている。Plan ではまず**日に置き**、必要な日だけ**時間スロットまで置く**。

### 配置の 2 粒度 — 同じドラッグ、確定する値が違う

| 粒度 | 確定するカラム | どこで置く | 使う場面 |
|---|---|---|---|
| **日に置く**（既定 / 週の計画） | `scheduledDate` | Plan の週グリッド（7 日） | 週全体の負荷配分。容量を見ながら 7 日へ散らす |
| 時間スロットに置く（任意 / 当日段取り） | `scheduledStartTime / EndTime` | Today の時間軸 / Plan で日を開く | 会議・締切に合わせ時刻を固定したい日だけ |

どちらも `tasks` の既存カラムを書くだけ（§4）。週グリッドで時刻まで埋める必要はない（過剰計画になりやすい）。

### 容量モデル — 1 日に置ける pomo の上限

各日に **容量（capacity）＝その日に充てられる pomo 予算**を持たせ、置いたタスクの見積合計と比べる。超えたら **過積載 ⚠**（例: 水曜 6 / 容量 4）→ 他の日へ分散を促す。容量は**表示と警告のためだけに使い、ブロックはしない**（自己判断の補助）。

| 容量の決め方（候補） | 内容 | 長所 / 短所 | 導入 |
|---|---|---|---|
| **固定値（曜日タイプ別）** | 平日 4 / 週末 6 など。ユーザー設定 or デフォルト | 単純・予測可能 / 実態とズレうる | v1 |
| 週ポモ目標 ÷ 7 | `weeklyPomodoroGoal` を日割り | 既存目標と整合 / 平日・週末差を無視 | v1 代替 |
| 過去実績の平均 | `time_entries` の曜日別平均 pomo を学習 | 実態に即す / 初期データ不足・実装重い | v2+ |

**v1 は固定値で十分**（平日 4・週末 6 程度のデフォルト + 設定で上書き）。自動調整は §9 の「容量学習」へ。

### タイムボックス ↔ 振り返り — 計画 vs 実績（時間版）

```
計画（置いた見積 pomo 合計）→ 実行（Today / タイマー）→ 実績（time_entries の実 pomo）→ 振り返り（計画時間 vs 実績時間）
```

タイムボックス＝計画した時間（`scheduledDate/StartTime` ＋ `estimatedPomodoros` 合計）、`time_entries`＝実際に使った時間。この差が振り返りの一次情報。§6 の「計画 vs 実績」と**同じデータソース**を時間（pomo）軸で閉じている。

---

## 6. 実行の把握 — 計画 vs 実績

「しっかりやれているか」を週の途中でも見える化。計画（置いたタスク数・見積 pomo）に対し実績（完了数・実 pomo）がどこまで進んだかを 1 目で。

主要指標（例）:

- 計画タスクの消化: 7 / 12 件（58% 完了）
- 見積 pomo の消化: 18 / 24 pomo（75% 実績）
- 手つかずの計画: 5 件（週末に繰り越し / 取捨選択）

ゴール別「計画した時間 vs 実際に使った時間」（例: 確定申告 5→5 ✓ / 英語学習 4→3 △ / LP 制作 8→2 ✕）。判定は既存集計を再利用 — 実績 pomo は `time_entries` の `byGoal` 集計、計画 pomo はその週に `scheduledDate` が入ったタスクの `estimatedPomodoros` 合計。**新しい計算ロジックはほぼ不要。**

**把握の置き場所**: 同じ指標を 2 か所で見せる。(a) Plan 上部「今週の進捗」サマリーバー（週途中の自己確認）、(b) Review の「先週の計画達成率」（週末の振り返り）。データソースは同一。

---

## 7. 振り返りへの接続

計画は「やったか」で振り返って初めて活きる。Review に「先週の計画達成率」セクションを足し、未消化タスクは次週の計画へ送る導線でループを閉じる。

### アクションを促す設計 — 振り返りを「行動」で終える

達成率の直後に**次の行動への導線**を必ず置き、ワンタップで `/plan` に繋ぐ。

| 状況（自動検出） | 促すアクション | 遷移 / 反映 |
|---|---|---|
| 未達のゴール（達成率 50% 未満） | 「来週は◯◯に時間を確保」+ [来週の計画に入れる] | /plan を開き該当ゴールのタスクを供給源にハイライト |
| 手つかずの計画タスクが残った | [来週の計画へ送る]（一括） | 対象の `scheduledDate` を来週へ `PATCH`（やり残しに自動で並ぶ） |
| 常時（締めの CTA） | **[来週の計画を立てる →]** | /plan（既定=来週）へ遷移。レビューの終点を固定 |

**原則**: Review の最後は必ず行動 1 つに収束させる。促しは自動検出した状況に基づく 1〜2 件 + 締めの CTA に絞り、押し付けがましくしない。

### ループが閉じる流れ

```
Plan（来週の計画）
  → scheduledDate を来週に置く（可視化・ゴール駆動）
  → Today で実行（ポモドーロ）= 実績データが溜まる
  → Review で「計画達成率」を自動表示
  → 未消化タスクを [来週の計画へ送る]
  → Plan の「① 先週のやり残し」に戻る ← ループが閉じる
```

**Growvie ならではの点**: 計画（`scheduledDate` + `estimatedPomodoros`）と実績（`time_entries`）が同一アプリ内にあるから、「計画に対してどれだけやれたか」を手集計なしで振り返りに出せる。Todoist は計画はできるが時間実績がなく、Toggl は時間実績はあるが計画の概念がない。

---

## 8. API / 実装範囲

### サーバー（最小）

| 項目 | 内容 |
|---|---|
| DB | 変更なし（`scheduledDate` で表現） |
| やり残し取得 | `overdueBefore` フィルタ追加【新】（listTasksQuerySchema + fetchTasksByUser） |
| バックログ取得 | `scheduled=none` フィルタ追加【新】 |
| 週グリッド取得 | `/api/tasks/calendar`【既存】 |
| 各操作 | `PATCH /api/tasks/:id`【既存】 |
| 計画達成率 | 既存の `byGoal` 集計 + 計画 pomo 合計【薄い集計】 |

### フロント（新ページ一式）

```
src/pages/(authenticated)/plan.tsx
src/components/pages/tasks/plan/
 ├ index.tsx     Container
 ├ template.tsx  Layout
 └ components/
    ├ leftovers/      やり残し（presenter/ui/hooks/api）
    ├ goal-backlog/   ゴール別（同上）
    ├ week-board/     週グリッド（DnD）
    └ progress/       計画 vs 実績サマリー
# 再利用: tasks/shared の time-grid / map-task / schedule-drag / taskKeys（queryKey）
```

**規約遵守**: index/template/presenter パターン、操作配下に api/hooks/ui を凝集、queryKey は `tasks/shared` の `taskKeys` Factory を再利用、跨ぎ invalidate のみ goal/review の Factory を import 可。

---

## 9. 段階導入

| 段階 | 含むもの | データ前提 |
|---|---|---|
| v1 | /plan ページ（やり残し / ゴール別バックログ / 週グリッド）+ ドラッグ配置 + 各日の負荷可視化 + **容量（固定値・曜日タイプ別）**+ Plan 上部の進捗サマリー + **インボックス再定義（Today 連携）** | 0 週でも動く |
| v2 | Review の「先週の計画達成率」セクション + [来週の計画へ送る] 導線 + 計画リマインダー | 1 週分の実績で成立 |
| v2+ | **容量学習**（過去実績の曜日別平均から容量を自動調整）、未消化が続くゴールの提案 | 数週分が必要 |

**v1 の山場は「インボックス再定義」（§4）。** ここを同時にやると Plan と Today が一気通貫になる。後回しにすると v1 の「可視化」価値が Today 側に伝わらないので、できれば v1 に含めたい。

---

## 10. 関連ファイル

| 領域 | パス |
|---|---|
| タスク schema | `src/external/db/drizzle.ts`（tasks テーブル） |
| タスク API | `src/server/routes/tasks.ts` / `tasks.schema.ts` |
| タスク取得ロジック | `src/server/_logic/tasks/queries/`（fetch-tasks / fetch-tasks-for-calendar） |
| カレンダー資産（再利用） | `src/components/pages/tasks/shared/`（time-grid / map-task / schedule-drag） |
| Today（インボックス再定義の対象） | `src/components/pages/tasks/today/index.tsx` ほか ui/ |
| Review（計画達成率の追加先） | `src/components/pages/review/` |
| ルーティング / ナビ | `src/pages/router.tsx` / `src/shared/components/layouts/navigation.ts` |
| 画面仕様ドキュメント | `docs/development/screens.md`（実装時に更新） |

> 実装に進む際は `screens.md` に `/plan` の節を追加し、`api-spec/openapi.yaml` にフィルタ（`overdueBefore` / `scheduled=none`）を反映すること。
