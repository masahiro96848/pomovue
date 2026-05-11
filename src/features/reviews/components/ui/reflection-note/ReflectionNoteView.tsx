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
  },
  {
    key: "improvement" as const,
    label: "気づいたこと・改善したいこと",
    icon: PiLightbulbDuotone,
    iconColor: "text-amber-500",
  },
  {
    key: "nextAction" as const,
    label: "来週チャレンジすること",
    icon: PiTargetDuotone,
    iconColor: "text-blue-500",
  },
] as const;

export const ReflectionNoteView = ({ note }: Props): React.ReactNode => {
  return (
    <div className="flex flex-col gap-5">
      {ITEMS.map(({ key, label, icon: Icon, iconColor }) => {
        const value = note[key];
        return (
          <div key={key} className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <Icon className={`size-4.5 ${iconColor}`} />
              <p className="text-foreground text-sm font-semibold">{label}</p>
            </div>
            {value ? (
              <p className="text-foreground/80 pl-6.5 text-sm leading-relaxed whitespace-pre-wrap">
                {value}
              </p>
            ) : (
              <p className="text-muted-foreground/50 pl-6.5 text-sm italic">未記入</p>
            )}
          </div>
        );
      })}
    </div>
  );
};
