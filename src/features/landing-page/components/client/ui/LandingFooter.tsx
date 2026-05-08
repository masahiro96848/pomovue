"use client";

import Link from "next/link";

import { BrandWordmark } from "@shared/components/shared/BrandLogo";

export const LandingFooter = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="lp-footer">
      <div className="lp-container">
        <BrandWordmark size="sm" className="mb-2 text-white/60" />
        <nav className="lp-footer__links">
          <Link href="/terms" className="lp-footer__link">
            利用規約
          </Link>
          <span className="lp-footer__divider" aria-hidden="true">
            |
          </span>
          <Link href="/privacy" className="lp-footer__link">
            プライバシーポリシー
          </Link>
        </nav>
        <p className="lp-footer__copy">&copy; {year} Pomovue. All rights reserved.</p>
      </div>
    </footer>
  );
};
