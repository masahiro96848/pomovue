type Props = {
  value: string | null | undefined;
  label?: string;
};

export const DescriptionField = ({ value, label = "説明" }: Props): React.ReactNode => {
  return (
    <div>
      <p className="text-muted-foreground mb-2 text-xs font-semibold">{label}</p>
      {value ? (
        <p className="border-border bg-muted/20 rounded-xl border px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap">
          {value}
        </p>
      ) : (
        <p className="border-border text-muted-foreground/50 rounded-xl border border-dashed px-4 py-3 text-sm">
          説明なし
        </p>
      )}
    </div>
  );
};
