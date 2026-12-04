'use client';

import React, { useActionState, useEffect, useRef } from 'react';
import { Plus, DollarSign, Calendar, Tag, Folder, ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import { createTransaction } from '@/lib/actions/finances';
import type { Category } from '@/types/database.types';
import type { ProjectOption } from '@/lib/actions/projects-options';
import type { ActionResponse } from '@/types/action.types';
import { getTodayDate } from '@/lib/utils/date';

interface TransactionCreateFormProps {
  categories: Category[];
  projects: ProjectOption[];
  onSuccess?: () => void;
  onError?: (msg: string) => void;
}

const initialState: ActionResponse = {
  success: false,
};

export function TransactionCreateForm({
  categories,
  projects,
  onSuccess,
  onError,
}: TransactionCreateFormProps) {
  const [state, formAction, isPending] = useActionState(createTransaction, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const [type, setType] = React.useState<'expense' | 'income'>('expense');

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
      setType('expense');
      onSuccess?.();
    } else if (state.error && onError) {
      onError(state.error);
    }
  }, [state, onSuccess, onError]);

  const todayStr = getTodayDate();

  return (
    <form
      ref={formRef}
      action={formAction}
      className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-5 space-y-4"
    >
      <div className="flex items-center justify-between pb-3 border-b border-outline-variant/40">
        <h3 className="font-sans text-sm font-semibold text-on-surface">Log Financial Transaction</h3>

        {/* Expense vs Income Type Toggle */}
        <div className="flex items-center gap-1 rounded-lg border border-outline-variant bg-surface-container-low p-0.5">
          <button
            type="button"
            onClick={() => setType('expense')}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-sans text-xs font-medium transition-colors cursor-pointer ${
              type === 'expense'
                ? 'bg-error-container text-on-error-container border border-error/30'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <ArrowDownCircle size={13} />
            Expense
          </button>
          <button
            type="button"
            onClick={() => setType('income')}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-sans text-xs font-medium transition-colors cursor-pointer ${
              type === 'income'
                ? 'bg-secondary/10 text-secondary border border-secondary/30'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <ArrowUpCircle size={13} />
            Income
          </button>
        </div>
      </div>

      <input type="hidden" name="type" value={type} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Description */}
        <div>
          <label className="block font-sans text-xs font-medium text-on-surface-variant">Description</label>
          <input
            name="description"
            required
            placeholder="e.g. AWS Cloud NAT Gateway"
            className="mt-1 w-full rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2 font-sans text-xs text-on-surface focus:border-secondary focus:bg-surface-container-lowest focus:outline-none"
          />
        </div>

        {/* Amount */}
        <div>
          <label className="block font-sans text-xs font-medium text-on-surface-variant">Amount (₹)</label>
          <div className="relative mt-1">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-outline text-xs font-mono">
              ₹
            </span>
            <input
              name="amount"
              type="number"
              step="0.01"
              required
              placeholder="0.00"
              className="w-full rounded-xl border border-outline-variant bg-surface-container-low pl-7 pr-3 py-2 text-xs text-on-surface focus:border-secondary focus:bg-surface-container-lowest focus:outline-none font-mono tabular-nums"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Date (YYYY-MM-DD) */}
        <div>
          <label className="block font-sans text-xs font-medium text-on-surface-variant">Date</label>
          <div className="relative mt-1">
            <input
              suppressHydrationWarning
              name="date"
              type="date"
              defaultValue={todayStr}
              className="w-full rounded-xl border border-outline-variant bg-surface-container-low px-3 py-1.5 font-mono tabular-nums text-xs text-on-surface focus:border-secondary focus:bg-surface-container-lowest focus:outline-none"
            />
          </div>
        </div>

        {/* Category */}
        <div>
          <label className="block font-sans text-xs font-medium text-on-surface-variant">Category</label>
          <select
            name="categoryId"
            defaultValue="none"
            className="mt-1 w-full rounded-xl border border-outline-variant bg-surface-container-low px-2.5 py-1.5 font-sans text-xs text-on-surface focus:border-secondary focus:bg-surface-container-lowest focus:outline-none"
          >
            <option value="none">Uncategorized</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Cross-Linking Foreign Key: Tag to Project */}
        <div>
          <label className="block font-sans text-xs font-medium text-on-surface-variant">
            Tag to Project <span className="text-[10px] text-secondary">(Feeds Burn)</span>
          </label>
          <select
            name="projectId"
            defaultValue="none"
            className="mt-1 w-full rounded-xl border border-outline-variant bg-surface-container-low px-2.5 py-1.5 font-sans text-xs text-on-surface focus:border-secondary focus:bg-surface-container-lowest focus:outline-none"
          >
            <option value="none">No Project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                #{p.slug}
              </option>
            ))}
          </select>
        </div>
      </div>

      {state.error && (
        <p className="font-sans text-xs text-error">{state.error}</p>
      )}

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={isPending}
          className="flex items-center gap-1.5 rounded-xl bg-secondary px-4 py-2 font-sans text-xs font-semibold text-on-secondary hover:opacity-95 disabled:opacity-50 transition-opacity cursor-pointer"
        >
          <Plus size={14} />
          {isPending ? 'Logging...' : 'Record Transaction'}
        </button>
      </div>
    </form>
  );
}
