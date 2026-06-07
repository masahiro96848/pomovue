import { BrandLogo } from "@shared/components/shared/BrandLogo";

export const LandingHeader = () => (
  <header className="lp-header">
    <div className="lp-container lp-header__inner">
      <BrandLogo size="sm" asLink />
    </div>
  </header>
);
