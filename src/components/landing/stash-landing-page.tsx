import React from 'react';
import './stash-landing.css';
import { StashHeader } from './stash-header';
import { StashHero } from './stash-hero';
import { StashMarquee } from './stash-marquee';
import { StashStatement } from './stash-statement';
import { StashFeatures } from './stash-features';
import { StashGallery } from './stash-gallery';
import { StashDaySwitcher } from './stash-day-switcher';
import { FinalCta } from './final-cta';

export function StashLandingPage() {
  return (
    <div className="stash-landing">
      <StashHeader />
      <main>
        <StashHero />
        <StashMarquee />
        <StashStatement />
        <StashFeatures />
        <StashGallery />
        <StashDaySwitcher />
      </main>
      <FinalCta />
    </div>
  );
}
