import React from 'react';
import {
  Bricolage_Grotesque,
  Hanken_Grotesk,
  JetBrains_Mono,
  Playfair_Display,
} from 'next/font/google';
import { MarketingLenisProvider } from '@/components/landing/marketing-lenis-provider';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '800'],
  variable: '--font-bricolage',
  display: 'swap',
});

const hanken = Hanken_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '800'],
  variable: '--font-hanken',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500'],
  variable: '--font-jetbrains',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['600'],
  variable: '--font-playfair',
  display: 'swap',
});

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={`${bricolage.variable} ${hanken.variable} ${jetbrains.variable} ${playfair.variable}`}
      style={{ colorScheme: 'light' }}
    >
      <MarketingLenisProvider>{children}</MarketingLenisProvider>
    </div>
  );
}
