"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { showErrorToast } from "@lib/api-client";

import { useUpsertWeeklyReview } from "../../hooks/mutation/useUpsertWeeklyReview";
import { useGetWeeklyReviewByWeek } from "../../hooks/query/useGetWeeklyReviewByWeek";
import { WeeklyReviewPresenter } from "./WeeklyReviewPresenter";

import type { ReflectionNote } from "../../types/review";

export const WeeklyReviewContainer = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const weekStart = searchParams.get("start");

  const { data, isLoading, silentRefetch } = useGetWeeklyReviewByWeek(weekStart);
  const { execute: upsertReview } = useUpsertWeeklyReview();

  const [isEditingNote, setIsEditingNote] = useState<boolean>(false);
  const [isSavingNote, setIsSavingNote] = useState<boolean>(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  // 週を移動したら編集モードをリセット
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setIsEditingNote(false);
    setHasUnsavedChanges(false);
  }, [weekStart]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // beforeunload 警告
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handler = (e: BeforeUnloadEvent): void => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [hasUnsavedChanges]);

  const navigateToWeek = useCallback(
    (start: string): void => {
      router.push(`/review?period=week&start=${start}`);
    },
    [router],
  );

  const handlePrev = useCallback((): void => {
    if (data.navigation.prevWeekStart) {
      navigateToWeek(data.navigation.prevWeekStart);
    }
  }, [data.navigation.prevWeekStart, navigateToWeek]);

  const handleNext = useCallback((): void => {
    if (data.navigation.nextWeekStart) {
      navigateToWeek(data.navigation.nextWeekStart);
    }
  }, [data.navigation.nextWeekStart, navigateToWeek]);

  const handleSaveNote = useCallback(
    async (note: ReflectionNote): Promise<void> => {
      if (!data.review) return;
      setIsSavingNote(true);
      try {
        await upsertReview({
          weekStartDate: data.review.weekStartDate,
          ...note,
        });
        toast.success("振り返りを保存しました");
        setIsEditingNote(false);
        setHasUnsavedChanges(false);
        silentRefetch();
      } catch (e: unknown) {
        showErrorToast(e, "振り返りの保存に失敗しました");
      } finally {
        setIsSavingNote(false);
      }
    },
    [data.review, upsertReview, silentRefetch],
  );

  const handleEditNote = useCallback((): void => {
    setIsEditingNote(true);
  }, []);

  const handleDirtyChange = useCallback((isDirty: boolean): void => {
    setHasUnsavedChanges(isDirty);
  }, []);

  return (
    <WeeklyReviewPresenter
      review={data.review}
      stats={data.stats}
      navigation={data.navigation}
      isLoading={isLoading}
      isEditingNote={isEditingNote}
      isSavingNote={isSavingNote}
      onPrev={handlePrev}
      onNext={handleNext}
      onSaveNote={handleSaveNote}
      onEditNote={handleEditNote}
      onDirtyChange={handleDirtyChange}
    />
  );
};
