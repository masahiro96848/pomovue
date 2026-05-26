import type { DurationKey } from "@external/dto/onboarding/onboarding.dto";

export type DurationOption = {
  key: DurationKey;
  label: string;
  months: number | null;
};

/** オンボーディング Step 3 の期間チップ一覧（表示順）*/
export const DURATION_OPTIONS: readonly DurationOption[] = [
  { key: "1m", label: "1ヶ月", months: 1 },
  { key: "3m", label: "3ヶ月", months: 3 },
  { key: "6m", label: "半年", months: 6 },
  { key: "1y", label: "1年", months: 12 },
  { key: "none", label: "決めない", months: null },
] as const;
