import { LandingFooter } from "../ui/LandingFooter";
import { LandingHeader } from "../ui/LandingHeader";

import "../landing.css";

import type { ReactNode } from "react";

type LegalLayoutProps = {
  title: string;
  establishedDate: string;
  children: ReactNode;
};

export const LegalLayout = ({ title, establishedDate, children }: LegalLayoutProps): ReactNode => (
  <div className="lp-page">
    <LandingHeader />
    <main>
      <article className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
        <h1 className="text-foreground mb-8 text-2xl font-bold sm:text-[28px]">{title}</h1>
        {children}
        <p className="text-muted-foreground mt-10 text-sm leading-relaxed">
          制定日: {establishedDate}
        </p>
      </article>
    </main>
    <LandingFooter />
  </div>
);
