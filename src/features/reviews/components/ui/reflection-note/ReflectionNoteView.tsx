import { PiCheckCircleDuotone, PiLightbulbDuotone, PiTargetDuotone } from "react-icons/pi";

import type { ReflectionNote } from "../../../types/review";

type Props = {
  note: ReflectionNote;
};

const ITEMS = [
  {
    key: "achievement" as const,
    label: "今週できたこと",
    icon: PiCheckCircleDuotone,
    iconColor: "text-emerald-500",
    bgColor: "bg-emerald-50 dark:bg-emerald-500/10",
  },
  {
    key: "improvement" as const,
    label: "気づいたこと・改善したいこと",
    icon: PiLightbulbDuotone,
    iconColor: "text-amber-500",
    bgColor: "bg-amber-50 dark:bg-amber-500/10",
  },
  {
    key: "nextAction" as const,
    label: "来週チャレンジすること",
    icon: PiTargetDuotone,
    iconColor: "text-blue-500",
    bgColor: "bg-blue-50 dark:bg-blue-500/10",
  },
] as const;

export const ReflectionNoteView = ({ note }: Props): React.ReactNode => {
  return (
    <div className="flex flex-col gap-5">
      {ITEMS.map(({ key, label, icon: Icon, iconColor, bgColor }) => {
        const value = note[key];
        return (
          <div key={key} className="border-border overflow-hidden rounded-xl border">
            <div className={`flex items-center gap-2 px-4 py-2.5 ${bgColor}`}>
              <Icon className={`size-4.5 ${iconColor}`} />
              <p className="text-foreground text-sm font-semibold">{label}</p>
            </div>
            <div className="px-4 py-3">
              {value ? (
                <p className="text-foreground/80 text-sm leading-relaxed whitespace-pre-wrap">
                  {value}
                </p>
              ) : (
                <p className="text-muted-foreground/50 text-sm italic">未記入</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
