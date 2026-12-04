'use client';

import React, { useActionState, useEffect, useRef, useState } from 'react';
import { Plus, Sparkles, Tag, Folder, Calendar, ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import { createTransaction } from '@/lib/actions/finances';
import type { Category } from '@/types/database.types';
import type { ProjectOption } from '@/lib/actions/projects-options';
import type { ActionResponse } from '@/types/action.types';
import { getTodayDate } from '@/lib/utils/date';

interface QuickExpenseLoggerProps {
  categories: Category[];
  projects: ProjectOption[];
  onSuccess?: () => void;
  onError?: (msg: string) => void;
}

const QUICK_AMOUNTS = [10, 20, 50, 100, 200, 500];

const STUDENT_CATEGORY_EMOJIS: Record<string, string> = {
  'Grocery': '🛒',
  'Groceries': '🛒',
  'Stationary': '📚',
  'Junk Food': '🍕',
  'Vegetable': '🥦',
  'Fruits': '🍎',
  'Juice': '🧃',
  'Personal & Misc': '☕',
  'Allowance': '💵',
  'Commute': '🚌',
  'Subscription': '🎧',
};

const QUICK_DESCRIPTIONS = [
  'Grocery Run',
  'Junk Food',
  'Fresh Juice',
  'Bus / Metro Commute',
  'Stationary Supplies',
  'Vegetables & Fruits',
  'Personal Expense',
];

const initialState: ActionResponse = {
  success: false,
};

export function QuickExpenseLogger({
  categories,
  projects,
  onSuccess,
  onError,
}: QuickExpenseLoggerProps) {
  const [state, formAction, isPending] = useActionState(createTransaction, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(() => {
    if (categories.length > 0) {
      const defaultCat = categories.find((c) => c.name.includes('Food')) || categories[0];
      return defaultCat ? defaultCat.id : '';
    }
    return '';
  });
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
      setAmount('');
      setDescription('');
      setType('expense');
      onSuccess?.();
    } else if (state.error && onError) {
      onError(state.error);
    }
  }, [state, onSuccess, onError]);

  const handleCategorySelect = (cat: Category) => {
    setSelectedCategoryId(cat.id);
    if (cat.type === 'income') {
      setType('income');
    } else {
      setType('expense');
    }
  };

  const handleQuickAmount = (val: number) => {
    setAmount(val.toString());
  };

  const handleQuickDesc = (desc: string) => {
    setDescription(desc);
  };

  const todayStr = getTodayDate();

  return (
    <form
      ref={formRef}
      action={formAction}
      className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-5 space-y-4 relative overflow-hidden"
    >
      {/* Header with Type Selector */}
      <div className="flex items-center justify-between pb-3 border-b border-outline-variant/40">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-secondary/10 text-secondary">
            <Sparkles size={15} />
          </div>
          <div>
            <h3 className="font-sans text-sm font-semibold text-on-surface">2-Second Quick Logger</h3>
            <p className="font-sans text-[11px] text-on-surface-variant">Log daily student pocket expenses or allowance</p>
          </div>
        </div>

        {/* Expense vs Pocket Money Income Toggle */}
        <div className="flex items-center gap-1 rounded-lg border border-outline-variant bg-surface-container-low p-0.5">
          <button
            type="button"
            onClick={() => setType('expense')}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-sans text-xs font-medium transition-colors cursor-pointer ${
              type === 'expense'
                ? 'bg-error-container text-on-error-container border border-error/30 font-semibold'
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
                ? 'bg-secondary/10 text-secondary border border-secondary/30 font-semibold'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <ArrowUpCircle size={13} />
            Allowance / Gift
          </button>
        </div>
      </div>

      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="categoryId" value={selectedCategoryId} />

      {/* 1-Tap Category Pills */}
      <div>
        <label className="block font-sans text-[11px] font-medium text-on-surface-variant mb-1.5">
          Select Category
        </label>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => {
            const isSelected = selectedCategoryId === cat.id;
            const emoji = STUDENT_CATEGORY_EMOJIS[cat.name] || '🏷️';
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategorySelect(cat)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-sans text-xs transition-colors border cursor-pointer ${
                  isSelected
                    ? 'border-secondary bg-secondary/10 text-secondary font-semibold'
                    : 'border-outline-variant bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                }`}
              >
                <span>{emoji}</span>
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Amount Input with Quick Preset Chips */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block font-sans text-[11px] font-medium text-on-surface-variant">Amount (₹)</label>
          {/* Quick preset amount chips */}
          <div className="flex items-center gap-1">
            {QUICK_AMOUNTS.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => handleQuickAmount(val)}
                className="rounded-md border border-outline-variant bg-surface-container-low px-1.5 py-0.5 text-[10px] font-mono tabular-nums text-on-surface-variant hover:border-secondary hover:text-secondary transition-colors cursor-pointer"
              >
                ₹{val}
              </button>
            ))}
          </div>
        </div>

        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-outline font-mono text-sm">
            ₹
          </span>
          <input
            name="amount"
            type="number"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full rounded-xl border border-outline-variant bg-surface-container-low pl-8 pr-4 py-2 text-sm text-on-surface focus:border-secondary focus:bg-surface-container-lowest focus:outline-none font-mono tabular-nums placeholder:text-outline"
          />
        </div>
      </div>

      {/* Description with Quick Suggestions */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block font-sans text-[11px] font-medium text-on-surface-variant">What was this for?</label>
          <div className="hidden sm:flex items-center gap-1">
            {QUICK_DESCRIPTIONS.slice(0, 3).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handleQuickDesc(item)}
                className="rounded border border-outline-variant bg-surface-container-low px-1.5 py-0.5 font-sans text-[10px] text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        <input
          name="description"
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={type === 'expense' ? 'e.g. Canteen lunch, metro pass, notebook...' : 'e.g. Pocket money from parents, tutoring payment...'}
          className="w-full rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2 font-sans text-xs text-on-surface focus:border-secondary focus:bg-surface-container-lowest focus:outline-none placeholder:text-outline"
        />
      </div>

      {/* Advanced toggle (Date & Project Tag) */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="font-sans text-[11px] text-on-surface-variant hover:text-secondary transition-colors flex items-center gap-1 cursor-pointer"
        >
          <span>{showAdvanced ? '− Hide options' : '+ Date & Project tag (optional)'}</span>
        </button>

        {showAdvanced && (
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-outline-variant/40">
            {/* Date */}
            <div>
              <label className="font-sans text-[11px] font-medium text-on-surface-variant mb-1 flex items-center gap-1">
                <Calendar size={12} /> Date
              </label>
              <input
                suppressHydrationWarning
                name="date"
                type="date"
                defaultValue={todayStr}
                className="w-full rounded-xl border border-outline-variant bg-surface-container-low px-2.5 py-1.5 font-mono tabular-nums text-xs text-on-surface focus:border-secondary focus:outline-none"
              />
            </div>

            {/* Optional Project Tag */}
            <div>
              <label className="font-sans text-[11px] font-medium text-on-surface-variant mb-1 flex items-center gap-1">
                <Folder size={12} /> Tag to Project <span className="text-[10px] text-secondary">(School/Hobby)</span>
              </label>
              <select
                name="projectId"
                defaultValue="none"
                className="w-full rounded-xl border border-outline-variant bg-surface-container-low px-2.5 py-1.5 font-sans text-xs text-on-surface focus:border-secondary focus:outline-none"
              >
                <option value="none">No Project (Personal)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.slug} ({p.title})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {state.error && (
        <p className="font-sans text-xs text-error">{state.error}</p>
      )}

      {/* Submit Button */}
      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={isPending}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 font-sans text-xs font-semibold transition-opacity disabled:opacity-50 cursor-pointer ${
            type === 'expense'
              ? 'bg-error text-on-error hover:opacity-95'
              : 'bg-secondary text-on-secondary hover:opacity-95'
          }`}
        >
          <Plus size={14} />
          {isPending
            ? 'Saving...'
            : type === 'expense'
            ? 'Log Student Expense'
            : 'Add Pocket Money / Income'}
        </button>
      </div>
    </form>
  );
}
