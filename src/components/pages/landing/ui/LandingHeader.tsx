import { Link } from "react-router";

import { BrandLogo } from "@shared/components/shared/BrandLogo";

export const LandingHeader = () => (
  <header className="lp-header">
    <div className="lp-container lp-header__inner">
      <BrandLogo size="sm" asLink />
      <div className="lp-header__actions">
        <Link to="/signup" className="lp-header__cta">
          無料で始める
        </Link>
      </div>
    </div>
  </header>
);
