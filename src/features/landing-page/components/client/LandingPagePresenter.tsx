"use client";

import { ComparisonSection } from "./ui/ComparisonSection";
import { ConceptSection } from "./ui/ConceptSection";
import { FaqSection } from "./ui/FaqSection";
import { FeatureSection } from "./ui/FeatureSection";
import { FinalCtaSection } from "./ui/FinalCtaSection";
import { HeroSection } from "./ui/HeroSection";
import { LandingFooter } from "./ui/LandingFooter";
import { LandingHeader } from "./ui/LandingHeader";
import { PainSection } from "./ui/PainSection";
import { PhilosophySection } from "./ui/PhilosophySection";
import { PomodoroSection } from "./ui/PomodoroSection";

export const LandingPagePresenter = () => {
  return (
    <div className="lp-page">
      <LandingHeader />
      <main>
        <HeroSection />
        <PainSection />
        <PomodoroSection />
        <ConceptSection />
        <FeatureSection />
        <PhilosophySection />
        <ComparisonSection />
        <FaqSection />
        <FinalCtaSection />
      </main>
      <LandingFooter />
    </div>
  );
};
