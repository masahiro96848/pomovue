type Props = {
  variant?: "badge" | "icon";
};

export const PriorityBadge = ({ variant = "badge" }: Props): React.ReactNode => {
  if (variant === "icon") {
    return (
      <span className="rounded-full border border-amber-400 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-600">
        重要
      </span>
    );
  }

  return (
    <span className="rounded-full border border-amber-400 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-600">
      重要
    </span>
  );
};
