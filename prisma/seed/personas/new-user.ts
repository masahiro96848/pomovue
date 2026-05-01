/**
 * 新規ユーザー — 登録したばかりのユーザー
 *
 * 検証ポイント:
 * - タスクページのウェルカムカード表示
 * - ゴール未作成時の空状態
 * - インサイトのゲート（ポモドーロ 0 件 → ロック表示）
 * - 振り返りが存在しない状態
 * - オンボーディング UX の確認
 */

import type { PersonaDef } from "../types";

export const NEW_USER: PersonaDef = {
  email: "test002@sample.com",
  password: "password",
  name: "新規ユーザー",
  label: "新規ユーザー",
};

/** 新規ユーザーはデータなし（Auth + users テーブルのみ） */
export async function seedNewUser(_userId: string): Promise<void> {
  console.warn(`   [${NEW_USER.label}] データなし（空状態テスト用）`);
}
