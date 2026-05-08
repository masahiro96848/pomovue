import { SegmentControl } from "@shared/components/ui/SegmentControl";

export type CompletionTab = "todo" | "in_progress" | "done";

type Props = {
  value: CompletionTab;
  onChange: (tab: CompletionTab) => void;
  todoCount: number;
  inProgressCount: number;
  doneCount: number;
};

export const TaskListCompletionTabs = ({
  value,
  onChange,
  todoCount,
  inProgressCount,
  doneCount,
}: Props) => {
  const options: { value: CompletionTab; label: string; count: number }[] = [
    { value: "todo", label: "未完了", count: todoCount },
    { value: "in_progress", label: "進行中", count: inProgressCount },
    { value: "done", label: "完了", count: doneCount },
  ];

  return <SegmentControl value={value} onChange={onChange} options={options} />;
};
