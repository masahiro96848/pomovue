# =============================================================
# Momentio Frontend Makefile
# 使い方: make <コマンド名>
# 一覧表示: make help
# =============================================================

.PHONY: dev build start lint lint-check typecheck format format-check \
        test test-watch coverage setup help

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
	@echo "【セットアップ】"
	@grep -E '^(setup):' Makefile | sed 's/:.*## /\t/' | sed 's/://'
	@echo ""
