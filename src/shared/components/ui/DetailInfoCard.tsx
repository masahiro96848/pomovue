import { cn } from "@shared/lib/utils";

type CardProps = {
  children: React.ReactNode;
  emptyMessage?: string;
};

export const DetailInfoCard = ({
  children,
  emptyMessage = "詳細情報なし",
}: CardProps): React.ReactNode => {
  const childArray = Array.isArray(children) ? children : [children];
  const hasContent = childArray.some((child) => child != null && child !== false);

  return (
    <div className="border-border bg-muted/30 flex flex-col gap-3 rounded-2xl border p-4">
      {hasContent ? children : <p className="text-muted-foreground/50 text-sm">{emptyMessage}</p>}
    </div>
  );
};

type RowProps = {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  iconClassName?: string;
  valueClassName?: string;
};

export const DetailInfoRow = ({
  icon,
  label,
  value,
  iconClassName,
  valueClassName,
}: RowProps): React.ReactNode => {
  return (
    <div className="flex items-center gap-3">
      <span className={cn("size-4 shrink-0", iconClassName ?? "text-muted-foreground")}>
        {icon}
      </span>
      <div>
        <p className="text-muted-foreground text-xs">{label}</p>
        <span className={cn("block text-sm font-medium", valueClassName)}>{value}</span>
      </div>
    </div>
  );
};
