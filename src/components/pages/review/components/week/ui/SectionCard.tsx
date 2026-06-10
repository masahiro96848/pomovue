import { cn } from "@shared/lib/utils";

type SectionCardProps = {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  iconBg?: string;
  children: React.ReactNode;
  className?: string;
};

/** 色付きアイコンチップ + タイトル + 説明文のセクションカード（SupplyRail / ProgressSummary と同じ視覚言語） */
export const SectionCard = ({
  title,
  description,
  icon,
  iconBg,
  children,
  className,
}: SectionCardProps) => {
  return (
    <div className={cn("border-border bg-card rounded-2xl border", className)}>
      <div className="border-border flex items-center gap-2.5 border-b px-4 py-3 sm:px-5">
        {icon && (
          <span
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-lg",
              iconBg ?? "bg-primary",
            )}
          >
            {icon}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="text-foreground text-sm leading-tight font-bold">{title}</h3>
          {description && (
            <p className="text-muted-foreground truncate text-[10px] leading-tight">
              {description}
            </p>
          )}
        </div>
      </div>
      <div className="px-4 py-4 sm:px-5">{children}</div>
    </div>
  );
};
