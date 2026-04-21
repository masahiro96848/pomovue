# =============================================================
# Momentio Frontend Makefile
# 使い方: make <コマンド名>
# 一覧表示: make help
# =============================================================

.PHONY: dev build start lint lint-check typecheck format format-check \
        test test-watch coverage setup help \
        db-migrate db-migrate-create db-migrate-reset db-migrate-status \
        db-rollback db-push db-pull db-generate db-studio db-seed

# -------------------------------------------------------------
# 【開発】
# -------------------------------------------------------------

dev:          ## 開発サーバーを起動する
	npm run dev

build:        ## プロダクションビルドを実行する
	npm run build

start:        ## プロダクションサーバーを起動する
	npm run start

# -------------------------------------------------------------
# 【静的解析・フォーマット】
# -------------------------------------------------------------

lint:         ## ESLint 自動修正 + Prettier 整形
	npm run lint

lint-check:   ## ESLint + Prettier チェックのみ（CI 用）
	npm run lint:check

typecheck:    ## TypeScript の型チェックを実行する
	npm run typecheck

format:       ## Prettier でコードをフォーマットする
	npm run format

format-check: ## Prettier でフォーマットチェックのみ行う
	npm run format:check

# -------------------------------------------------------------
# 【テスト】
# -------------------------------------------------------------

test:         ## Vitest を実行する
	npm run test:ci

test-watch:   ## Vitest をウォッチモードで実行する
	npm run test:watch

coverage:     ## カバレッジレポートを生成する
	npm run coverage

# -------------------------------------------------------------
# 【データベース（Prisma）】
# -------------------------------------------------------------

db-migrate:        ## マイグレーションを実行する（NAME= でマイグレーション名を指定）
	npx prisma migrate dev $(if $(NAME),--name $(NAME),)

db-migrate-create: ## マイグレーション SQL だけ生成する（適用しない）（NAME= 必須）
	npx prisma migrate dev --create-only --name $(NAME)

db-migrate-status: ## マイグレーションの適用状況を確認する
	npx prisma migrate status

db-migrate-reset:  ## DB をリセットして全マイグレーションを再適用する（⚠ データ全削除）
	npx prisma migrate reset

db-rollback:       ## 直前のマイグレーションをロールバックする（マイグレーション SQL を編集後に再適用）
	npx prisma migrate diff --from-migrations prisma/migrations --to-schema-datamodel prisma/schema.prisma --script > prisma/rollback.sql
	@echo "prisma/rollback.sql を確認して手動で適用してください"
	@echo "または make db-migrate-reset で全リセットできます"

db-push:           ## schema.prisma を DB に直接反映する（マイグレーション不要の開発用）
	npx prisma db push

db-pull:           ## 既存 DB のスキーマを schema.prisma に取り込む
	npx prisma db pull

db-generate:       ## Prisma Client を再生成する
	npx prisma generate

db-studio:         ## Prisma Studio を起動する（GUI で DB を確認・編集）
	npx prisma studio

db-seed:           ## シードデータを投入する
	npx prisma db seed

db-deploy:         ## マイグレーションを本番環境に適用する（CI/CD 用）
	npx prisma migrate deploy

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
	@grep -E '^(dev|build|start):' Makefile | sed 's/:.*## /\t/' | sed 's/://'
	@echo ""
	@echo "【静的解析・フォーマット】"
	@grep -E '^(lint|lint-check|typecheck|format|format-check):' Makefile | sed 's/:.*## /\t/' | sed 's/://'
	@echo ""
	@echo "【テスト】"
	@grep -E '^(test|test-watch|coverage):' Makefile | sed 's/:.*## /\t/' | sed 's/://'
	@echo ""
	@echo "【データベース（Prisma）】"
	@grep -E '^db-' Makefile | sed 's/:.*## /\t/'
	@echo ""
	@echo "【セットアップ】"
	@grep -E '^(setup):' Makefile | sed 's/:.*## /\t/' | sed 's/://'
	@echo ""
