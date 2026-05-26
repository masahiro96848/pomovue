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
 */
export const GOAL_PRESETS: Record<UsagePurposeKey, readonly GoalPreset[]> = {
  study: [
    { name: "資格取得", emoji: "🎓", color: "#3b82f6" },
    { name: "語学学習", emoji: "🌍", color: "#14b8a6" },
    { name: "プログラミング学習", emoji: "💻", color: "#8b5cf6" },
    { name: "読書習慣", emoji: "📖", color: "#f97316" },
    { name: "オンライン講座", emoji: "📺", color: "#ec4899" },
    { name: "ブログ・アウトプット", emoji: "📝", color: "#22c55e" },
    { name: "その他の学習", emoji: "✨", color: "#78716c" },
  ],
  work: [
    { name: "プロジェクト推進", emoji: "📊", color: "#3b82f6" },
    { name: "資料作成", emoji: "📝", color: "#22c55e" },
    { name: "データ分析・調査", emoji: "📈", color: "#14b8a6" },
    { name: "プレゼン準備", emoji: "🎤", color: "#ec4899" },
    { name: "メール・連絡処理", emoji: "✉️", color: "#eab308" },
    { name: "業務改善・効率化", emoji: "⚡", color: "#f97316" },
    { name: "集中時間の確保", emoji: "🧘", color: "#8b5cf6" },
    { name: "その他の仕事", emoji: "✨", color: "#78716c" },
  ],
  side_project: [
    { name: "アプリ・サービス開発", emoji: "💻", color: "#8b5cf6" },
    { name: "副業案件", emoji: "💼", color: "#3b82f6" },
    { name: "起業準備・事業計画", emoji: "🌱", color: "#22c55e" },
    { name: "ポートフォリオ作成", emoji: "📁", color: "#14b8a6" },
    { name: "ブログ・コンテンツ制作", emoji: "✍️", color: "#ec4899" },
    { name: "SNS発信・マーケ", emoji: "📱", color: "#f97316" },
    { name: "動画・配信制作", emoji: "🎥", color: "#ef4444" },
    { name: "その他の副業", emoji: "✨", color: "#78716c" },
  ],
  exam: [
    { name: "資格試験対策", emoji: "🎯", color: "#3b82f6" },
    { name: "大学受験", emoji: "🏫", color: "#22c55e" },
    { name: "大学院・専門試験", emoji: "📜", color: "#8b5cf6" },
    { name: "国家試験対策", emoji: "⚖️", color: "#14b8a6" },
    { name: "語学試験（TOEIC等）", emoji: "🌐", color: "#ec4899" },
    { name: "IT資格", emoji: "💻", color: "#f97316" },
    { name: "各種検定対策", emoji: "📚", color: "#eab308" },
    { name: "その他の試験", emoji: "✨", color: "#78716c" },
  ],
  creative: [
    { name: "ブログ・記事執筆", emoji: "📝", color: "#22c55e" },
    { name: "小説・脚本執筆", emoji: "📖", color: "#8b5cf6" },
    { name: "絵・イラスト制作", emoji: "🎨", color: "#ec4899" },
    { name: "楽曲制作", emoji: "🎵", color: "#3b82f6" },
    { name: "動画制作", emoji: "🎥", color: "#ef4444" },
    { name: "写真・映像", emoji: "📷", color: "#14b8a6" },
    { name: "ポッドキャスト", emoji: "🎙️", color: "#f97316" },
    { name: "その他の創作", emoji: "✨", color: "#78716c" },
  ],
  hobby: [
    { name: "読書", emoji: "📖", color: "#f97316" },
    { name: "楽器・音楽練習", emoji: "🎵", color: "#3b82f6" },
    { name: "ゲーム制作・攻略", emoji: "🎮", color: "#8b5cf6" },
    { name: "料理・お菓子作り", emoji: "🍳", color: "#eab308" },
    { name: "瞑想・マインドフルネス", emoji: "🧘", color: "#14b8a6" },
    { name: "写真・カメラ", emoji: "📷", color: "#ec4899" },
    { name: "自己啓発", emoji: "🌱", color: "#22c55e" },
    { name: "その他の趣味", emoji: "✨", color: "#78716c" },
  ],
  health: [
    { name: "ランニング・有酸素", emoji: "🏃", color: "#22c55e" },
    { name: "筋トレ", emoji: "💪", color: "#ef4444" },
    { name: "ヨガ・ストレッチ", emoji: "🧘", color: "#8b5cf6" },
    { name: "食事管理", emoji: "🍽️", color: "#f97316" },
    { name: "睡眠改善", emoji: "😴", color: "#3b82f6" },
    { name: "マインドフルネス", emoji: "🧠", color: "#14b8a6" },
    { name: "健康知識の学習", emoji: "📖", color: "#ec4899" },
    { name: "その他の健康", emoji: "✨", color: "#78716c" },
  ],
  other: [
    { name: "個人的な目標", emoji: "🎯", color: "#3b82f6" },
    { name: "家族・育児", emoji: "👨‍👩‍👧", color: "#ec4899" },
    { name: "家計・資産管理", emoji: "💰", color: "#eab308" },
    { name: "生活改善", emoji: "🏠", color: "#22c55e" },
    { name: "ボランティア活動", emoji: "🌍", color: "#14b8a6" },
    { name: "やりたいことリスト", emoji: "📋", color: "#8b5cf6" },
    { name: "その他", emoji: "✨", color: "#78716c" },
  ],
} as const;
