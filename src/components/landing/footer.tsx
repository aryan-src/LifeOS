'use client';

import React from 'react';
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="foot">
      <Link className="logo" href="#main" aria-label="Stash, back to top">
        Stash
      </Link>
      <a href="mailto:aryan.prajapati.dev@gmail.com">aryan.prajapati.dev@gmail.com</a>
      <span>© 2026 Stash</span>
    </footer>
  );
}
