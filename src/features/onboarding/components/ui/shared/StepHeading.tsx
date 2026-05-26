type Props = {
  title: string;
  subtitle?: string | undefined;
  /** タイトル・サブタイトルを中央寄せにする（ヒーロー系ステップで使用）*/
  center?: boolean | undefined;
};

/** Step 1〜5 共通のタイトル + サブタイトル */
export const StepHeading = ({ title, subtitle, center }: Props) => (
  <div className={center ? "text-center" : ""}>
    <h2 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
    {subtitle && (
      <p className="text-muted-foreground mt-3 text-base leading-relaxed whitespace-pre-line sm:text-lg">
        {subtitle}
      </p>
    )}
  </div>
);
