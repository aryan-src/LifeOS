import React from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { DashboardCommandCenter } from '@/components/dashboard/dashboard-command-center';

export const metadata: Metadata = {
  title: 'Command Center',
  description: 'Unified overview of your active tasks, projects, pocket money, and notes.',
};

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const isDevBypass =
    process.env.NODE_ENV === 'development' &&
    process.env.DEV_BYPASS_AUTH === 'true';

  if (!isDevBypass) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      redirect('/');
    }
  }

  return <DashboardCommandCenter />;
}
