import { Link } from "react-router";

type Size = "sm" | "md" | "lg";

const ICON_SIZE: Record<Size, number> = {
  sm: 28,
  md: 36,
  lg: 48,
};

const WORDMARK_SIZE: Record<Size, string> = {
  sm: "text-[1.65rem]",
  md: "text-[2.05rem]",
  lg: "text-[2.5rem]",
};

type BrandIconProps = {
  size?: Size;
};

export const BrandIcon = ({ size = "md" }: BrandIconProps) => (
  <img
    src="/logo-icon.svg"
    alt="Growvie"
    width={ICON_SIZE[size]}
    height={ICON_SIZE[size]}
    className="shrink-0"
  />
);

type BrandWordmarkProps = {
  size?: Size;
  className?: string;
};

export const BrandWordmark = ({ size = "md", className = "" }: BrandWordmarkProps) => (
  <span
    className={`font-brand leading-none ${WORDMARK_SIZE[size]} ${className}`}
    style={{ fontWeight: 700 }}
  >
    Grow<span className="italic">vie</span>
  </span>
);

type BrandLogoProps = {
  size?: Size;
  accent?: "primary" | "light";
  asLink?: boolean;
  href?: string;
  className?: string;
};

export const BrandLogo = ({
  size = "md",
  accent = "primary",
  asLink = false,
  href = "/",
  className = "",
}: BrandLogoProps) => {
  const colorClass = accent === "primary" ? "text-foreground" : "text-white";

  const content = (
    <span className={`inline-flex items-center gap-2 ${colorClass} ${className}`}>
      <BrandIcon size={size} />
      <BrandWordmark size={size} />
    </span>
  );

  if (asLink) {
    return (
      <Link to={href} className="inline-flex items-center" aria-label="Growvie ホーム">
        {content}
      </Link>
    );
  }

  return content;
};
