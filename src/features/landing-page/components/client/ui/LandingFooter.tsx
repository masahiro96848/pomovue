"use client";

import { BrandWordmark } from "@shared/components/shared/BrandLogo";

export function LandingFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="lp-footer">
      <div className="lp-container">
        <BrandWordmark size="sm" className="mb-2 text-white/60" />
        <p className="lp-footer__copy">&copy; {year} Pomovue. All rights reserved.</p>
      </div>
    </footer>
  );
}
