/** オンボーディング Step 2 で選択する利用目的のキー（User.usagePurpose に保存）*/
export const USAGE_PURPOSE_KEYS = [
  "study",
  "work",
  "side_project",
  "exam",
  "creative",
  "hobby",
  "health",
  "other",
] as const;

export type UsagePurposeKey = (typeof USAGE_PURPOSE_KEYS)[number];

export type UsagePurposeOption = {
  key: UsagePurposeKey;
  label: string;
  emoji: string;
};

/** Step 2 の選択肢一覧（表示順）*/
export const USAGE_PURPOSE_OPTIONS: readonly UsagePurposeOption[] = [
  { key: "study", label: "学習・スキルアップ", emoji: "📚" },
  { key: "work", label: "仕事・業務", emoji: "💼" },
  { key: "side_project", label: "副業・個人開発", emoji: "🚀" },
  { key: "exam", label: "受験・資格対策", emoji: "🎓" },
  { key: "creative", label: "創作・発信", emoji: "✍️" },
  { key: "hobby", label: "趣味・習慣化", emoji: "🎨" },
  { key: "health", label: "健康・運動", emoji: "💪" },
  { key: "other", label: "その他", emoji: "✨" },
] as const;
