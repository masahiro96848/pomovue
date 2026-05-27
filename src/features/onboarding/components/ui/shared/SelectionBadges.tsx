import type { UsagePurposeKey } from "@external/dto/onboarding/onboarding.dto";

import { USAGE_PURPOSE_OPTIONS } from "../../../constants/usage-purpose";

type Props = {
  usagePurpose: UsagePurposeKey | null;
  /** Step 4 以降で、選んだ目標も合わせて表示するためのオプション */
  goal?: { name: string; emoji: string } | null;
};

/**
 * Step 3 以降で「ここまで何を選んだか」を上部に表示するバッジ。
 * 設定されているものだけ表示する（usagePurpose / goal どちらも null の場合は何も描画しない）。
 */
export const SelectionBadges = ({ usagePurpose, goal }: Props) => {
  const purposeOption = usagePurpose
    ? USAGE_PURPOSE_OPTIONS.find((o) => o.key === usagePurpose)
    : null;

  if (!purposeOption && !goal) return null;

  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      {purposeOption && (
        <span className="bg-primary/10 text-primary inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold">
          <span className="text-base">{purposeOption.emoji}</span>
          <span>{purposeOption.label}</span>
        </span>
      )}
      {goal && (
        <span className="bg-primary/10 text-primary inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold">
          <span className="text-base">{goal.emoji}</span>
          <span>{goal.name}</span>
        </span>
      )}
    </div>
  );
};
