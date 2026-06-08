import { FcGoogle } from "react-icons/fc";

import { Button } from "@shared/components/ui/Button";

type Props = {
  onClick: () => void;
  isLoading: boolean;
  label?: string;
};

export const GoogleAuthButton = ({ onClick, isLoading, label = "Google で続ける" }: Props) => {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="bg-border h-px flex-1" />
        <span className="text-muted-foreground text-xs">または</span>
        <div className="bg-border h-px flex-1" />
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={onClick}
        isLoading={isLoading}
        className="h-12 w-full gap-3 text-base font-semibold"
      >
        <FcGoogle className="size-5" />
        {label}
      </Button>
    </div>
  );
};
