import Link from "next/link";

type Size = "sm" | "md" | "lg";

const WORDMARK_SIZE: Record<Size, string> = {
  sm: "text-[1.35rem]",
  md: "text-[1.65rem]",
  lg: "text-[2rem]",
};

type BrandWordmarkProps = {
  size?: Size;
  className?: string;
};

export const BrandWordmark = ({
  size = "md",
  className = "",
}: BrandWordmarkProps) => (
  <span
    className={`font-brand leading-none ${WORDMARK_SIZE[size]} ${className}`}
    style={{ fontWeight: 900 }}
  >
    Momentio
  </span>
);

type BrandLogoProps = {
  size?: Size;
  accent?: "primary" | "light";
  asLink?: boolean;
  className?: string;
};

export const BrandLogo = ({
  size = "md",
  accent = "primary",
  asLink = false,
  className = "",
}: BrandLogoProps) => {
  const colorClass = accent === "primary" ? "text-foreground" : "text-white";

  if (asLink) {
    return (
      <Link
        href="/"
        className={`inline-flex items-center ${colorClass} ${className}`}
        aria-label="Momentio ホーム"
      >
        <BrandWordmark size={size} />
      </Link>
    );
  }

  return (
    <span className={`inline-flex items-center ${colorClass} ${className}`}>
      <BrandWordmark size={size} />
    </span>
  );
};
