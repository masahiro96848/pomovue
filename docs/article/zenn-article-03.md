「コントローラに全部書いてたら、自分のコードが読めなくなった」

ある日、バグ報告を受けて該当のコントローラを開いたとき、**自分で書いたはずのコードがまったく頭に入ってこない**ことに気づきました。

196行。private メソッドが11個。フィルタ、ソート、グルーピング、サマリー計算、JSON整形 ——「何をしているか」を把握するだけで10分かかる。バグの原因にたどり着く前に、コードを読む体力が尽きました。

正確に言えば、これは「自分で書いた」コードではありません。**Claude Code に書かせたコード**です。AIが速く書いてくれた分、自分の理解が追いついていなかった。そしてそのツケが、バグ修正の場面で一気に返ってきたのです。

前回のフロントエンド編（[zenn-article-02](./zenn-article-02.md)）に続き、今回はバックエンド編。Rails API の Fat Controller を **7ステップ** で段階的に解体した記録です。

### この記事で扱うアプリ

題材は、 **タスク管理アプリ** です。主な機能は以下のとおり。

- **ダッシュボード** — 今日やるべきアイテムをフィルタ・ソートして一覧表示。進捗サマリーも返す
- **アイテム管理** — プロジェクト配下のアイテムを CRUD する。受信箱（未分類）もある
- **分析** — 完了数の推移、連続稼働日数（ストリーク）、週別トレンドを集計
- **週次レポート** — 1週間の振り返り。達成・未達成アイテム、曜日別・プロジェクト別の統計

バックエンドは JSON API に徹し、フロントが表示を担当する構成です。機能が増えるにつれ、コントローラにロジックが溜まっていき、Fat Controller が生まれました。

:::message
この記事のサンプルコードは、実際の実装をもとに**モデル名・フィールド名をダミーに置き換えたもの**です。設計パターンや構造の変化に集中できるようにしています。
:::

---

## 「動くけど読めない」コントローラの正体

### 何が起きていたのか

機能を追加するたびに、コントローラに処理を書き足していました。最初は30行だったコントローラが、気づけばこうなっていました。

| コントローラ     | 行数  | 実態                                                            |
| ---------------- | ----- | --------------------------------------------------------------- |
| ダッシュボード用 | 196行 | フィルタ・ソート・グルーピング・サマリー計算・JSON整形の5役兼任 |
| レポート用       | 169行 | 統計計算と4種類のJSON整形が共存                                 |
| 分析用           | 114行 | `render json:` は2行。残り112行は全部計算ロジック               |
| CRUD 用          | 105行 | 同じ JSON 整形メソッドが3ファイルにコピペ                       |

問題は行数ではありません。**1つのファイルに複数の責務が詰め込まれていること**です。

Rails（に限らず MVC フレームワーク全般）で、コントローラの本来の仕事は **「HTTP リクエストを受け取り、処理を委譲し、レスポンスを返す」** だけです。しかし実際には「とりあえずコントローラに書く」が一番手っ取り早い。AIに指示するときも「このコントローラにこの機能を追加して」と言えば動くものが出てくる。

その繰り返しが Fat Controller を生みます。

### なぜ放置できなくなったか

動いている間は問題ありません。でも3つのタイミングで、Fat Controller は牙をむきます。

**バグを直すとき。** 196行の中から該当箇所を見つけるだけで消耗する。`build_summary` と `build_groups` と `filter_by_range` がどう連携しているか、コードを行ったり来たりして追わないとわからない。

**機能を追加するとき。** 新しい処理をどの private メソッドの近くに書くべきか迷う。既存のメソッドと名前が被りそうになる。影響範囲が見えない。

**AIに修正を指示するとき。** 「このコントローラの `build_summary` を直して」と言っても、196行の文脈をAIが正しく把握できるとは限らない。コードの単位が大きいほど、指示の精度は下がる。

---

## 設計方針：「どこに何を置くか」のルールを先に決める

### 切り出し先は3つ

オブジェクト指向の **単一責務の原則（SRP）**に従えば、コントローラに残すべきは HTTP の橋渡しだけです。それ以外は責務に応じて別の場所に置きます。

- **クエリの構築** → Model scope（ActiveRecord のスコープ機能で、再利用可能なクエリ条件に名前を付ける）
- **ビジネスロジック・集計** → Service オブジェクト（PORO = Plain Old Ruby Object で切り出す）
- **JSON整形** → Serializer（レスポンスの JSON 構造を定義する専用クラス）

よくある解決策として「Active Model Serializers や jbuilder で全部切り出す」がありますが、今回は gem に頼らず **Plain Ruby クラス** で実装しました。依存を増やしたくなかったのと、責務の切り分けを自分の頭で考える訓練にしたかったからです。

### 判断に迷わないための基準表

「この処理はどこに置くべき？」で毎回悩むのは時間の無駄です。最初にルールを決めました。

| 責務                   | 切り出し先             | 判断基準                             |
| ---------------------- | ---------------------- | ------------------------------------ |
| クエリ条件             | Model scope            | 複数コントローラで使われるクエリ     |
| 共通 JSON 整形         | Serializer             | 3箇所以上で重複している JSON 変換    |
| ビジネスロジック・集計 | Service                | コントローラに書くには複雑すぎる処理 |
| 画面固有の JSON 整形   | コントローラの private | 1箇所でしか使わないもの              |

このルールがあるだけで、判断のスピードが格段に上がりました。

### 全体計画：7ステップに分ける理由

全部を一気に直すのはリスクが高すぎます。1ステップ = 1PR で、各ステップ後に RSpec と RuboCop が通ることを確認してからマージします。

| Step | 内容                                                   | 対象               |
| ---- | ------------------------------------------------------ | ------------------ |
| 1    | Model scope + Serializer 導入                          | 全コントローラ共通 |
| 2    | 分析コントローラ → Service 切り出し                    | 分析               |
| 3    | ダッシュボードコントローラ → Service + Serializer 分離 | ダッシュボード     |
| 4    | レポートコントローラ → Service + Serializer 分離       | レポート           |
| 5    | モデル名リネーム（ドメイン用語を正す）                 | 全レイヤー         |
| 6    | コントローラをドメイン別 namespace に再編成            | バックエンド全体   |
| 7    | フロントエンド API 層 + テストコードの構造整理         | フロント・テスト   |

Step 1 が最も重要です。ここで scope と Serializer の土台を作っておくことで、Step 2〜4 は「パターンに乗せるだけ」になります。

---

## Step 1：重複を潰し、土台を作る

### 同じメソッドが3ファイルに散らばっていた

#### Before

```ruby
# ダッシュボードにも、レポートにも、CRUDコントローラにもあった
def item_json(item)
  {
    id:       item.id,
    title:    item.title,
    status:   item.status,
    priority: item.priority,
    due_date: item.due_date,
    # ... 10項目以上のキーが続く
  }
end
```

1箇所で変更すれば、残りの2箇所も手動で合わせる必要がある。実際に「ダッシュボードでは新しいフィールドが返るのに、レポート画面では古い形式のまま」というバグが起きました。

クエリの直書きも同様です。

```ruby
# 「アクティブなプロジェクトに属するアイテム」を取得するクエリが複数コントローラに直書き
current_user.items
  .joins(:project)
  .where(projects: { status: 'active' })
```

ActiveRecord の `joins` + `where` でテーブル結合フィルタしていますが、テーブル名が変わったら修正漏れが確実に起きます。

#### After

**Model scope** でクエリ条件に名前を付けました。Rails の `scope` はクラスメソッドのシンタックスシュガーで、メソッドチェーンで組み合わせられるのが特徴です。

```ruby
# app/models/item.rb
class Item < ApplicationRecord
  scope :incomplete,        -> { where.not(status: 'done') }
  scope :active_project,    -> { joins(:project).where(projects: { status: 'active' }) }
  scope :finished_between,  ->(from, to) {
    where(finished_at: from.beginning_of_day..to.end_of_day)
  }
  scope :scheduled_today, lambda { |today = Time.zone.today|
    where(
      'items.scheduled_at IS NOT NULL ' \
      'OR (items.due_date IS NOT NULL AND items.due_date <= ?)',
      today
    )
  }
end
```

重複していた `item_json` は **Serializer に一元化**しました。gem は使わず `as_json` メソッドを持つ Plain Ruby クラスです。

```ruby
# app/serializers/item_serializer.rb
class ItemSerializer
  def initialize(item)
    @item = item
  end

  def as_json
    {
      id:           @item.id,
      project_id:   @item.project_id,
      phase_id:     @item.phase_id,
      phase_name:   @item.phase&.title,
      title:        @item.title,
      description:  @item.description,
      status:       @item.status,
      priority:     @item.priority,
      due_date:     @item.due_date,
      scheduled_at: @item.scheduled_at,
      category:     @item.category,
      created_at:   @item.created_at,
      updated_at:   @item.updated_at
    }
  end
end
```

呼び出し側の変化はシンプルです。

```ruby
# Before: コントローラごとに item_json を定義
render json: { items: items.map { |t| item_json(t) } }

# After: Serializer に委譲（どのコントローラからも同じ呼び方）
render json: { items: items.map { |t| ItemSerializer.new(t).as_json } }
```

### なぜこれを最初にやるのか

scope があると、後の Step で `user.items.active_project.incomplete.scheduled_today(today)` のように自然言語に近い表現でクエリを組み立てられます。Serializer があると、Service の中で JSON 整形を気にしなくていい。

**この土台があるかないかで、Step 2〜4 の作業量が劇的に変わります。**

---

## Step 2：114行 → 17行。計算ロジックを追い出す

### `render json:` 以外、全部計算だった

#### Before

```ruby
# 分析コントローラ（114行）
class AnalyticsController < ApplicationController
  TREND_WEEKS = 8

  def show
    today      = Time.zone.today
    week_start = today.beginning_of_week(:monday)
    week_end   = today.end_of_week(:monday)

    render json: {
      total_finished_count: total_finished_count,
      week_finished_count:  week_finished_count(week_start, week_end),
      streak_days:          calculate_streak(today),
      max_streak_days:      calculate_max_streak,
      current_week_reported: current_week_reported?(week_start)
    }, status: :ok
  end

  private

  def calculate_streak(today)
    finished_dates = finished_date_set(90.days.ago.to_date, today)
    streak = 0
    date   = today
    streak += 1 and date -= 1.day while finished_dates.include?(date)
    streak
  end

  def calculate_max_streak
    # 全期間の最大連続稼働日数を計算（30行以上のロジック）
    # ...
  end

  # ... この下にまだ 60行以上の private メソッドが続く
end
```

`calculate_streak` や `calculate_max_streak` は HTTP と無関係な純粋なビジネスロジックです。コントローラに置いてあると、**このロジックだけテストしたくてもリクエストスペック経由でしか確認できません**。

#### After

```ruby
# 分析コントローラ（17行）
module Api
  module V1
    module Analytics
      class AnalyticsController < ApplicationController
        def show
          render json: ::Analytics::OverviewService.new(current_user).call,
                 status: :ok
        end

        def weekly_trend
          render json: ::Analytics::TrendService.new(current_user).call,
                 status: :ok
        end
      end
    end
  end
end
```

集計ロジックは **Service オブジェクト** に移動。`initialize` で依存を受け取り、`call` で結果を返す PORO です。

```ruby
# app/services/analytics/overview_service.rb
module Analytics
  class OverviewService
    def initialize(user)
      @user = user
    end

    def call
      today      = Time.zone.today
      week_start = today.beginning_of_week(:monday)
      week_end   = today.end_of_week(:monday)

      {
        total_finished_count: @user.items.done.count,
        week_finished_count:  @user.items.finished_between(week_start, week_end).count,
        streak_days:          calculate_streak(today),
        max_streak_days:      calculate_max_streak,
        current_week_reported: @user.reports.exists?(week_start_date: week_start)
      }
    end

    private

    def calculate_streak(today)
      finished_dates = finished_date_set(90.days.ago.to_date, today)
      streak = 0
      date   = today
      streak += 1 and date -= 1.day while finished_dates.include?(date)
      streak
    end

    def calculate_max_streak
      dates = @user.items
                   .where.not(finished_at: nil)
                   .pluck(:finished_at)
                   .map { |at| at.in_time_zone.to_date }
                   .uniq.sort
      max_streak_from(dates)
    end

    def max_streak_from(dates)
      max_streak     = 0
      current_streak = 0
      prev_date      = nil

      dates.each do |date|
        current_streak = prev_date && date == prev_date + 1.day ? current_streak + 1 : 1
        max_streak     = [max_streak, current_streak].max
        prev_date      = date
      end

      max_streak
    end

    def finished_date_set(from, to)
      @user.items
           .finished_between(from, to)  # ← Step 1 の scope がここで活きる
           .pluck(:finished_at)
           .map { |at| at.in_time_zone.to_date }
           .uniq.to_set
    end
  end
end
```

コントローラを開いた瞬間に「2つの集計結果を返すだけ」と分かる。Service に切り出したことで、`OverviewService.new(user).call` の戻り値を直接テストできるようにもなりました。

---

## Step 3：196行の最重症患者を手術する

### 11個の private メソッドが1つのアクションに奉仕していた

#### Before

```ruby
# ダッシュボードコントローラ（196行）
class DashboardController < ApplicationController
  def index
    today  = Time.zone.today
    range  = normalized_range
    sort   = normalized_sort
    groups = build_groups(filter_by_range(base_scope, range, today), sort)

    render json: {
      date: today, range: range, sort: sort,
      summary: build_summary(today),
      groups:  groups
    }, status: :ok
  end

  private

  # ── フィルタ系（3メソッド）──────────
  def base_scope
    current_user.items
      .joins(:project).where(projects: { status: 'active' })
      .includes(:project, :phase)
  end

  def filter_by_range(scope, range, today)
    active = scope.where.not(status: 'done')
    case range
    when 'today'
      active.where('items.scheduled_at IS NOT NULL OR items.due_date <= ?', today)
    when 'week'
      active.where('items.due_date <= ?', today.end_of_week(:monday))
    else
      active
    end
  end

  # ── ソート系（2メソッド）──────────
  def sort_items(items, sort) ...
  def sort_key_for(item, sort) ...

  # ── グルーピング系（3メソッド）──────────
  def build_groups(items, sort) ...
  def project_group_json(project, items) ...
  def build_inbox_group(inbox_entries) ...

  # ── サマリー系 ──────────
  def build_summary(today) ...

  # ── JSON整形（重複）──────────
  def item_json(item) ...
end
```

フィルタの結果をソートに渡し、ソートの結果をグルーピングに渡し…という処理の流れを追うのに、ファイル内を上下にスクロールし続ける必要がありました。

#### After

```ruby
# ダッシュボードコントローラ — index アクション
def index
  result = ::Dashboard::QueryService.new(
    current_user,
    range: params[:range],
    sort:  params[:sort]
  ).call

  render json: result, status: :ok
end
```

| 切り出し先                  | 責務                                     | 行数    |
| --------------------------- | ---------------------------------------- | ------- |
| `Dashboard::QueryService`   | フィルタ・ソート・グルーピング           | 約100行 |
| `Dashboard::SummaryService` | 今日の進捗サマリー                       | 約30行  |
| `ItemSerializer`            | JSON 整形（Step 1 で作ったものを再利用） | —       |

```ruby
# app/services/dashboard/summary_service.rb
module Dashboard
  class SummaryService
    def initialize(user)
      @user = user
    end

    def call
      today              = Time.zone.today
      active_scope       = @user.items.active_project         # ← Step 1 の scope
      scheduled_today    = active_scope.incomplete.scheduled_today(today)  # ← scope の連鎖
      done_today         = active_scope.where(finished_at: today.all_day)

      {
        total:   scheduled_today.count + done_today.count,
        done:    done_today.count,
        overdue: scheduled_today.where(items: { due_date: ...today }).count
      }
    end
  end
end
```

`active_scope.incomplete.scheduled_today(today)` — Step 1 で定義した scope がチェーンで繋がっています。日本語で読むと「アクティブプロジェクトの、未完了の、今日対象のアイテム」。SQLを読むより断然わかりやすい。

`QueryService` 内でも、Step 1 の Serializer がそのまま使えます。

```ruby
# QueryService 内でのグループ構築（抜粋）
def project_group_json(project, project_items)
  {
    project: { id: project.id, name: project.name, color: project.color },
    items:   project_items.map { |t| ItemSerializer.new(t).as_json }
  }
end
```

Service の行数はコントローラより多い（約100行）。でも **「クエリとソートを組み立てる」という単一の責務**しか持たないので、読みやすさは段違いです。196行の中に5つの責務が混在していたのとは、根本的に違います。

---

## Step 4：パターンが確立すると、手が止まらなくなる

### 4種類の JSON 整形が混在していた

#### Before

```ruby
# レポートコントローラ（169行）
private

def report_json(report, prev_count:)
  {
    id: report.id,
    period_start: report.period_start,
    finished_count: report.finished_count,
    finished_items: finished_items_json(report),
    remaining_items: remaining_items_json(report),
    # ...
  }
end

def finished_item_json(item)
  { id: item.id, title: item.title, project_name: item.project.name }
end

def remaining_item_json(item)
  # 持ち越し回数の計算付き（10行）
end

def overdue_item_json(item)
  # 期限超過アイテム用（5行）
end
```

stats アクション内には曜日別・プロジェクト別の集計ロジックも。`finished_at` から曜日を割り出してグルーピングする20行超のコードです。

#### After

```ruby
# レポートコントローラ — stats アクション
def stats
  report = current_user.reports.find(params[:id])
  result = ::Reports::StatsService.new(report, current_user).call
  render json: result, status: :ok
end
```

```ruby
# app/serializers/report_serializer.rb（抜粋）
class ReportSerializer
  def initialize(report, user, prev_count: nil)
    @report     = report
    @user       = user
    @prev_count = prev_count
  end

  def as_json
    period_start = @report.period_start
    period_end   = @report.period_end

    {
      id:                  @report.id,
      period_start:        period_start,
      period_end:          period_end,
      finished_count:      @report.finished_count,
      prev_finished_count: @prev_count,
      mood:                @report.mood,
      reflection:          @report.reflection,
      finished_items:      finished_items_json(period_start, period_end),
      remaining_items:     remaining_items_json(period_start, period_end)
    }
  end

  private

  def finished_items_json(period_start, period_end)
    @user.items
         .includes(:project, :phase)
         .finished_between(period_start, period_end)  # ← Step 1 の scope
         .map do |item|
           { id: item.id, title: item.title,
             project_name: item.project.name,
             phase_name: item.phase&.title }
         end
  end
end
```

```ruby
# app/services/reports/stats_service.rb
module Reports
  class StatsService
    DAY_OF_WEEK_KEYS = %w[sun mon tue wed thu fri sat].freeze

    def initialize(report, user)
      @report = report
      @user   = user
    end

    def call
      items = @user.items
                   .includes(:project)
                   .finished_between(
                     @report.period_start,
                     @report.period_end
                   )
      {
        by_day_of_week: day_of_week_counts(items),
        by_project:     project_counts(items)
      }
    end

    private

    def day_of_week_counts(items)
      counts = Hash.new(0)
      items.each do |item|
        counts[DAY_OF_WEEK_KEYS[item.finished_at.in_time_zone.wday]] += 1
      end
      DAY_OF_WEEK_KEYS.map { |day| { day: day, finished_count: counts[day] } }
    end

    def project_counts(items)
      rows = items.group_by(&:project).map do |project, ts|
        { project_id: project.id, project_name: project.name,
          color: project.color, finished_count: ts.size }
      end
      rows.sort_by { |row| -row[:finished_count] }
    end
  end
end
```

**169行 → 77行。** ここで意識したのは、`overdue_item_json` はあえてコントローラの private に残したことです。1箇所でしか使わない画面固有の整形まで Serializer に出すと、ファイルが増えるだけで見通しは良くなりません。「全部出す」より「出すべきものだけ出す」。

4回目ともなると、「scope → Service → Serializer」の流れが体に染みついていて、ほとんど迷いませんでした。

---

## Step 5：コードに書いてある名前が、ユーザーの言葉と違った

DB・API・フロントすべてで `task_group` という名前を使っていました。でもユーザーにとっては「プロジェクト」です。

コードを読むたびに「`task_group` って、あのプロジェクトのことね」と脳内変換が走る。AIへの指示でも名前が混在して混乱する。DDD でいう **ユビキタス言語** の問題です。

```ruby
# Before
class TaskGroup < ApplicationRecord
  has_many :items
end

# After
class Project < ApplicationRecord
  has_many :items
end
```

DB テーブルのリネーム、Model、API パス（`/api/v1/task_groups` → `/api/v1/projects`）、フロントの型定義とコンポーネント、すべてを一括変更しました。

Step 1〜4 で構造を整えた後だからこそ、影響範囲が見通せました。構造がぐちゃぐちゃな状態でリネームをやったら、確実にどこかが壊れていたはずです。

---

## Step 6：コントローラを「住所」で整理する

### Service は整理済みなのに、コントローラだけフラットだった

#### Before

```
controllers/api/v1/
├── dashboard_controller.rb
├── notifications_controller.rb
├── items_controller.rb
├── projects_controller.rb
├── inbox_controller.rb
├── analytics_controller.rb
├── profile_controller.rb
└── reports_controller.rb
```

Service・Serializer はドメイン別に分かれているのに、コントローラだけフラット。Rails では `module` のネストがディレクトリ構造に直結するため、`namespace` を使えば自然にドメイン別ディレクトリが作られます。

#### After

```
controllers/api/v1/
├── auth/              # 認証
├── dashboard/         # ダッシュボード（通知も統合）
├── items/             # アイテム管理（プロジェクト・アイテム・受信箱）
├── analytics/         # 分析（旧 stats）
├── settings/          # 設定（旧 profile）
└── reports/           # レポート
```

`routes.rb` も同時に整理。

```ruby
# Before
namespace :api do
  namespace :v1 do
    get 'analytics', to: 'analytics#show'
    get 'profile',   to: 'profile#show'
    resources :projects
    resources :reports
  end
end

# After
namespace :api do
  namespace :v1 do
    # Dashboard
    get  'dashboard/items',         to: 'dashboard/dashboard#items'
    post 'dashboard/items',         to: 'dashboard/dashboard#create_item'
    get  'dashboard/notifications', to: 'dashboard/dashboard#notifications'

    # Analytics
    get 'analytics',              to: 'analytics/analytics#show'
    get 'analytics/weekly_trend', to: 'analytics/analytics#weekly_trend'

    # Settings
    get   'profile', to: 'settings/accounts#show'
    patch 'profile', to: 'settings/accounts#update'

    # Items
    resources :projects, controller: 'items/projects' do
      resources :items, controller: 'items/items'
    end

    # Reports
    resources :reports, controller: 'reports/reports'
  end
end
```

コントローラ・Service・Serializer が同じドメイン構造になったことで、「dashboard の処理は？」→「どのレイヤーでも dashboard/ を開けばいい」と即座に答えが出るようになりました。

---

## Step 7：フロント・テストにも同じ構造を広げる

バックエンドは整理できた。でもフロントの `api/` ディレクトリとテストファイルは旧構造のまま。ここを揃えないと、「バックエンドは dashboard/ なのにフロントでは dashboard.ts と notifications.ts が別ファイル」という不整合が残ります。

#### Before

```
# フロント
frontend/app/api/
├── dashboard.ts
├── notifications.ts
├── inbox.ts
└── items/

# テスト
spec/requests/api/v1/
├── dashboard_spec.rb
├── notifications_spec.rb
├── projects_spec.rb
└── ...
```

#### After

```
# フロント
frontend/app/api/
├── dashboard/
│   └── dashboard.ts        # notifications.ts を統合
├── item/
│   ├── projects.ts
│   ├── items.ts
│   ├── phases.ts
│   └── inbox.ts
├── analytics.ts
├── settings.ts
└── reports.ts

# テスト
spec/requests/api/v1/
├── dashboard/
├── items/
├── analytics/
├── settings/
└── reports/
```

API パス定数もドメイン別に。

```typescript
// Before
export const API_ROUTES = {
  DASHBOARD_ITEMS: '/api/v1/dashboard/items',
  NOTIFICATIONS: '/api/v1/dashboard/notifications',
  PROJECTS: '/api/v1/projects',
}

// After
export const API_ROUTES = {
  DASHBOARD: {
    ITEMS: '/api/v1/dashboard/items',
    NOTIFICATIONS: '/api/v1/dashboard/notifications',
  },
  ITEM: {
    PROJECTS: '/api/v1/projects',
    PROJECT: (id: number) => `/api/v1/projects/${id}`,
    PROJECT_ITEMS: (projectId: number) => `/api/v1/projects/${projectId}/items`,
  },
  ANALYTICS: {
    INDEX: '/api/v1/analytics',
    WEEKLY_TREND: '/api/v1/analytics/weekly_trend',
  },
} as const
```

`as const` を使うことで TypeScript がリテラル型として推論するため、パスの typo がコンパイル時に弾かれます。

バックエンド・フロント・テストの **3層すべてが同じドメイン構造** に揃いました。

---

## 7ステップの結果

### コントローラの行数

| コントローラ     | Before | After | 削減率   |
| ---------------- | ------ | ----- | -------- |
| ダッシュボード用 | 196行  | 71行  | **-64%** |
| レポート用       | 169行  | 77行  | **-54%** |
| 分析用           | 114行  | 17行  | **-85%** |
| CRUD 用          | 105行  | 88行  | -16%     |

### ディレクトリ構造

```
# Before
controllers/api/v1/
├── dashboard_controller.rb    # 196行に5つの責務
├── analytics_controller.rb    # 114行の計算ロジック
└── ...（フラットに8ファイル）
services/                      # 存在しない
serializers/                   # 存在しない

# After
controllers/api/v1/
├── dashboard/                 # HTTP の入口と出口だけ
├── items/
├── analytics/
├── settings/
└── reports/
serializers/
├── item_serializer.rb         # 共通の JSON 整形
├── report_serializer.rb
└── dashboard/
    └── group_serializer.rb
services/
├── dashboard/
│   ├── query_service.rb       # フィルタ・ソート・グルーピング
│   └── summary_service.rb     # 今日の進捗サマリー
├── analytics/
│   ├── overview_service.rb    # 全体統計・ストリーク計算
│   └── trend_service.rb       # 週別トレンド
└── reports/
    └── stats_service.rb       # 曜日別・プロジェクト別集計
```

---

## 振り返り：何が変わって、何が変わらなかったか

### 変わったこと

**バグ修正の初動が速くなった。** 「サマリーの数値がおかしい」→ `SummaryService` を開く。196行のコントローラの中を探し回る時間がなくなった。

**AIへの指示が通りやすくなった。** 「Service の `call` を直して」は「コントローラの `build_summary` を直して」より精度が高い。コードの単位が小さいほど、AIも人間も迷わない。

**機能追加で迷わなくなった。** 「この処理はどこに書く？」→ 判断基準表を見る。3箇所以上で使うなら Serializer、1箇所なら private、複雑なら Service。

### 変わらなかったこと

**コードの総量は減っていない。** コントローラの行数は減ったが、Service と Serializer のファイルが増えた。トータルの行数はむしろ微増している。

でもそれでいい。問題は行数ではなく、**1つのファイルを開いたときに「何をしているか」が即座にわかるかどうか**です。196行のコントローラと、30行の Service では、読みやすさがまったく違います。

### この順番でやってよかったこと

**Step 1 の scope + Serializer を最初にやったこと。** これがなければ、Step 2〜4 は毎回ゼロからクエリを書き直す羽目になっていた。最初の1歩に投資する価値は大きい。

**構造を整えてからリネームしたこと（Step 5）。** Fat Controller のまま全レイヤーリネームをやったら、確実にどこかで漏れていた。

**1変更 = 1PRを徹底したこと。** 7ステップを1つの PR にまとめていたら、レビューもロールバックも不可能だった。各ステップで RSpec が通ることを確認してからマージ。「壊さず進める」がリファクタリングの鉄則です。

最後に。設計ルールは人間のためだけではありません。**AIに書かせるためのルール**でもあります。「Service に集計ロジックを書いて、コントローラでは `Service.new(user).call` するだけにして」と指示すれば、AIは意図通りのコードを生成してくれます。ルールが曖昧だと、毎回違うスタイルで書いてくる。

ある機能を見たければ、どのレイヤーでも同じ名前のディレクトリを開けばいい。この見通しの良さが、7ステップかけた最大の成果です。
