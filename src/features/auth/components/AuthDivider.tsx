export const AuthDivider = () => {
  return (
    <div className="flex items-center gap-4">
      <div className="bg-border h-px flex-1" />
      <span className="text-muted-foreground text-sm">または</span>
      <div className="bg-border h-px flex-1" />
    </div>
  );
};
