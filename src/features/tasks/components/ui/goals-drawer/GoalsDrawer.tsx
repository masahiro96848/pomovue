"use client";

import { Drawer } from "@shared/components/ui/Drawer";

import { useGetGoalTree } from "../../../hooks/query/useGetGoalTree";
import { GoalAccordionItem } from "./GoalAccordionItem";

type Props = {
  open: boolean;
  onClose: () => void;
  onAddToWeek: (taskId: string, dateStr: string) => void;
};

export const GoalsDrawer = ({ open, onClose, onAddToWeek }: Props) => {
  const { data: goals, isLoading, silentRefetch } = useGetGoalTree(open);

  const handleAddToWeek = (taskId: string, dateStr: string): void => {
    onAddToWeek(taskId, dateStr);
    silentRefetch();
  };

  return (
    <Drawer open={open} onClose={onClose} title="進行中のGoals">
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="bg-muted h-16 animate-pulse rounded-xl" />
          ))}
        </div>
      ) : goals.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-muted-foreground text-sm">進行中のゴールがありません</p>
        </div>
      ) : (
        <div>
          {goals.map((goal) => (
            <GoalAccordionItem key={goal.id} goal={goal} onAddToWeek={handleAddToWeek} />
          ))}
        </div>
      )}
    </Drawer>
  );
};
