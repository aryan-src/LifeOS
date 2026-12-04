import { computeDaysLeftInMonth } from '@/lib/daily-loop/dashboard-derived';

export interface WeeklySpendDay {
  date?: string;
  dayLabel: string;
  spent: number;
  isToday?: boolean;
}

export interface ExpensesDerivedSummary {
  totalSpent: number;
  monthlyLimit: number;
  remainingBalance: number;
  percentUtilized: number;
  daysLeft: number;
  safeDailyPace: number;
  daysBelowPaceCount: number;
  totalTrackedDays: number;
  paceStatusText: string;
  barTone: 'secondary' | 'tertiary' | 'error';
}

export const SEMANTIC_CATEGORY_COLORS: readonly string[] = [
  'rgb(var(--color-secondary))',
  'rgb(var(--color-on-tertiary-container))',
  'rgb(var(--color-outline))',
  'rgb(var(--color-on-surface-variant))',
  'rgb(var(--color-secondary) / 0.65)',
  'rgb(var(--color-error))',
];

export function getSemanticCategoryColor(index: number): string {
  return SEMANTIC_CATEGORY_COLORS[index % SEMANTIC_CATEGORY_COLORS.length];
}

/**
 * Resolves a category swatch strictly onto the Stitch CSS-variable palette,
 * avoiding raw hardcoded hex tokens.
 */
export function resolveSemanticCategoryColor(
  rawColor: string | null | undefined,
  index: number
): string {
  if (rawColor && rawColor.startsWith('rgb(var(--color-')) {
    return rawColor;
  }
  return getSemanticCategoryColor(index);
}

export function computeExpensesSummary(params: {
  totalSpent: number;
  monthlyLimit: number;
  currentDate?: string;
  daysLeftOverride?: number;
  weeklyDays?: WeeklySpendDay[];
}): ExpensesDerivedSummary {
  const monthlyLimit = Math.max(0, params.monthlyLimit);
  const totalSpent = Math.max(0, params.totalSpent);
  const remainingBalance = Math.max(0, monthlyLimit - totalSpent);
  const percentUtilized =
    monthlyLimit > 0
      ? Math.min(100, Number(((totalSpent / monthlyLimit) * 100).toFixed(1)))
      : 0;

  const daysLeft =
    typeof params.daysLeftOverride === 'number' && params.daysLeftOverride > 0
      ? Math.round(params.daysLeftOverride)
      : computeDaysLeftInMonth(params.currentDate || new Date().toISOString().slice(0, 10));

  const safeDailyPace =
    monthlyLimit > 0 && daysLeft > 0 ? Math.max(0, Math.floor(remainingBalance / daysLeft)) : 0;

  const trailing = (params.weeklyDays || []).slice(-7);
  const totalTrackedDays = trailing.length || 7;
  const daysBelowPaceCount = trailing.filter((day) => day.spent <= safeDailyPace).length;

  let barTone: 'secondary' | 'tertiary' | 'error' = 'secondary';
  if (percentUtilized >= 90) {
    barTone = 'error';
  } else if (percentUtilized >= 75) {
    barTone = 'tertiary';
  }

  const paceStatusText =
    monthlyLimit > 0
      ? `${daysBelowPaceCount} of ${totalTrackedDays} days below pace`
      : 'No monthly limit set';

  return {
    totalSpent,
    monthlyLimit,
    remainingBalance: monthlyLimit > 0 ? remainingBalance : 0,
    percentUtilized,
    daysLeft,
    safeDailyPace,
    daysBelowPaceCount,
    totalTrackedDays,
    paceStatusText,
    barTone,
  };
}

export function formatMonthHeading(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(
      new Date()
    );
  }
  const [y, m] = parts;
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, 1)));
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/**
 * Formats YYYY-MM-DD deterministically as "Nov 24, 2026" without timezone drift.
 */
export function formatLedgerDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  const clean = dateStr.split('T')[0];
  const parts = clean.split('-');
  if (parts.length !== 3) return dateStr;
  const year = parseInt(parts[0], 10);
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (!Number.isFinite(year) || !Number.isFinite(day) || monthIdx < 0 || monthIdx > 11) {
    return dateStr;
  }
  return `${SHORT_MONTHS[monthIdx]} ${day}, ${year}`;
}

/**
 * Computes total expenses in the 7 days immediately preceding the current 7-day window.
 */
export function computePreviousWeekSpent(
  transactions: Array<{ date: string; amount: number | string; type?: string }>,
  currentDate: string
): number {
  const parts = currentDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return 0;
  const [y, m, d] = parts;
  const baseUtc = Date.UTC(y, m - 1, d);
  const prevEndMs = baseUtc - 7 * 24 * 60 * 60 * 1000;
  const prevStartMs = baseUtc - 13 * 24 * 60 * 60 * 1000;

  const formatUtc = (ms: number) => {
    const dt = new Date(ms);
    const yy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  };

  const prevStartStr = formatUtc(prevStartMs);
  const prevEndStr = formatUtc(prevEndMs);

  let sum = 0;
  for (const tx of transactions) {
    if (!tx || !tx.date) continue;
    const isExpense =
      tx.type === 'expense' || (tx.type !== 'income' && Number(tx.amount) < 0);
    if (!isExpense) continue;
    const txDate = tx.date.split('T')[0];
    if (txDate >= prevStartStr && txDate <= prevEndStr) {
      sum += Math.abs(Number(tx.amount) || 0);
    }
  }
  return Number(sum.toFixed(2));
}

export type ExpenseSortOrder =
  | 'date_desc'
  | 'date_asc'
  | 'amount_desc'
  | 'amount_asc';

/**
 * Extracts unique sorted category names from categories metadata and transactions.
 */
export function extractExpenseCategories<
  T extends { category?: { name?: string | null } | null }
>(categories: Array<{ name?: string | null }>, transactions: T[]): string[] {
  const set = new Set<string>();
  for (const c of categories) {
    if (c.name) set.add(c.name);
  }
  for (const tx of transactions) {
    if (tx.category?.name) set.add(tx.category.name);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

/**
 * Filters expense/transaction rows by text query and selected category name.
 */
export function filterTransactionsBySearchAndCategory<
  T extends {
    description?: string | null;
    payee_or_source?: string | null;
    category?: { name?: string | null } | null;
    project?: { slug?: string | null } | null;
  }
>(items: T[], searchQuery: string, selectedCategory: string): T[] {
  const query = searchQuery.trim().toLowerCase();
  return items.filter((tx) => {
    if (selectedCategory !== 'all') {
      const catName = tx.category?.name || 'Personal & Misc';
      if (catName !== selectedCategory) return false;
    }
    if (!query) return true;
    const matchDesc = (tx.description || '').toLowerCase().includes(query);
    const matchCat = (tx.category?.name || '').toLowerCase().includes(query);
    const matchProject = (tx.project?.slug || '').toLowerCase().includes(query);
    const matchPayee = (tx.payee_or_source || '').toLowerCase().includes(query);
    return matchDesc || matchCat || matchProject || matchPayee;
  });
}

/**
 * Sorts expense rows deterministically by date or absolute amount.
 */
export function sortExpenseTransactions<
  T extends {
    date?: string | null;
    created_at?: string | null;
    amount?: number | string | null;
  }
>(items: T[], sortBy: ExpenseSortOrder): T[] {
  const copy = [...items];
  copy.sort((a, b) => {
    if (sortBy === 'amount_desc') {
      return Math.abs(Number(b.amount || 0)) - Math.abs(Number(a.amount || 0));
    }
    if (sortBy === 'amount_asc') {
      return Math.abs(Number(a.amount || 0)) - Math.abs(Number(b.amount || 0));
    }
    const dateA = (a.date || '').split('T')[0];
    const dateB = (b.date || '').split('T')[0];
    const createdA = a.created_at || '';
    const createdB = b.created_at || '';
    if (sortBy === 'date_asc') {
      return dateA.localeCompare(dateB) || createdA.localeCompare(createdB);
    }
    return dateB.localeCompare(dateA) || createdB.localeCompare(createdA);
  });
  return copy;
}
