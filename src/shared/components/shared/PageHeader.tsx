import { cn } from "@shared/lib/utils";

type PageHeaderProps = {
  englishLabel: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
};

export const PageHeader = ({
  englishLabel,
  title,
  description,
  action,
  className,
}: PageHeaderProps) => {
  return (
    <div
      className={cn(
        "mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4",
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="text-muted-foreground mb-2 text-xs font-semibold tracking-[0.18em] uppercase">
          {englishLabel}
        </p>
        <h1 className="text-foreground text-2xl leading-tight font-bold tracking-tight sm:text-[28px]">
          {title}
        </h1>
        {description && (
          <p className="text-muted-foreground mt-1.5 max-w-prose text-sm leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2 self-end">{action}</div>}
    </div>
  );
};
