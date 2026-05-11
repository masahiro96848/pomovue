type Props = {
  variant?: "badge" | "icon";
};

export const PriorityBadge = ({ variant = "badge" }: Props): React.ReactNode => {
  if (variant === "icon") {
    return (
      <span className="rounded-full border border-red-400 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-600">
        重要
      </span>
    );
  }

  return (
    <span className="rounded-full border border-red-400 bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
      重要
    </span>
  );
};
