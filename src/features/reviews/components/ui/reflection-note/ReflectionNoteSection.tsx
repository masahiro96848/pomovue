import { PiNotePencilDuotone, PiPencilSimpleBold, PiSparkle } from "react-icons/pi";

import { Button } from "@shared/components/ui/Button";

import { ReflectionNoteForm } from "./ReflectionNoteForm";
import { ReflectionNoteView } from "./ReflectionNoteView";

import type { ReflectionNote } from "../../../types/review";

type Props = {
  note: ReflectionNote | null;
  isEditing: boolean;
  isSaving: boolean;
  onSave: (note: ReflectionNote) => void;
  onEdit: () => void;
  onDirtyChange: (isDirty: boolean) => void;
};

/** ふりかえりノートに何か書かれているか */
const hasContent = (note: ReflectionNote | null): boolean => {
  if (!note) return false;
  return Boolean(note.achievement || note.improvement || note.nextAction);
};

export const ReflectionNoteSection = ({
  note,
  isEditing,
  isSaving,
  onSave,
  onEdit,
  onDirtyChange,
}: Props): React.ReactNode => {
  const hasNote = hasContent(note);
  const showViewMode = hasNote && !isEditing;
  const showEmptyState = !hasNote && !isEditing;
  const showForm = isEditing || (!hasNote && isEditing);

  return (
    <div className="border-border bg-card overflow-hidden rounded-2xl border">
      {/* ヘッダー */}
      <div className="border-border flex items-center justify-between border-b px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <PiNotePencilDuotone className="text-primary size-4.5" />
          <h3 className="text-foreground text-sm font-semibold">ふりかえりノート</h3>
        </div>
        {showViewMode && (
          <button
            type="button"
            onClick={onEdit}
            className="text-muted-foreground hover:text-foreground hover:bg-muted flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
          >
            <PiPencilSimpleBold className="size-3.5" />
            編集する
          </button>
        )}
        {showEmptyState && (
          <Button size="sm" variant="outline" onClick={onEdit}>
            <PiPencilSimpleBold className="size-3.5" />
            振り返る
          </Button>
        )}
      </div>

      <div className="px-5 py-5">
        {showViewMode && <ReflectionNoteView note={note!} />}

        {showEmptyState && (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-500/10">
              <PiSparkle className="size-5 text-amber-500" />
            </div>
            <div>
              <p className="text-foreground text-sm font-medium">
                今週の振り返りを書いてみましょう
              </p>
              <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                3つの質問に答えるだけ。完璧じゃなくて大丈夫です。
              </p>
            </div>
          </div>
        )}

        {showForm && (
          <ReflectionNoteForm
            initialNote={note}
            isSaving={isSaving}
            onSave={onSave}
            onDirtyChange={onDirtyChange}
          />
        )}
      </div>
    </div>
  );
};
