# =============================================================
# Growvie Makefile
# 使い方: make <コマンド名>
# 一覧表示: make help
# =============================================================

.PHONY: dev dev-web build preview deploy \
        lint lint-check typecheck \
        test test-watch \
        api-gen api-lint \
        db-generate db-migrate db-push db-check db-drop db-reset db-studio seed \
        setup help

# -------------------------------------------------------------
# 【開発】
# -------------------------------------------------------------

dev:          ## API 開発サーバー（wrangler dev）を起動する
	npm run dev

dev-web:      ## Web 開発サーバー（Vite）を起動する
	npm run dev:web

build:        ## プロダクションビルドを実行する
	npm run build

preview:      ## ビルド成果物をローカルでプレビューする
	npm run preview

deploy:       ## 本番（Cloudflare Workers）へデプロイする
	npm run deploy

# -------------------------------------------------------------
# 【静的解析・フォーマット】
# -------------------------------------------------------------

lint:         ## Prettier 自動整形（server/external）
	npm run lint

lint-check:   ## Prettier チェックのみ（CI 用）
	npm run lint:check

typecheck:    ## TypeScript の型チェックを実行する
	npm run typecheck

# -------------------------------------------------------------
# 【テスト】
# -------------------------------------------------------------

test:         ## Vitest を1回実行する（CI 用）
	npm run test:ci

test-watch:   ## Vitest をウォッチモードで実行する
	npm run test

# -------------------------------------------------------------
# 【API（OpenAPI）】
# -------------------------------------------------------------

api-gen:      ## OpenAPI から型を生成する
	npm run api:gen

api-lint:     ## OpenAPI 仕様を lint する
	npm run api:lint

# -------------------------------------------------------------
# 【データベース（Drizzle + Turso）】
# -------------------------------------------------------------

db-generate:  ## migration SQL を生成する（NAME= で名前を指定）
	npm run db:generate $(if $(NAME),-- --name $(NAME),)

db-migrate:   ## ローカル DB にマイグレーションを適用する
	npm run db:migrate

db-push:      ## スキーマを DB に直接反映する（開発用・本番では使わない）
	npm run db:push

db-check:     ## migration の整合性をチェックする
	npm run db:check

db-drop:      ## migration を削除する
	npm run db:drop

db-reset:     ## ローカル DB をリセットする（⚠ データ全削除）
	npm run db:reset

db-studio:    ## Drizzle Studio で DB を閲覧する
	npm run db:studio

seed:         ## シードデータを投入する
	npm run seed

# -------------------------------------------------------------
# 【セットアップ】
# -------------------------------------------------------------

setup:        ## 初回セットアップ（依存関係インストール）
	npm install

# -------------------------------------------------------------
# 【ヘルプ】
# -------------------------------------------------------------

help:         ## 使用可能なコマンド一覧を表示する
	@echo ""
	@echo "使い方: make <コマンド名>"
	@echo ""
	@echo "【開発】"
	@grep -E '^(dev|dev-web|build|preview|deploy):' Makefile | sed 's/:.*## /\t/' | sed 's/://'
	@echo ""
	@echo "【静的解析・フォーマット】"
	@grep -E '^(lint|lint-check|typecheck):' Makefile | sed 's/:.*## /\t/' | sed 's/://'
	@echo ""
	@echo "【テスト】"
	@grep -E '^(test|test-watch):' Makefile | sed 's/:.*## /\t/' | sed 's/://'
	@echo ""
	@echo "【API】"
	@grep -E '^(api-gen|api-lint):' Makefile | sed 's/:.*## /\t/' | sed 's/://'
	@echo ""
	@echo "【データベース（Drizzle + Turso）】"
	@grep -E '^(db-[a-zA-Z-]+|seed):' Makefile | sed 's/:.*## /\t/'
	@echo ""
	@echo "【セットアップ】"
	@grep -E '^(setup):' Makefile | sed 's/:.*## /\t/' | sed 's/://'
	@echo ""
