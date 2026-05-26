type Props = {
  currentStep: number;
  totalSteps: number;
};

export const ProgressBar = ({ currentStep, totalSteps }: Props) => {
  const progressRate = Math.min(100, Math.max(0, (currentStep / totalSteps) * 100));
  return (
    <div className="h-1 w-full bg-stone-200">
      <div
        className="bg-primary h-full transition-all duration-300"
        style={{ width: `${progressRate}%` }}
      />
    </div>
  );
};
