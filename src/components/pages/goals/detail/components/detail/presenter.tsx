import {
  PiArrowLeftBold,
  PiListChecksDuotone,
  PiPlusBold,
  PiWarningCircleDuotone,
} from "react-icons/pi";
import { Link } from "react-router";

import { EmptyState } from "@shared/components/shared/EmptyState";
import { PageLoading } from "@shared/components/shared/PageLoading";
import { Button } from "@shared/components/ui/Button";

import { GoalDetailHeader } from "./ui/GoalDetailHeader";
import { GoalTaskList } from "./ui/GoalTaskList";

import type { components } from "@external/api-client/generated/types";
import type { ReactNode } from "react";

type Goal = components["schemas"]["Goal"];
type Task = components["schemas"]["Task"];

type Props = {
  goal: Goal | undefined;
  isPending: boolean;
  isError: boolean;
  tasks: Task[];
  isTasksPending: boolean;
  isTasksError: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onAddTask: () => void;
  onSelectTask: (task: Task) => void;
};

export const GoalDetailPresenter = ({
  goal,
  isPending,
  isError,
  tasks,
  isTasksPending,
  isTasksError,
  onEdit,
  onDelete,
  onAddTask,
  onSelectTask,
}: Props) => {
  const isTasksReady = !isTasksPending && !isTasksError;
  const doneCount = tasks.filter((task) => task.status === "done").length;
  const totalCount = tasks.length;

  const renderTasks = (): ReactNode => {
    if (isTasksPending) {
      return <p className="text-muted-foreground py-6 text-center text-sm">読み込み中...</p>;
    }
    if (isTasksError) {
      return (
        <p className="text-muted-foreground py-6 text-center text-sm">
          タスクを読み込めませんでした。
        </p>
      );
    }
    if (tasks.length === 0) {
      return (
        <div className="text-muted-foreground/60 bg-muted/20 flex flex-col items-center gap-3 rounded-xl px-4 py-10 text-center text-sm">
          <p>このゴールに紐づくタスクはまだありません。</p>
          <Button variant="outline" size="sm" onClick={onAddTask}>
            <PiPlusBold className="size-3.5" />
            タスクを追加
          </Button>
        </div>
      );
    }

    return <GoalTaskList tasks={tasks} onSelectTask={onSelectTask} />;
  };

  const renderBody = (): ReactNode => {
    if (isPending) return <PageLoading />;

    if (isError || !goal) {
      return (
        <div className="flex flex-col items-center gap-4">
          <EmptyState
            icon={<PiWarningCircleDuotone className="text-muted-foreground size-6" />}
            title="ゴールを表示できませんでした"
            description="削除されたか、存在しないゴールの可能性があります。"
          />
          <Link to="/goals" className="text-primary text-sm font-medium hover:underline">
            ゴール一覧へ戻る
          </Link>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-6">
        <GoalDetailHeader
          goal={goal}
          doneCount={doneCount}
          totalCount={totalCount}
          isTasksReady={isTasksReady}
          onEdit={onEdit}
          onDelete={onDelete}
        />
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-foreground flex items-center gap-2 text-lg font-semibold">
              <PiListChecksDuotone className="text-primary size-5" />
              タスク
              {isTasksReady && totalCount > 0 && (
                <span className="text-muted-foreground text-sm font-medium">({totalCount})</span>
              )}
            </h2>
            {isTasksReady && totalCount > 0 && (
              <Button variant="outline" size="sm" onClick={onAddTask}>
                <PiPlusBold className="size-3.5" />
                タスクを追加
              </Button>
            )}
          </div>
          {renderTasks()}
        </section>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <Link
        to="/goals"
        className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
      >
        <PiArrowLeftBold className="size-4" />
        ゴール一覧
      </Link>
      {renderBody()}
    </div>
  );
};
