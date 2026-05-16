type Props = {
  variant?: "badge" | "icon";
};

export const PriorityBadge = ({ variant = "badge" }: Props): React.ReactNode => {
  if (variant === "icon") {
    return (
      <span className="border-primary/40 bg-primary/10 text-primary shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold">
        重要
      </span>
    );
  }

  return (
    <span className="border-primary/40 bg-primary/10 text-primary shrink-0 rounded-full border px-3 py-1 text-xs font-semibold">
      重要
    </span>
  );
};
