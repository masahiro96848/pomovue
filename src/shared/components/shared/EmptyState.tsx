import { Button } from "@shared/components/ui/Button";

type EmptyStateProps = {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
};

export const EmptyState = ({ icon, title, description, action }: EmptyStateProps) => {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20">
      <div className="bg-muted flex size-12 items-center justify-center rounded-full">{icon}</div>
      <p className="text-foreground text-base font-medium">{title}</p>
      <p className="text-muted-foreground max-w-xs text-center text-sm">{description}</p>
      {action && (
        <Button onClick={action.onClick} className="mt-1">
          {action.label}
        </Button>
      )}
    </div>
  );
};
