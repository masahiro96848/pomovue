type Props = {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit?: string;
  gradient: string;
  iconBg: string;
};

export const StatCard = ({ icon, label, value, unit, gradient, iconBg }: Props) => {
  return (
    <div className={`rounded-xl border bg-gradient-to-br px-4 py-4 ${gradient}`}>
      <div className="mb-2 flex items-center gap-2 sm:mb-3 sm:flex-col sm:items-start sm:gap-1">
        <div className={`flex size-8 items-center justify-center rounded-full sm:size-9 ${iconBg}`}>
          {icon}
        </div>
        <span className="text-muted-foreground text-xs font-medium">{label}</span>
      </div>
      <p className="text-foreground text-xl leading-none font-bold tabular-nums sm:text-2xl">
        {value}
        {unit && <span className="text-muted-foreground ml-1 text-xs font-normal">{unit}</span>}
      </p>
    </div>
  );
};
