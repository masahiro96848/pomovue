import type { UsagePurposeKey } from "@external/dto/onboarding/onboarding.dto";

export type GoalPreset = {
  name: string;
  emoji: string;
  color: string;
};

/**
 * オンボーディング Step 3 のゴールプリセット。
 * Step 2 で選んだ usagePurpose に応じて出し分ける。
 * 選択された name はそのまま Goal.name に保存される（後でユーザーが編集可能）。
 * プリセットに該当がない場合は Step 3 の「他のゴールを入力…」から自由入力できる。
 */
export const GOAL_PRESETS: Record<UsagePurposeKey, readonly GoalPreset[]> = {
  study: [
    { name: "資格取得", emoji: "🎓", color: "#3b82f6" },
    { name: "語学学習", emoji: "🌍", color: "#14b8a6" },
    { name: "プログラミング学習", emoji: "💻", color: "#8b5cf6" },
    { name: "読書習慣", emoji: "📖", color: "#f97316" },
    { name: "オンライン講座", emoji: "📺", color: "#ec4899" },
    { name: "ブログ・アウトプット", emoji: "📝", color: "#22c55e" },
  ],
  work: [
    { name: "プロジェクト推進", emoji: "📊", color: "#3b82f6" },
    { name: "資料作成", emoji: "📝", color: "#22c55e" },
    { name: "データ分析・調査", emoji: "📈", color: "#14b8a6" },
    { name: "プレゼン準備", emoji: "🎤", color: "#ec4899" },
    { name: "メール・連絡処理", emoji: "✉️", color: "#eab308" },
    { name: "業務改善・効率化", emoji: "⚡", color: "#f97316" },
    { name: "集中時間の確保", emoji: "🧘", color: "#8b5cf6" },
  ],
  side_project: [
    { name: "アプリ・サービス開発", emoji: "💻", color: "#8b5cf6" },
    { name: "副業案件", emoji: "💼", color: "#3b82f6" },
    { name: "起業準備・事業計画", emoji: "🌱", color: "#22c55e" },
    { name: "ポートフォリオ作成", emoji: "📁", color: "#14b8a6" },
    { name: "ブログ・コンテンツ制作", emoji: "✍️", color: "#ec4899" },
    { name: "SNS発信・マーケ", emoji: "📱", color: "#f97316" },
    { name: "動画・配信制作", emoji: "🎥", color: "#ef4444" },
  ],
  exam: [
    { name: "資格試験対策", emoji: "🎯", color: "#3b82f6" },
    { name: "大学受験", emoji: "🏫", color: "#22c55e" },
    { name: "大学院・専門試験", emoji: "📜", color: "#8b5cf6" },
    { name: "国家試験対策", emoji: "⚖️", color: "#14b8a6" },
    { name: "語学試験（TOEIC等）", emoji: "🌐", color: "#ec4899" },
    { name: "IT資格", emoji: "💻", color: "#f97316" },
    { name: "各種検定対策", emoji: "📚", color: "#eab308" },
  ],
  creative: [
    { name: "ブログ・記事執筆", emoji: "📝", color: "#22c55e" },
    { name: "小説・脚本執筆", emoji: "📖", color: "#8b5cf6" },
    { name: "絵・イラスト制作", emoji: "🎨", color: "#ec4899" },
    { name: "楽曲制作", emoji: "🎵", color: "#3b82f6" },
    { name: "動画制作", emoji: "🎥", color: "#ef4444" },
    { name: "写真・映像", emoji: "📷", color: "#14b8a6" },
    { name: "ポッドキャスト", emoji: "🎙️", color: "#f97316" },
  ],
  hobby: [
    { name: "読書", emoji: "📖", color: "#f97316" },
    { name: "楽器・音楽練習", emoji: "🎵", color: "#3b82f6" },
    { name: "ゲーム制作・攻略", emoji: "🎮", color: "#8b5cf6" },
    { name: "料理・お菓子作り", emoji: "🍳", color: "#eab308" },
    { name: "写真・カメラ", emoji: "📷", color: "#ec4899" },
    { name: "自己啓発", emoji: "🌱", color: "#22c55e" },
  ],
} as const;
