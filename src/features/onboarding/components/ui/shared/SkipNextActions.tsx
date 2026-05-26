import { Button } from "@shared/components/ui/Button";

type Props = {
  onSkip: () => void;
  onNext: () => void;
  isNextDisabled: boolean;
};

/** Step 2 / 3 / 4 共通のフッターアクション（スキップ + 次へ）*/
export const SkipNextActions = ({ onSkip, onNext, isNextDisabled }: Props) => (
  <>
    <Button variant="ghost" onClick={onSkip}>
      スキップ
    </Button>
    <Button onClick={onNext} disabled={isNextDisabled}>
      次へ
    </Button>
  </>
);
