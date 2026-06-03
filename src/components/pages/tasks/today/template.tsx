import { memo } from "react";

import { TasksPresenter } from "./presenter";
import { TaskDetailDrawer } from "./ui/TaskDetailDrawer";
import { TaskFormModal } from "./ui/TaskFormModal";

import type { TaskGoal } from "../shared/types";
import type { UseTaskEditorReturn } from "./hooks/useTaskEditor";
import type { TasksPresenterProps } from "./presenter";

type Props = {
  calendar: TasksPresenterProps;
  editor: UseTaskEditorReturn;
  goals: TaskGoal[];
};

export const TasksTemplate = memo(({ calendar, editor, goals }: Props) => {
  return (
    <>
      <TasksPresenter {...calendar} />

      <TaskDetailDrawer
        task={editor.detailTask}
        open={editor.isDetailOpen}
        goals={goals}
        onClose={editor.closeDetail}
        onUpdateField={editor.updateField}
        onToggleStatus={editor.toggleStatus}
        onDelete={editor.deleteTask}
        onEdit={editor.openEdit}
      />

      <TaskFormModal
        open={editor.formState.open}
        mode={editor.formState.mode}
        task={editor.formState.task}
        goals={goals}
        defaultDate={editor.formState.defaultDate}
        defaultStartHourMinute={editor.formState.defaultStartHourMinute}
        onClose={editor.closeForm}
        onSubmit={editor.submitForm}
      />
    </>
  );
});

TasksTemplate.displayName = "TasksTemplate";
