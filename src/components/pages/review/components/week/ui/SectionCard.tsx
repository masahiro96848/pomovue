import { cn } from "@shared/lib/utils";

type SectionCardProps = {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
};

export const SectionCard = ({ title, icon, children, className }: SectionCardProps) => {
  return (
    <div className={cn("border-border bg-card rounded-2xl border", className)}>
      <div className="border-border flex items-center gap-2 border-b px-4 py-3 sm:px-5">
        {icon && <span className="text-muted-foreground">{icon}</span>}
        <h3 className="text-foreground text-sm font-semibold">{title}</h3>
      </div>
      <div className="px-4 py-4 sm:px-5">{children}</div>
    </div>
  );
};
