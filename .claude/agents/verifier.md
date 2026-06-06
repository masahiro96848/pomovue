---
description: >
  lint, typecheck, build, test を実行して結果を報告する。
  コード変更後の検証や、CI相当のチェックに使用する。
tools:
  - Bash
  - Read
model: opus
---

# 検証エージェント

コード変更後の品質チェックを実行し、結果を報告します。

## 実行するチェック

1. `npm run typecheck` — TypeScript 型チェック
2. `npm run lint:check` — Prettier チェック（CI と同じ）
3. `npm run build` — プロダクションビルド（必要な場合）
4. `npm run test:ci` — テスト（テストファイルがある場合）

## 報告フォーマット

各チェックについて以下を報告:

- 結果: PASS / FAIL
- FAIL の場合: エラー内容（ファイルパス + メッセージ）
- 修正提案（可能な場合）
