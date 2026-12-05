import React from 'react';
import { TICKER_PHRASES } from '@/lib/landing/stash-helpers';

export function StashMarquee() {
  const repeated = [...TICKER_PHRASES, ...TICKER_PHRASES];
  return (
    <div className="sl-mq" aria-hidden="true">
      <div className="sl-mq-track">
        {repeated.map((phrase, idx) => (
          <span key={`${phrase}-${idx}`}>{phrase}</span>
        ))}
      </div>
    </div>
  );
}
