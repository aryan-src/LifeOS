import React from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { BRAND } from '@/lib/brand';
import { StashLandingPage } from '@/components/landing/stash-landing-page';

export async function generateMetadata(): Promise<Metadata> {
  const title = `${BRAND}: type it, and it’s done`;
  const description =
    'Expenses, tasks, deadlines and habits. In English, Hindi or Hinglish. Type a sentence and Stash files it and tells you what’s next.';

  return {
    title,
    description,
    alternates: {
      canonical: '/',
    },
    openGraph: {
      title,
      description,
      url: '/',
      siteName: BRAND,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export const dynamic = 'force-dynamic';

/**
 * RootPage — Public Stash Landing Page
 * Routes authenticated users to /dashboard, or renders the isolated light-only landing page.
 */
export default async function RootPage() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      redirect('/dashboard');
    }

    return <StashLandingPage />;
  } catch (err: unknown) {
    if (
      typeof err === 'object' &&
      err !== null &&
      'digest' in err &&
      typeof (err as { digest?: string }).digest === 'string' &&
      ((err as { digest: string }).digest.startsWith('NEXT_REDIRECT') ||
        (err as { digest: string }).digest === 'DYNAMIC_SERVER_USAGE')
    ) {
      throw err;
    }
    console.error('RootPage initialization error:', err);
    return <StashLandingPage />;
  }
}
