「AI にコードを書かせていたら、設計が崩壊してきた」

Claude Code を使い始めてから、機能の実装スピードは劇的に上がりました。
数時間かかっていた実装が数十分で終わり、「これが新しい開発スタイルか」と感じていました。

ところが数ヶ月後、問題が表面化してきました。**コードは動いているのに、設計がじわじわと崩壊しつつあった**のです。

AI ツールの導入でチームの実装スピードは上がる。
でも、**アーキテクチャの整合性を担保するのは依然として人間の仕事です。**

AI がどれだけ速くコードを書いても、設計の軸がぶれていれば、積み上がるのは技術負債です。

本記事では、AI コーディングで加速した結果として積み上がった設計負債を、10 ステップに分けて整理した過程を記録しました。

「どう直したか」だけでなく「なぜその順番で直したか」「コンポーネント設計をどう考え直したか」も含めて書いていきます。React / TypeScript で開発している方であれば、個人開発・実務を問わず参考にしていただける内容だと思います。

---

## なぜリファクタリングが必要になったのか

### AIがコードを書くと、「理解コスト」が増える

Claude Codeを使い始めてから、自分でコードを書く量が激減しました。
というより「いかに自分の手でコードを書かないで進めていくスタイル」に変わりました。

機能の実装はほぼAIに任せ、自分はレビューと指示出しに集中するスタイルに変わっていきました。

ただ、しばらく経ってから気づいたことがあります。
**AIが書いたコードは動くけれど、自分がそのコードをちゃんと理解できているかは別の話**だということです。

バグ修正や機能改善の場面になると、途端にコストがかかるようになりました。

- 「このエラー、どのファイルで起きているんだろう？」
- 「似たような処理、どこかに書いてなかったっけ？」
- 「この機能を修正したいけど、どこから手をつければいい？」

自分で書いたコードなら体で覚えている部分がある。

でもAIに書かせたコードは、ちゃんと読み返さないと構造が頭に入ってきません。

AIにコードを書かせるようになって以来、**コードリーディングに使う脳の負担が明らかに増えた**と感じています。

さらに厄介だったのが、AIへの指示がうまく伝わらなくなってきたことです。

ドキュメントやルールが整っていない状態だと、Claude Codeは「このプロジェクトの流儀」を把握できず、似たような処理を毎回微妙に違うスタイルで書いてきます。

そして機能が多くなるにつれて曖昧さというのが徐々にしかし確実に増えていきます。

これはClaude CodeのContextの問題もあるかなと思うのですが、
修正を依頼しても意図した通りに直らず、結局自分でバグを探して直す、という流れになることもありました。

### 最初からきちんと設計しなかった理由

「最初から設計をちゃんとしておけばよかったんじゃないの？」ということもあります。

ただ、開発をスタートした段階では仕様がほとんど決まっていない状態が多いかなと思います。

また初期の頃は細かいところまでの決めていくことは殆どなく、
まずは作りながら進めていくスタイルが多いと思います。

デザインもUIも「作りながら決めていく」状態で、競合サービスを触りながら「こういう機能があった方がいいな」を都度追加していくようなトライアンドエラーをやっていきました。

この段階で設計を固めようとすると、仕様変更のたびに設計も書き直すことになります。

**「まず動くものを作る → 使いながら課題を見つける → 設計を整える」**という順番の方が、この状況では現実的な判断でした。

ただしこの判断には代償があります。

機能が増えるにつれて、設計の負債が静かに積み上がっていきます。
そして**ある規模を超えたタイミングで、まとめて向き合わざるを得なくなります**。

### 積み上がった問題

「ドキュメントは後でちゃんと整備しよう」と思いながら、気づけば何千行のmdファイルが1本できあがっていました。

コーディング規約、APIの設計方針、ディレクトリのルール、全部を1ファイルに書き続けた結果、

どこに何が書いてあるかわからなくなりました。Claude Codeがそのドキュメントを読み込んでも、矛盾した記述に引っ張られて意図した通りのコードを生成してくれないという状況にも何度もハマりました。

ディレクトリ設計も同様です。「最低限の構成でどこまでいけるか試してみよう」という気持ちで進めた結果、機能が増えるにつれて以下のような問題が出てきました。

**AIへの指示精度が下がった**
ルールが曖昧だったり、ドキュメントに矛盾があると、Claude Codeは「どのルールに従うべきか」を判断できません。再読み込みさせても意図した通りにならない、という状況がたびたび起きました。あるいは追加の指示が多くなることで手間暇が増えたなと感じました。

**コードのスタイルが統一されなかった**
フック名の命名規則、戻り値のインターフェース、APIの呼び出し方など、ルールが明文化されていないと毎回違うスタイルで生成されます。統一感のないコードが積み重なり、後から読むのがしんどくなりました。

**バグの原因を探すのに時間がかかった**
「この処理はどのファイルにあるのか」がわからなくなると、まずAIに「このコードはどこにありますか？」と質問するところから始めなければなりません。

こうした問題が積み重なったタイミングで、まとめてリファクタリングに取り組むことにしました。

---

## リファクタリングの全体計画

一気に全部直そうとすると変更範囲が大きくなりすぎてリスクが高まります。そこで変更を細かく切り、1つずつ確実に進めていく方針を取りました。

| Step | 内容                                                          |
| ---- | ------------------------------------------------------------- |
| 1    | ドキュメントを関心事ごとに分割する                            |
| 2    | ファイル命名を kebab-case に統一する                          |
| 3    | 型定義を models/ に集約する                                   |
| 4    | API 関数を api/ に集約し、tasks を責務別に分割する            |
| 5    | カスタムフックの戻り値インターフェースを統一する              |
| 6    | routes/ を薄いエントリーポイントにする                        |
| 7    | テスト基盤を整備してフックのテストを追加する                  |
| 8    | features/ を完全に解体し components/pages/ に集約する         |
| 9    | Atomic Design を廃止し 3 層構造のコンポーネント設計に移行する |
| 10   | エラーハンドリングを整備する                                  |

進め方の原則は3つです。

- **1 変更 = 1 PR**。影響範囲を小さく保つ
- 各ステップ完了後に `typecheck`・`lint`・テストが通ることを確認してからマージ
- ロジックの移動とリネームは別PRに分ける（レビューしやすくするため）

以下、各ステップで何をしたかを順番に説明します。

---

## Step 1：ドキュメントを関心事ごとに整理する

### 課題：1ファイルに全部書いたら何千行になった

以前はフロントエンドに関するルールをすべて1つのmdファイルにまとめていました。仕様が追加されるたびに同じファイルへ追記し続けた結果、ファイルが数千行になり、どこに何が書いてあるかを探すのが困難になりました。

さらに困ったのが「重複」です。コーディング規約を一箇所に書いたつもりでも、時間が経つと別の箇所にも似たような記述が増えていき、「どちらが正しいのか」がわからなくなりました。Claude Codeが矛盾した記述を読み込むと、意図した回答が返ってこなくなります。

### 解決：関心事ごとにファイルを分割する

フロントエンドのドキュメントを関心事ごとに独立したファイルへ分割しました。

```
docs/development/frontend/
    │
    ├── overview.md            # フロントエンド概要
    │                          # 技術スタック・使用ライブラリ・開発コマンドなど
    │
    ├── coding-standards.md    # コーディング規約
    │                          # 命名規則・スタイルガイド・コメントルールを定義
    │
    ├── component-design.md    # コンポーネント設計
    │                          # 「どこに何を置くか」の判断基準を示す
    │
    ├── directory-design.md    # ディレクトリ設計
    │                          # api/ / models/ / pages/ 等の構成とルール
    │
    ├── state-and-hooks.md     # 状態管理・カスタムフック設計
    │                          # カスタムフックの設計指針と配置ルール
    │
    ├── design-system.md       # デザインシステム
    │                          # カラーパレット・タイポグラフィの定義
    │
    ├── testing.md             # テスト設計
    │                          # テスト方針・使用ツール・書き方のルール
    │
    └── refactoring.md         # リファクタリング記録
                               # Issue ごとの動機・計画・進捗の履歴
```

**ファイル名を見ただけで何の役割があるドキュメントなのかがわかるようにする**ことが重要です。

mdファイルは実装していると途中で変更したり、仕様をどんどん追記していきます。そのとき「どのファイルに書くか」が自明になっていると、ドキュメントの重複や矛盾を防げます。

### ポイント：refactoring.md で「なぜこうなったか」を残す

特に重要だと感じたのが `refactoring.md` の存在です。

コードを変更した理由と経緯を残しておくと、後から「なぜこの構造になっているのか」を調べるときに非常に役に立ちます。AIにコードを書かせていると、コードそのものには「なぜこう設計したか」という意図が残りません。リファクタリングの動機・計画・各Issueの進捗をドキュメントとして蓄積することで、数ヶ月後に自分が見返したときも迷わずに済みます。

---

## Step 2：命名規則をファイルレベルから統一する

最初の変更はコードには触らず「ファイル名の統一」から始めました。
ここは大事で、後から命名規則を変更すると面倒になると思ったからです。

`routes/` 内のファイル名が camelCase と kebab-case で混在していたためです。

```
# Before：camelCase と kebab-case が混在
routes/
├── taskInbox.tsx          ← camelCase
├── taskLayout.tsx         ← camelCase
├── weeklyReviews.tsx      ← camelCase
├── weeklyReviewDetail.tsx ← camelCase
├── login.tsx              ← kebab-case
└── signup.tsx             ← kebab-case
```

なぜ kebab-case に統一したかというと、React Router v7 の公式ドキュメントの例示（`forgot-password.tsx`、`salt-lake-city.tsx` 等）がすべて kebab-case で書かれており、事実上の標準となっているからです。

対応は `git mv` を使ってリネームするだけです。ロジックには一切触れず、インポートパスの更新だけを行いました。

```
# After：kebab-case に統一
routes/
├── task-inbox.tsx
├── task-layout.tsx
├── task-goals.tsx
├── task-goal-detail.tsx
├── weekly-plan.tsx
├── weekly-reviews.tsx
├── weekly-review-detail.tsx
└── weekly-reviews-layout.tsx
```

:::message
**ポイント**：最初のステップとして「ロジックを変えない変更」を選んだのは意図的です。
リファクタリングの序盤は「壊さずに変える」という感覚をつかむことが大切だなと感じました。
また、リファクタリングの時は細かい箇所を先に潰してもいいかなと思います。特に影響が出にくい範囲に関しては先にルールを決めて進めてもいいかなと思いました。
ここはAIの力を使って効率よく改善ができます。
:::

---

## Step 3：型定義を models/ に集約する

次に、`features/` 内に散らばっていた型定義を `models/` ディレクトリに集約しました。

### 課題

元々はfeaturesディレクトリを使って開発をしていました。ここにはドメイン毎に型定義やAPIの実装をしていました。

ドメイン毎にapi.tsやtypes.tsなど分けていましたが、
ファイル名を見た時にどんな内容がある方が分かりやすいかなと思い、型定義のファイルを`models`に移行しました。

また同じドメインの型を探すために複数ファイルを横断する必要がありました。
例えば`HomeTask` 型と `Task` 型のように、実質同じ概念が別名で重複している箇所もありました。

```
# Before：型定義が features/ 内に散在
features/
├── tasks/
│   └── types.ts      ← Task 型 など
├── home/
│   └── types.ts      ← HomeTask 型 など（Task と重複）
├── summary/
│   └── types.ts
└── weekly_reviews/
    └── types.ts
```

### 方針

- 型定義 → `models/{domain}/type.ts`
- ドメインロジック・定数（ラベル・カラー設定等） → `models/{domain}/model.ts`
- 外部への公開口 → `models/{domain}/index.ts`（re-export）
- テスト用モックデータ → `test/fixture/` に移動（本番コードから分離）

```
# After：models/ に集約
models/
├── inbox/         type.ts・index.ts
├── summary/       type.ts・index.ts
├── stats/         type.ts・model.ts・index.ts
├── weekly-review/ type.ts・model.ts・index.ts
├── task/          type.ts・model.ts・index.ts
└── home/          type.ts・index.ts
```

## Step 4：API 関数を api/ に集約し、tasks を責務別に分割する

型定義の次は、API呼び出し関数の整理です。

### 課題

API関数が `features/{domain}/api.ts` に散在しており、「どのドメインのAPIがどこにあるか」を把握するために `features/` を探し回る必要がありました。また `settings/api.ts` には型定義（`UpdateProfileInput` 等）も混在していました。

さらに `features/tasks/api.ts` は256行あり、3つのドメインが1ファイルに混在していました。

### 方針

- API関数 → `app/api/{domain}.ts` に集約
- API入力型（リクエストパラメータ） → `models/user/` に移動
- 旧 `features/{domain}/api.ts` は削除

| ドメイン | 移行元                     | 移行先            |
| -------- | -------------------------- | ----------------- |
| inbox    | `features/inbox/api.ts`    | `api/inbox.ts`    |
| settings | `features/settings/api.ts` | `api/settings.ts` |
| stats    | `features/summary/api.ts`  | `api/stats.ts`    |

### ドメインの役割が多くなったらサブディレクトリに分割する

`index.ts` で分けると「エディタのタブが全部 index.ts になる」という問題が出ます。そこでドメイン名そのままのファイル名でサブディレクトリに分割する方法を選びました。

```
# After（責務ごとに分割）
api/
  auth.ts
  home.ts
  inbox.ts
  settings.ts
  stats.ts
  weekly-reviews.ts
  tasks/
    goals.ts         ← ゴールの CRUD
    tasks.ts         ← タスク本体の CRUD
    milestones.ts    ← マイルストーンの CRUD
```

`api/tasks/goals` のようにインポートパスで責務が一目でわかるようになります。

```ts
// Before：何の API かパスからは分からない
import { fetchGoals, fetchTasks, fetchMilestones } from '@/api/tasks'

// After：パスを見れば責務が即わかる
import { fetchGoals } from '@/api/tasks/goals'
import { fetchTasks } from '@/api/tasks/tasks'
import { fetchMilestones } from '@/api/tasks/milestones'
```

### API 関数のコメントを JSDoc 形式に統一する

移行に合わせて、API 関数のコメントを `//` 形式から JSDoc 形式（`/** */`）に統一しました。`@param` と `@returns` を付けることで、エディタのホバーでドキュメントが表示されるようになります。

```ts
// Before
// ゴール一覧を取得する
export const fetchGoals = async (): Promise<Goal[]> => { ... }

// After
/**
 * ゴール一覧を取得する。
 * @returns Goal の配列
 */
export const fetchGoals = async (): Promise<Goal[]> => { ... }
```

---

## Step 5：カスタムフックの戻り値を統一する

API・型の整理が終わったら、次はフックのインターフェース統一に取り組みました。

### 課題

フックの戻り値の命名が統一されておらず、呼び出し元でその名前の意味を読み解く必要がありました。

```tsx
// Before：フックによって戻り値の名前がバラバラ
const { execute, isLoading } = useCreateTask() // execute って何をする？
const { execute, isLoading } = useUpdateTask() // こっちも execute...
const { execute, isLoading } = useDeleteTask() // 削除も execute...
```

これは特にAIにコードを書かせるときに問題になります。`execute` という名前では「これは作成操作なのか更新操作なのか」がコンテキストなしには判断できず、AIが誤った使い方のコードを生成してしまうことがありました。

### 方針

ミューテーション操作のメソッド名を操作の種別に合わせて統一しました。

| 対象                    | Before      | After        |
| ----------------------- | ----------- | ------------ |
| `useCreateTask` 系      | `execute`   | `create`     |
| `useUpdateTask` 系      | `execute`   | `update`     |
| `useDeleteTask` 系      | `execute`   | `remove`     |
| `useCloseMilestone`     | `execute`   | `close`      |
| `useCreateInboxTask`    | `isLoading` | `isCreating` |
| `useCreateWeeklyReview` | `isLoading` | `isCreating` |
| `useUpdateWeeklyReview` | `isLoading` | `isUpdating` |

```tsx
// After：名前から操作の種別が自明になる
const { create, isCreating } = useCreateTask()
const { update, isUpdating } = useUpdateTask()
const { remove } = useDeleteTask()
```

フェッチ系フックのローディング状態は `isLoading` のまま統一しています（取得操作に `isLoading` は意味が自明なため）。

---

## Step 6：routes/ を薄いエントリーポイントにする

### 課題

`routes/*.tsx` にロジック・状態管理・UIが混在して肥大化していました。
元々、検証段階で確認するためにUIとロジックを一緒に入れていました。

ところがどんどん機能が増えていくとページ内のコード量が増えていき、
400~500行のファイルとなってしまいバグが出た時の作業にとても時間がかかるようになりました。

### 方針

- `components/pages/` にドメイン名でページコンポーネントを配置
- 各ページは `index.tsx`（データ取得） → `template.tsx`（レイアウト） の2層構造
- ロジックは `hooks/`、UI部品は `ui/`、それらをつなぐのが `presenter.tsx`
- `routes/` のファイルは `export { default } from "@/components/pages/{domain}"` のみ（30行以下）

### パターン（一覧・詳細ページ） `list/` または `detail/` サブディレクトリを持つ

```
components/pages/Today/
├── index.tsx           ← データ取得・エラーハンドリング
├── template.tsx        ← レイアウト
└── content(list)/
    ├── presenter.tsx   ← hooksとuiをつなぐ中間層
    ├── hooks/          ← データ取得・操作のカスタムフック
    │   ├── useFetchHome.ts
    │   └── useCompleteTask.ts
    └── ui/             ← UIコンポーネント
        ├── CircularProgress.tsx
        └── TodayBanner.tsx
```

ページのロジックがどこにあるかを探すとき「`components/pages/{ページ名}/` を見ればいい」という明確なルールが出来たので非常に分かりやすくなりました。

工夫した点として「どこに何があるのか？」を直感的に分かりやすい方法でcomponentは作るようにしました。

## Step 7：テスト基盤を整備してロジックのテストを追加する

### テストを先に整備した理由

テストコードはそこまで優先しなくてもOKかなと考えていました。
とはいえ、土台を整備しておいて機能が増えてきた時には必要だからだと判断しました。

「ロジックは変えずにコードを移動する」のがリファクタリングの原則ですが、テストがない状態では「本当に何も壊れていないか」を確認する手段がありません。Vitest・Testing Library・mswを導入し、テストディレクトリを整理した上で、以降のリファクタリングを進めました。

Step 6 で `components/pages/` への移行が完了したタイミングで、移行したフックに対するテストを追加しました。

ディレクトリ構造が安定した今、「このフックはどのページに属するか」が明確になったので、テストの配置先も迷わず決められます。

また、テストが整った状態で以降のリファクタリング（`features/` の解体・コンポーネント設計の見直し）を進めることで、変更のたびに「何も壊れていないか」をテストで確認できる体制ができます。

### 何をテストするか

優先したのは `components/pages/*/hooks/` に移動したページ専用フックです。

```
test/hooks/
├── task-inbox/
│   ├── useFetchInboxTasks.test.ts   ← 一覧取得（正常系・異常系・再取得）
│   └── useCreateInboxTask.test.ts   ← タスク作成（isCreating の変化・コールバック）
├── today/
│   ├── useFetchHome.test.ts
│   └── useCompleteTask.test.ts
├── summary/
│   └── useFetchStats.test.ts
├── weekly-reviews/
│   └── useCreateWeeklyReview.test.ts
├── weekly-review-detail/
│   ├── useFetchWeeklyReview.test.ts
│   └── useUpdateWeeklyReview.test.ts
└── auth/
    ├── useLogin.test.ts
    └── useSignup.test.ts
```

各フックに対して「正常系・異常系・操作系」の3種類を書きました。

```ts
describe('useCreateInboxTask', () => {
  /**
   * 正常系：タスク作成 API が成功するケース
   * - create() 呼び出し中は isCreating が true になること
   * - 完了後に isCreating が false に戻ること
   * - onSuccess コールバックが呼ばれること
   */
  it('タスクを作成すると isCreating が true → false に変化し onSuccess が呼ばれる', async () => {
    server.use(
      http.post('/api/v1/inbox', () => HttpResponse.json(newTaskApiResponse)),
    )

    const { result } = renderHook(() => useCreateInboxTask(onSuccess))

    act(() => {
      result.current.create(newTaskInput)
    })

    expect(result.current.isCreating).toBe(true)

    await waitFor(() => expect(result.current.isCreating).toBe(false))
    expect(onSuccess).toHaveBeenCalledTimes(1)
  })

  /**
   * 異常系：API がエラーを返すケース
   */
  it('API エラー時は isCreating が false に戻り onSuccess は呼ばれない', async () => {
    server.use(http.post('/api/v1/inbox', () => HttpResponse.error()))

    const { result } = renderHook(() => useCreateInboxTask(onSuccess))

    await act(async () => {
      await result.current.create(newTaskInput)
    })

    expect(result.current.isCreating).toBe(false)
    expect(onSuccess).not.toHaveBeenCalled()
  })
})
```

`useNavigate` を内部で使うフック（`useLogin`・`useCreateWeeklyReview` 等）は、`MemoryRouter` でラップしないとエラーになります。

```ts
import { MemoryRouter } from "react-router";

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <MemoryRouter>{children}</MemoryRouter>
);

const { result } = renderHook(() => useLogin(), { wrapper });
```

---

## Step 8：features/ を完全に解体する

### Step 7 を終えて残った課題

ここまでのリファクタリングで `routes/` の薄型化・型定義の集約・APIの整理・フックの統一・テストの追加ができました。

ただ、課題がまだ残っていました。`features/` ディレクトリの存在です。

型定義は `models/` に、API関数は `api/` に外出しされているにもかかわらず、`features/` には `components/` が残ったままになっていました。

**1つの機能に関係するコードが複数のディレクトリに分散している**状態が続いていたのです。

### featuresにあるcomponentsをドメイン毎のcomponents/pages/uiディレクトリに移動

hooks と api の移行が完了した後、`features/` に残っているのはコンポーネントファイルだけになりました。

UIに関してはまずは大きく分けるのは分からなくなるので、
ページ毎に使っているコンポーネントをそれぞれの`components/pages/ui`に移動させることにしました。

## Step 9：Atomic Design を廃止し、3 層構造に切り替える

### Atomic Design を試みて断念した理由

`features/` を解体して `components/pages/` への移行が完了した後、次に向き合ったのが「コンポーネントをどう分類・管理するか」という問いです。

当初は Atomic Design（atom・molecule・organism・page）での整理を検討していました。

実際にある程度まで設計を進めましたが、**「このコンポーネントは Molecule か Organism か」の判断に毎回悩む**という問題に気づきました。

### 「どこに置くか」の判断コストが高い

例えば、`MilestoneList` は organism か molecule か。
`StatusFilter` は molecule か atom か。この問いは明確に答えられません。
判断基準が人によって揺れるため、「なんとなく organism」で決めることになり、分類の意味が薄れます。

### ページ間の依存関係が見えにくくなる

`organisms/TaskList.tsx` と書かれていても、「これはどのページで使っているのか」が即座にわかりません。pages/ 以下で使われているという文脈が、ディレクトリ名から消えてしまいます。

### 採用した 3 層構造

Atomic Design の代わりに、**「どこで使うか」を軸にした 3 層構造**を採用しました。

```
components/
  atoms/      ← ドメインに依存しない汎用 UI パーツ
  shared/     ← 複数ページドメインをまたいで使うコンポーネント
  pages/      ← ページドメイン専用のコンポーネント
    {Domain}/
      ui/     ← そのドメインでしか使わない UI コンポーネント
```

### atoms/ ドメインに依存しない最小単位の部品

`Button`・`Input`・`Modal`・`DatePicker`・`ErrorBoundary` など、どのページからでも使える汎用的な UI パーツを置きます。shadcn/ui のラッパーや、アプリ全体で共通するレイアウト部品もここに入ります。

atomsと名前にしましたが、しっくりくる名前が見つけられなかったのでこちらにしました。

```
atoms/
  Button.tsx
  Input.tsx
  Modal.tsx
  DatePicker.tsx
  EmptyState.tsx
  ErrorBoundary.tsx
  LoadingSpinner.tsx
  DataTable.tsx
  ...
```

### shared/ 複数ページドメインで使うコンポーネント

例えば、`TaskFormModal`・`TaskDeleteDialog`・`TaskDetailDrawer` など、複数のページドメインにまたがって使われるコンポーネントを置きます。「どのページのコンポーネントか」が決められないものがここに来ます。

```
shared/
  TaskFormModal.tsx
  TaskDeleteDialog.tsx
  TaskDetailDrawer.tsx
  GoalFormModal.tsx
  BrandPanel.tsx
  TaskSchema.ts
```

ここに関しては実装していく中で共通化出来るコンポーネントに関しては、
適宜こちらに入れていきます。

### pages/{Domain}/ui/ ドメイン専用コンポーネント

先ほどのStep6の時にfeaturesから移動したディレクトリですが、
ページを構成している部品に関してはこちらを見ればOKな感じにしました。

また、特定のページドメインでしか使わないコンポーネントは、
そのドメインの `ui/` に置きます。「このコンポーネントはどこで使うか」がディレクトリ名で即わかります。

```
pages/
  TaskGoalDetail/
    detail/
      ui/
        GoalHeader.tsx
        MilestoneList.tsx
        TaskList.tsx
        StatusFilter.tsx
        MilestoneFormModal.tsx
        ...
  TaskInbox/
    list/
      ui/
        QuickAddForm.tsx
        TaskInboxRow.tsx
        TaskEditModal.tsx
        ...
```

### 判断ルールがシンプルになった

分類に迷ったときの判断基準を1行で言えます。

```
「2つ以上のページドメインで使う → shared/」
「1つのページドメインでしか使わない → pages/{Domain}/ui/」
「ドメインに依存しない → atoms/」
```

Organism か Molecule か、という問いが完全に消えました。Claude Code への指示も「このコンポーネントは TaskGoalDetail ドメインでしか使わないので `pages/TaskGoalDetail/detail/ui/` に追加して」と明確に伝えられます。

## Step 10：エラーハンドリングを整備する

### エラーメッセージの定数化

各コンポーネントに散らばっていた日本語エラーメッセージを `lib/errors.ts` の `ERROR_MESSAGES` 定数に集約しました。

```ts
// lib/errors.ts
export const ERROR_MESSAGES = {
  TASK_CREATE_FAILED: 'タスクの追加に失敗しました',
  TASK_UPDATE_FAILED: 'タスクの更新に失敗しました',
  TASK_DELETE_FAILED: 'タスクの削除に失敗しました',
  MILESTONE_CREATE_FAILED: 'マイルストーンの作成に失敗しました',
  GOAL_DELETE_FAILED: 'ゴールの削除に失敗しました',
  PASSWORD_CHANGE_FAILED: 'パスワードの変更に失敗しました',
  // ...
} as const
```

同じ文言が複数箇所に散らばっていると、表記が微妙にずれます。定数化することで「正しいメッセージがどこに書かれているか」の迷いがなくなります。

### ErrorBoundary の導入

予期しないレンダリングエラーをページ全体のクラッシュに波及させないために、React の ErrorBoundary クラスコンポーネントを `atoms/ErrorBoundary.tsx` に追加し、`AppLayout.tsx` の `<Outlet />` を囲みました。

```tsx
// layouts/AppLayout.tsx
<main className="bg-muted/30 flex-1 overflow-y-auto">
  <ErrorBoundary>
    <Outlet />
  </ErrorBoundary>
</main>
```

エラー発生時はエラー画面を表示し、「再試行する」ボタンで状態をリセットできます。

## テストはどこまで書くか　AI時代の現実解

### AIがコードを書くようになっても、テストの価値は上がった

AIはコードを速く生成できます。ただし「そのコードが意図通りに動いているか」の判断は人間にしかできません。

以前はテストを書く主な目的が「自分が書いたコードのバグを防ぐこと」でしたが、今は**AIが生成したコードの正しさを検証すること**という役割も加わっています。

さらにテスト自体も AI に書かせることができるので、テストを書くコストは以前より大幅に下がっています。これは「テストの敷居が下がった」ということです。

### 何をテストするか・しないか

では全部テストすればいいかというと、そうではありません。コストが保証価値を超えるなら書かない判断も必要です。

実務での判断基準をシンプルに言うと、**「このコードが壊れたとき、気づくのはいつか？」**です。

```
すぐ気づく（画面が真っ白になる）      → テスト不要
気づきにくい（データが静かに消える）   → テストを書く
本番でしか再現しない                  → テストを書く
```

バグの発見が遅くなるほど、修正コストが上がります。テストの価値はその「発見の遅れを防ぐこと」にあります。

このプロジェクトでの優先順位はこう整理しました。

| 対象                                           | テストするか | 理由                            |
| ---------------------------------------------- | ------------ | ------------------------------- |
| `components/pages/*/hooks/` のページ専用フック | **する**     | APIとUIの橋渡しでバグが出やすい |
| フォーム送信・インタラクション                 | **する**     | ユーザーが直接触う核心操作      |
| 条件分岐のある表示（表示される/されない）      | **軽く書く** | 見落としやすい                  |
| props をそのまま表示するだけのコンポーネント   | **しない**   | 目で確認できる。変更頻度が高い  |
| スタイル・レイアウトの変更                     | **しない**   | TypeScript も保証しない         |

### フックのテストが最もコスパが高い理由

表示系コンポーネントのテストが割に合わない理由は、**変更頻度が高い**からです。テキストが変わる、クラス名が変わる、レイアウトが調整される——これらは「仕様の変更」ではなく「見た目の調整」ですが、テストが壊れます。

一方、フックのテストは変更に強い構造を取れます。ポイントは **msw（Mock Service Worker）を使って HTTP レイヤーだけをモックすること**です。

```ts
// vi.mock でフック関数をモックするとこうなる（実装依存のテスト）
vi.mock('@/components/pages/today/hooks/useFetchHome')
// → フックをリネームしたり移動するとテストが壊れる

// msw で HTTP レイヤーだけ差し替えるとこうなる
server.use(http.get('/api/v1/home', () => HttpResponse.json(mockData)))
// → フックを移動・リネームしてもテストは壊れない
```

msw を使うとフック自体の実装には依存せず、HTTP のリクエストとレスポンスだけを検証できます。リファクタリングでフックを移動したり名前を変えても、テストは通り続けます。これがリファクタリング時の安全網として機能します。

## Before / After まとめ

10ステップのリファクタリングで、コードベースがどう変わったかをまとめます。

### ディレクトリ構成

```
# Before
app/
├── routes/           ← ロジック・UI が全部ここに
├── features/         ← hooks / api / types / components が混在
│   ├── tasks/
│   ├── home/
│   ├── summary/
│   └── weekly_reviews/
└── components/       ← 分類基準が曖昧（atoms / molecules / organisms）

# After
app/
├── routes/           ← 1行の re-export のみ
├── api/              ← API 関数のみ（tasks/ はサブディレクトリで責務分割）
├── models/           ← 型定義・ドメインロジックのみ
└── components/
    ├── atoms/        ← 汎用 UI パーツ
    ├── shared/       ← マルチドメイン共有コンポーネント
    └── pages/        ← ページドメインごとに完結
        ├── Today/
        ├── TaskInbox/
        ├── TaskGoals/
        ├── TaskGoalDetail/
        ├── Summary/
        ├── WeeklyPlan/
        ├── WeeklyReviews/
        ├── WeeklyReviewDetail/
        └── Settings/
```

### 各指標の変化

| 観点                   | Before                                       | After                                                    |
| ---------------------- | -------------------------------------------- | -------------------------------------------------------- |
| routes/ のファイル行数 | 400~500行（ロジック混在）                    | 1行（re-export のみ）                                    |
| 型定義の場所           | features/ 各所に散在・重複あり               | models/ に集約                                           |
| API 関数の場所         | features/{domain}/api.ts に散在              | api/ に集約・増える場合はサブディレクトリ分割            |
| フックの命名           | execute / isLoading が混在                   | create / update / remove / isCreating に統一             |
| コンポーネント分類     | Atom / Molecule / Organism（判断基準が曖昧） | atoms / shared / pages/{Domain}/ui/ （使用範囲で決まる） |
| エラーメッセージ       | 各コンポーネントに直書き                     | ERROR_MESSAGES 定数に集約                                |
| テスト                 | なし                                         | フック単位でカバー（msw 使用）                           |
| ドキュメント           | 1ファイルに数千行                            | 関心事ごとに分割                                         |
| features/              | 全コードが集まる中心地                       | 廃止・削除済み                                           |

---

## 今後の課題

### 機能拡大した時のコンポーネント設計

ある程度のコンポーネントでしたら、3層設計でやっていけますが、
またコンポーネントが増えてきたら、また設計を見直す必要があります。

Atomic Designも先ほど掲げましたが、実際に導入するとなると、
その手法通りに上手くいくとは限りません。

チーム内のコーディングスタイルや設計、考え方は違います。

ですが、その設計パターンを知って、メリット・デメリットを理解してどのように改善していくかの能力が必要になってくるかなと思います。

### Claude.mdの命令とドキュメントの設計理解、運用理解を深める

今回は開発はざっくりとした設計で進めてみましたが、案の定曖昧なまま生成して上手くいかないことが多くありました。

開発のフェーズにもよるかなと思うのですが、
実装が早くなった分、ビジネスガイド側の要求、要件定義、テーブル設計...etc
に加えて、claudeのmdファイルをどのように運用していくかのベストな方法も見つけていきたいと思います。

## まとめ

AIコーディングの時代では、「コードを書くスピード」は劇的に上がりますが、
一方で、**書いたコードを維持・拡張していくコストは設計の質に大きく左右されます。**

最初から完璧な設計を目指す必要はありません。
むしろ、プロトタイプ段階では**まず動くものを作る方が現実的な判断です。**

ただし、ある規模を超えたタイミングで設計を見直す勇気を持つことが大切です。

今回やったことをまとめると、

1. **ドキュメントを関心事ごとに分割する** — 1ファイルに全部書かず、役割が明確なファイルに分ける
2. **小さい変更から始める** — 命名の統一など「ロジックを変えない変更」で感覚をつかむ
3. **型・API・フック・UIを順番に整理する** — 一気にやらず、1 Issue = 1 PR で影響範囲を小さく保つ
4. **ページ単位でコードを凝集させる** — `components/pages/` を軸に「このページのことはここを見ればわかる」状態を作る
5. **移行中の共存状態を許容する** — 古い構造と新しい構造が一時的に共存するのは自然なこと
6. **大きなファイルは責務で分割する** — `api/tasks.ts` を `api/tasks/goals.ts`・`tasks.ts`・`milestones.ts` に分けたように、1ファイルが膨らんできたら責務で切る
7. **テストはロジック周りに集中する** — 表示系より「フックの正常系・異常系」を優先。msw で HTTP レイヤーだけモックするとリファクタリングに強いテストになる
8. **Atomic Design より「どこで使うか」で分類する** — Organism か Molecule かで悩む時間は、atoms / shared / pages/{Domain}/ui/ の3分類なら不要になる
9. **エラーハンドリングは一元化する** — メッセージを定数化し ErrorBoundary でアプリ全体をガードする
10. **経緯をドキュメントに残す** — なぜその設計になったかを `refactoring.md` に記録する

これらはAI時代の開発においても変わらない、コードベースを長期的に維持するための基本的な考え方だと感じています。
