export const PageLoading = () => {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20">
      <div className="border-primary/20 border-t-primary size-8 animate-spin rounded-full border-2" />
      <p className="text-muted-foreground text-sm font-medium">読み込み中...</p>
    </div>
  );
};
