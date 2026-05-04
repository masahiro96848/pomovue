"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { BrandLogo } from "@shared/components/shared/BrandLogo";

export function LandingHeader() {
  const [scrolled, setScrolled] = useState<boolean>(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header className={`lp-header ${scrolled ? "lp-header--scrolled" : ""}`}>
      <div className="lp-container lp-header__inner">
        <BrandLogo size="sm" asLink />
        <div className="lp-header__actions">
          <Link href="/login" className="lp-header__login">
            ログイン
          </Link>
          <Link href="/signup" className="lp-header__cta">
            無料で始める
          </Link>
        </div>
      </div>
    </header>
  );
}
