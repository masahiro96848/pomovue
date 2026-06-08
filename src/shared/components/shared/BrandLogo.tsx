import { Link } from "react-router";

type Size = "sm" | "md" | "lg" | "xl";

const ICON_SIZE: Record<Size, number> = {
  sm: 28,
  md: 36,
  lg: 48,
  xl: 64,
};

const WORDMARK_SIZE: Record<Size, string> = {
  sm: "text-[1.65rem]",
  md: "text-[2.05rem]",
  lg: "text-[2.5rem]",
  xl: "text-[3.5rem]",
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
    role="img"
    aria-label="Growvie"
    className={`brand-wm font-brand leading-none ${WORDMARK_SIZE[size]} ${className}`}
    style={{ fontWeight: 700 }}
  >
    <span aria-hidden>Gr</span>
    {/* o = 年輪リング（成長の輪。アイコンの concentric ring と呼応） */}
    <span className="brand-wm__o" aria-hidden>
      <svg viewBox="0 0 20 20">
        <circle cx="10" cy="10" r="7.2" fill="none" stroke="currentColor" strokeWidth="3" />
        <circle cx="10" cy="10" r="2.3" fill="currentColor" />
      </svg>
    </span>
    <span aria-hidden>w</span>
    <span className="brand-wm__vie" aria-hidden>
      v
    </span>
    {/* i = ドットなしステム + 葉（ドット位置に一枚葉を載せる） */}
    <span className="brand-wm__vie brand-wm__i" aria-hidden>
      <span className="brand-wm__leaf">
        <svg viewBox="0 0 16 16">
          <g transform="rotate(-18 8 8)">
            <path d="M8 15 C4 12 3 6 6 1 C11 3 12 10 8 15 Z" fill="#6ba83a" />
            <path
              d="M8 14 C7 9 6.4 5 6.4 2.4"
              fill="none"
              stroke="#4a7c3f"
              strokeWidth="0.9"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </span>
      ı
    </span>
    <span className="brand-wm__vie" aria-hidden>
      e
    </span>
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
