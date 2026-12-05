import React from 'react';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';

export function StashHeader() {
  return (
    <header>
      <div className="sl-wrap">
        <nav className="sl-nav" aria-label="Primary">
          <Link className="sl-logo" href="/">
            {BRAND}
          </Link>
          <Link className="sl-btn sl-btn-sm" href="/login">
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}
