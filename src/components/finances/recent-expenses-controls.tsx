'use client';

import React from 'react';
import {
  Search,
  ChevronDown,
  ArrowUpDown,
  LayoutList,
  LayoutGrid,
} from 'lucide-react';
import type { ExpenseSortOrder } from '@/lib/finances/derived';

export interface RecentExpensesControlsProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCategory: string;
  onCategoryChange: (value: string) => void;
  categoryOptions: string[];
  sortBy: ExpenseSortOrder;
  onSortChange: (value: ExpenseSortOrder) => void;
  viewMode?: 'table' | 'cards';
  onViewModeChange?: (mode: 'table' | 'cards') => void;
  searchInputId?: string;
}

/**
 * Integrated filter, sort, and view-mode controls rendered inside the Recent Expenses forest header.
 */
export function RecentExpensesControls({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  categoryOptions,
  sortBy,
  onSortChange,
  viewMode = 'table',
  onViewModeChange,
  searchInputId = 'table-search-input',
}: RecentExpensesControlsProps) {
  return (
    <div
      data-purpose="expenses-header-controls"
      className="flex flex-wrap items-center gap-2 w-full sm:w-auto"
    >
      {/* Search Box */}
      <div
        data-purpose="finances-search-wrap"
        className="flex items-center gap-2 border rounded-[10px] px-3 py-1 w-full sm:w-48"
      >
        <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <input
          id={searchInputId}
          type="text"
          data-purpose="finances-search-input"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search expenses..."
          aria-label="Search expenses"
          className="bg-transparent border-none p-0 w-full font-sans text-[12px] leading-4 focus:ring-0 focus:outline-none"
        />
      </div>

      {/* Category Filter Dropdown */}
      <div className="relative inline-flex items-center">
        <select
          aria-label="Filter by category"
          data-purpose="finances-category-select"
          value={selectedCategory}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="appearance-none border rounded-[10px] py-1 pl-3 pr-7 font-sans text-[12px] leading-4 font-medium hover:opacity-90 transition-opacity focus:outline-none cursor-pointer"
        >
          <option value="all">All Categories</option>
          {categoryOptions.map((catName) => (
            <option key={catName} value={catName}>
              {catName}
            </option>
          ))}
        </select>
        <ChevronDown
          className="fin-select-icon pointer-events-none w-3.5 h-3.5 absolute right-2"
          aria-hidden="true"
        />
      </div>

      {/* Sort Selector */}
      <div className="relative inline-flex items-center">
        <ArrowUpDown
          className="fin-select-icon pointer-events-none w-3.5 h-3.5 absolute left-2.5"
          aria-hidden="true"
        />
        <select
          aria-label="Sort expenses"
          data-purpose="finances-sort-select"
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value as ExpenseSortOrder)}
          className="appearance-none border rounded-[10px] py-1 pl-7 pr-7 font-sans text-[12px] leading-4 font-medium hover:opacity-90 transition-opacity focus:outline-none cursor-pointer"
        >
          <option value="date_desc">Sort</option>
          <option value="date_asc">Date (Oldest)</option>
          <option value="amount_desc">Amount (High–Low)</option>
          <option value="amount_asc">Amount (Low–High)</option>
        </select>
        <ChevronDown
          className="fin-select-icon pointer-events-none w-3.5 h-3.5 absolute right-2"
          aria-hidden="true"
        />
      </div>

      {/* View Mode Toggle (Table / Grid) */}
      {onViewModeChange && (
        <div
          data-purpose="finances-view-toggle"
          role="group"
          aria-label="View mode"
          className="border rounded-[10px] p-0.5 inline-flex items-center gap-0.5"
        >
          <button
            type="button"
            id="view-table-btn"
            onClick={() => onViewModeChange('table')}
            title="List view"
            aria-label="List view"
            aria-pressed={viewMode === 'table'}
            data-purpose={viewMode === 'table' ? 'finances-sage-tab-active' : undefined}
            className={`rounded-[8px] p-1.5 flex items-center justify-center transition-all cursor-pointer ${
              viewMode === 'table'
                ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <LayoutList className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            id="view-grid-btn"
            onClick={() => onViewModeChange('cards')}
            title="Grid view"
            aria-label="Grid view"
            aria-pressed={viewMode === 'cards'}
            data-purpose={viewMode === 'cards' ? 'finances-sage-tab-active' : undefined}
            className={`rounded-[8px] p-1.5 flex items-center justify-center transition-all cursor-pointer ${
              viewMode === 'cards'
                ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
