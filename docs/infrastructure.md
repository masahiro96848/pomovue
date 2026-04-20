# インフラ設計書

**作成日**: 2026-03-16
**更新日**: 2026-03-16

---

## 1. 構成方針

### デプロイ先

| 役割 | サービス | URL形式 |
|------|---------|---------|
| **フロントエンド** | **Vercel** | `https://momentio.vercel.app`（カスタムドメイン設定可） |
| **バックエンド（Rails API）** | **Google Cloud Run** | `https://momentio-api-xxxx-an.a.run.app` |
| **データベース** | **Neon**（PostgreSQL） | `ep-xxx.ap-southeast-1.aws.neon.tech` |
| **メール送信** | **Resend** | API経由 |
| **エラー監視** | **Sentry** | `sentry.io` |

### 目標コスト: 月 $0〜5（個人開発スケール）

### なぜこの構成か

| サービス | 理由 |
|---------|------|
| **Vercel** | Vite + React Router v7 との相性が最高。無料枠で個人開発は十分。GitHub 連携でゼロ設定デプロイ |
| **Cloud Run** | Docker コンテナをそのままデプロイ。**リクエストがないと課金ゼロ**。既存の Dockerfile 資産をそのまま活用 |
| **Neon** | サーバーレス PostgreSQL。無料枠（0.5GB / 月10時間コンピュート）で十分スタートできる。コールドスタート対応 |
| **Resend** | 無料枠 3,000通/月・100通/日。Rails との統合が簡単。メール到達率が高い |
| **Sentry** | エラー・パフォーマンス監視。無料枠（5,000エラー/月）で個人開発に十分 |

---

## 2. アーキテクチャ全体像

```
[ユーザー (ブラウザ)]
        │
        │ HTTPS
        ▼
┌──────────────────────┐
│        Vercel        │  ← フロントエンド（React / Vite）
│   (CDN + Edge Network)│    自動 HTTPS・グローバル CDN 配信
│                      │    デプロイ: main ブランチへの push で自動
└──────────┬───────────┘
           │ API リクエスト（HTTPS /api/v1/...）
           ▼
┌──────────────────────┐
│  Google Cloud Run    │  ← バックエンド（Rails 8 API）
│  asia-northeast1     │    Dockerコンテナ・リクエスト数に応じて自動スケール
│  （東京リージョン）   │    0リクエスト時はインスタンス数0（課金ゼロ）
│                      │    デプロイ: main ブランチへの push で自動
└──────────┬───────────┘
           │ SQL（SSL / サーバーレス接続）
           ▼
┌──────────────────────┐
│         Neon         │  ← データベース（PostgreSQL）
│  （サーバーレスPG）   │    自動スケール・自動バックアップ
│                      │    ブランチ機能でステージング環境も作れる
└──────────────────────┘

横断サービス:
┌──────────────────────┐   ┌──────────────────────┐
│        Sentry        │   │        Resend        │
│  エラー監視・トレース  │   │      メール送信       │
│  フロント・バック両方  │   │  リマインダー・通知等  │
└──────────────────────┘   └──────────────────────┘
```

---

## 3. コスト試算

### 月額コスト（個人開発スケール）

| サービス | 無料枠 | 想定使用量 | 月額 |
|---------|--------|----------|------|
| **Vercel** | 100GB 帯域 / 無制限デプロイ | 個人利用なら余裕で無料枠内 | **$0** |
| **Cloud Run** | 200万リクエスト / 360,000 vCPU秒 / 月 | 個人利用なら無料枠内 | **$0〜1** |
| **Neon** | 0.5GB ストレージ / 月10時間コンピュート | 無料枠内 | **$0** |
| **Resend** | 3,000通/月・100通/日 | 無料枠内 | **$0** |
| **Sentry** | 5,000エラー / 月 | 無料枠内 | **$0** |
| **GCP Artifact Registry** | 0.5GB | Docker イメージ保存 | **$0〜1** |
| **合計** | | | **$0〜2 / 月** |

### スケールした場合のコスト目安

| ユーザー規模 | 月額目安 |
|------------|---------|
| 〜100人 | $0〜5 |
| 〜1,000人 | $5〜20 |
| 〜10,000人 | $20〜100 |

---

## 4. 各サービスのセットアップ

### 4-1. Neon（DB）

1. [neon.tech](https://neon.tech) でプロジェクト作成（リージョン: `ap-southeast-1` 推奨）
2. Dashboard > Connection Details > Connection string をコピー
3. **Pooled connection**（`-pooler`付きURL）を Rails で使う

**接続文字列の形式**
```bash
# 通常接続（マイグレーション用）
DATABASE_URL=postgresql://user:password@ep-xxx.ap-southeast-1.aws.neon.tech/momentio?sslmode=require

# プール接続（本番アプリ用・-pooler付き）
DATABASE_URL=postgresql://user:password@ep-xxx-pooler.ap-southeast-1.aws.neon.tech/momentio?sslmode=require
```

**Rails の設定**
```yaml
# config/database.yml
production:
  adapter: postgresql
  url: <%= ENV['DATABASE_URL'] %>
  pool: <%= ENV.fetch("RAILS_MAX_THREADS") { 5 } %>
```

**Neon のブランチ機能を活用**
```
main ブランチ    → 本番DB
dev ブランチ     → ステージング環境（本番データのコピーをワンクリックで作成）
feature ブランチ → スキーマ変更の検証
```

---

### 4-2. Google Cloud Run（Rails API）

#### 本番用 Dockerfile

```dockerfile
# api-server/Dockerfile.prod
FROM ruby:3.3-slim

RUN apt-get update -qq && apt-get install -y \
  build-essential \
  libpq-dev \
  curl \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY Gemfile Gemfile.lock ./
RUN bundle install --without development test

COPY . .

ENV RAILS_ENV=production

EXPOSE 8080
CMD ["bundle", "exec", "rails", "server", "-b", "0.0.0.0", "-p", "8080"]
```

#### GitHub Actions でデプロイ

```yaml
# .github/workflows/deploy-backend.yml
name: Deploy Backend to Cloud Run

on:
  push:
    branches: [main]
    paths:
      - 'api-server/**'

env:
  PROJECT_ID: ${{ secrets.GCP_PROJECT_ID }}
  REGION: asia-northeast1
  SERVICE_NAME: momentio-api

jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write

    steps:
      - uses: actions/checkout@v4

      - name: Google Cloud 認証
        uses: google-github-actions/auth@v2
        with:
          workload_identity_provider: ${{ secrets.WIF_PROVIDER }}
          service_account: ${{ secrets.WIF_SERVICE_ACCOUNT }}

      - name: Docker イメージをビルド & プッシュ
        run: |
          gcloud auth configure-docker $REGION-docker.pkg.dev
          docker build -f api-server/Dockerfile.prod \
            -t $REGION-docker.pkg.dev/$PROJECT_ID/momentio/api:$GITHUB_SHA \
            ./api-server
          docker push $REGION-docker.pkg.dev/$PROJECT_ID/momentio/api:$GITHUB_SHA

      - name: DB マイグレーション実行
        run: |
          gcloud run jobs execute momentio-migrate \
            --region $REGION \
            --wait

      - name: Cloud Run にデプロイ
        run: |
          gcloud run deploy $SERVICE_NAME \
            --image $REGION-docker.pkg.dev/$PROJECT_ID/momentio/api:$GITHUB_SHA \
            --region $REGION \
            --platform managed \
            --allow-unauthenticated \
            --set-env-vars RAILS_ENV=production \
            --set-secrets DATABASE_URL=momentio-db-url:latest \
            --set-secrets JWT_SECRET_KEY=momentio-jwt-secret:latest \
            --set-secrets SECRET_KEY_BASE=momentio-secret-key-base:latest \
            --set-secrets SENTRY_DSN=momentio-sentry-dsn:latest \
            --set-secrets RESEND_API_KEY=momentio-resend-api-key:latest \
            --set-env-vars FRONTEND_URL=https://momentio.vercel.app \
            --min-instances 0 \
            --max-instances 10 \
            --memory 512Mi \
            --cpu 1
```

#### コスト最適化設定

```bash
--min-instances 0   # リクエストがない時間帯は課金ゼロ
--memory 512Mi      # Rails の最小メモリ
--cpu-throttling    # リクエスト処理後すぐに CPU を解放（デフォルト有効）
```

---

### 4-3. Vercel（フロントエンド）

#### vercel.json の設定

```json
// frontend/vercel.json
{
  "buildCommand": "npm run build",
  "outputDirectory": "build/client",
  "framework": null,
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

#### GitHub Actions でデプロイ

```yaml
# .github/workflows/deploy-frontend.yml
name: Deploy Frontend to Vercel

on:
  push:
    branches: [main]
    paths:
      - 'frontend/**'

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Vercel にデプロイ
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          working-directory: ./frontend
          vercel-args: '--prod'
```

> **補足**: Vercel の Git 連携機能を使えば GitHub Actions なしでも自動デプロイ可能。
> Vercel ダッシュボードでリポジトリを連携するだけで `main` ブランチへの push が自動デプロイになる。

---

### 4-4. Resend（メール送信）

#### セットアップ

```ruby
# Gemfile
gem "resend"

# config/initializers/resend.rb
Resend.api_key = ENV.fetch("RESEND_API_KEY")

# config/environments/production.rb
config.action_mailer.delivery_method = :resend
config.action_mailer.default_url_options = { host: ENV["FRONTEND_URL"] }
```

#### メーラーの実装例

```ruby
# app/mailers/task_reminder_mailer.rb
class TaskReminderMailer < ApplicationMailer
  def daily_reminder(user)
    @user = user
    @tasks = user.tasks.where(status: %w[todo in_progress])

    mail(
      to: @user.email,
      from: "Momentio <noreply@momentio.app>",
      subject: "今日のタスクを確認しましょう"
    )
  end
end
```

**送信できるメールの種類（予定）**
| メール | タイミング |
|--------|-----------|
| ウェルカムメール | 新規登録時 |
| 毎日のリマインダー | ユーザー設定の時間 |
| ストリーク達成通知 | 7日・30日・100日達成時 |
| 再開の促しメール | 3日間ログインなし |

---

### 4-5. Sentry（エラー監視）

#### フロントエンド（React）

```bash
docker compose exec frontend npm install @sentry/react
```

```typescript
// frontend/app/entry.client.tsx
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: import.meta.env.MODE,
  tracesSampleRate: 0.1,
  integrations: [
    Sentry.browserTracingIntegration(),
    Sentry.replayIntegration({
      maskAllText: false,
      blockAllMedia: false,
    }),
  ],
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
});
```

#### バックエンド（Rails）

```ruby
# Gemfile
gem "sentry-ruby"
gem "sentry-rails"

# config/initializers/sentry.rb
Sentry.init do |config|
  config.dsn = ENV["SENTRY_DSN"]
  config.environment = Rails.env
  config.traces_sample_rate = 0.1
  config.breadcrumbs_logger = [:active_support_logger, :http_logger]

  config.before_send = lambda do |event, _hint|
    event.request&.data&.delete("password")
    event
  end
end
```

---

## 5. 環境変数一覧

### Cloud Run（GCP Secret Manager で管理）

| 変数名 | 説明 | 管理方法 |
|--------|------|---------|
| `DATABASE_URL` | Neon 接続文字列（pooler） | Secret Manager |
| `JWT_SECRET_KEY` | JWT 署名鍵 | Secret Manager |
| `SECRET_KEY_BASE` | Rails 秘密鍵 | Secret Manager |
| `SENTRY_DSN` | Sentry DSN（バックエンド用） | Secret Manager |
| `RESEND_API_KEY` | Resend API キー | Secret Manager |
| `FRONTEND_URL` | Vercel の URL（CORS許可） | 環境変数 |
| `RAILS_ENV` | `production` | 環境変数 |

### Vercel（Environment Variables で管理）

| 変数名 | 説明 |
|--------|------|
| `VITE_API_URL` | Cloud Run のサービス URL |
| `VITE_SENTRY_DSN` | Sentry DSN（フロントエンド用） |

---

## 6. デプロイフロー

```
開発者
  │
  │ git push origin feature/xxx → PR 作成
  ▼
CI 自動実行（lint / typecheck / rspec）
  │
  ▼
PR マージ（main ブランチ）
  │
  ├─ frontend/ 変更あり
  │    └─→ Vercel 自動デプロイ（2〜3分）
  │
  └─ api-server/ 変更あり
       └─→ GitHub Actions
              ├── Docker ビルド & Artifact Registry プッシュ（3〜5分）
              ├── Neon DB マイグレーション実行
              └── Cloud Run サービス更新（1〜2分）
```

---

## 7. ヘルスチェック

```ruby
# api-server/config/routes.rb
get "/health", to: proc { [200, { "Content-Type" => "application/json" }, ['{"status":"ok"}']] }
```

Cloud Run のヘルスチェックパス: `GET /health`

---

## 8. CORS 設定

```ruby
# api-server/config/initializers/cors.rb
Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins ENV.fetch("FRONTEND_URL", "http://localhost:5173")
    resource "*",
      headers: :any,
      methods: [:get, :post, :put, :patch, :delete, :options, :head],
      credentials: true
  end
end
```

---

## 9. 今後の拡張ポイント

| 機能 | サービス | 無料枠 | 優先度 |
|------|---------|--------|--------|
| ファイルストレージ（アバター・画像） | Cloudflare R2 | 10GB/月 | 🟡 中 |
| プッシュ通知 | Firebase Cloud Messaging | 無制限 | 🟡 中 |
| アナリティクス | Vercel Analytics | 無料枠あり | 🟡 中 |
| 全文検索 | Neon + pg_trgm（PostgreSQL拡張） | 無料 | 🟢 低 |
| レート制限 | Upstash Redis | 10,000リクエスト/日 | 🟢 低 |
| カスタムドメイン | Vercel + 独自ドメイン | Vercel は無料 | 🟡 中 |
