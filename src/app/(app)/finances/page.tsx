import React from 'react';
import type { Metadata } from 'next';
import { FinancesClientView } from '@/components/finances/finances-client-view';
import { getTransactions, getFinancialAnalytics, getCategories } from '@/lib/actions/finances';
import { getProjectOptions } from '@/lib/actions/projects-options';

export const metadata: Metadata = {
  title: 'Finances',
  description: 'Pocket money and expense tracker for students and builders.',
};

export const dynamic = 'force-dynamic';

export default async function FinancesPage() {
  const [transactions, analytics, categories, projects] = await Promise.all([
    getTransactions(),
    getFinancialAnalytics(),
    getCategories(),
    getProjectOptions(),
  ]);

  return (
    <FinancesClientView
      initialTransactions={transactions}
      analytics={analytics}
      categories={categories}
      projects={projects}
    />
  );
}
