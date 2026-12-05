import React from 'react';
import { BRAND } from '@/lib/brand';
import { StashHeroDemo } from './stash-hero-demo';

export function StashHero() {
  return (
    <section className="sl-hero">
      <div className="sl-wrap">
        <h1>
          <span className="sl-line">
            <span>Type it.</span>
          </span>
          <span className="sl-line">
            <span>
              <mark>{BRAND}</mark> gets it.
            </span>
          </span>
        </h1>
        <StashHeroDemo />
      </div>
    </section>
  );
}
