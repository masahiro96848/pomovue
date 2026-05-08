import { cn } from "@shared/lib/utils";

type Props = {
  progress: number;
  size: number;
  strokeWidth: number;
  isBreak: boolean;
  isPaused: boolean;
};

export const CircularProgress = ({ progress, size, strokeWidth, isBreak, isPaused }: Props) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);

  return (
    <svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${size} ${size}`}
      className={cn("-rotate-90", isPaused && "animate-pulse")}
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        className="text-primary/15"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        className={cn("transition-all duration-1000", isBreak ? "text-primary/60" : "text-primary")}
      />
    </svg>
  );
};
