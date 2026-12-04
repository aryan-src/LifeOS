'use client';

import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { FinancialAnalytics } from '@/lib/actions/finances';
import { formatNumber, formatCurrency } from '@/lib/utils/format';
import { TrendingUp, TrendingDown, Layers, PieChart as PieIcon, BarChart3 } from 'lucide-react';

interface FinancialChartsProps {
  analytics: FinancialAnalytics;
}

export function FinancialChartsClient({ analytics }: FinancialChartsProps) {
  const {
    totalInflow,
    totalOutflow,
    netCashflow,
    projectSpendTotal,
    categoryBreakdown,
    cashflowComparison,
  } = analytics;

  return (
    <div className="space-y-4">
      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Net Cash Flow */}
        <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-5">
          <div className="flex items-center justify-between pb-1">
            <span className="font-sans text-xs font-medium text-on-surface-variant">Net Cashflow</span>
            {netCashflow >= 0 ? (
              <TrendingUp size={16} className="text-secondary" />
            ) : (
              <TrendingDown size={16} className="text-error" />
            )}
          </div>
          <p
            suppressHydrationWarning
            className={`text-2xl font-bold font-mono tabular-nums ${
              netCashflow >= 0 ? 'text-secondary' : 'text-error'
            }`}
          >
            {netCashflow >= 0 ? `+₹${formatNumber(netCashflow)}` : `-₹${formatNumber(Math.abs(netCashflow))}`}
          </p>
          <span className="font-sans text-[10px] text-outline">Inflows minus Outflows</span>
        </div>

        {/* Total Inflow */}
        <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-5">
          <div className="flex items-center justify-between pb-1">
            <span className="font-sans text-xs font-medium text-on-surface-variant">Total Inflow</span>
            <TrendingUp size={16} className="text-secondary" />
          </div>
          <p suppressHydrationWarning className="text-2xl font-bold font-mono tabular-nums text-secondary">
            +₹{formatNumber(totalInflow)}
          </p>
          <span className="font-sans text-[10px] text-outline">Revenue & Deposits</span>
        </div>

        {/* Total Outflow */}
        <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-5">
          <div className="flex items-center justify-between pb-1">
            <span className="font-sans text-xs font-medium text-on-surface-variant">Total Outflow</span>
            <TrendingDown size={16} className="text-error" />
          </div>
          <p suppressHydrationWarning className="text-2xl font-bold font-mono tabular-nums text-error">
            -₹{formatNumber(totalOutflow)}
          </p>
          <span className="font-sans text-[10px] text-outline">Living & Project expenses</span>
        </div>

        {/* Project Tagged Spend */}
        <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-5">
          <div className="flex items-center justify-between pb-1">
            <span className="font-sans text-xs font-medium text-on-surface-variant">Project Burn</span>
            <Layers size={16} className="text-primary" />
          </div>
          <p suppressHydrationWarning className="text-2xl font-bold font-mono tabular-nums text-primary">
            ₹{formatNumber(projectSpendTotal)}
          </p>
          <span className="font-sans text-[10px] text-outline">Directly tagged to projects</span>
        </div>
      </div>

      {/* Visual Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Category Expense Breakdown (Donut Chart) */}
        <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-4 border-b border-outline-variant/40">
            <div className="flex items-center gap-2">
              <PieIcon size={16} className="text-primary" />
              <h3 className="font-sans text-sm font-semibold text-on-surface">Expense Breakdown by Category</h3>
            </div>
            <span className="font-mono text-xs text-on-surface-variant tabular-nums">{categoryBreakdown.length} Categories</span>
          </div>

          <div className="h-80 w-full pt-4">
            {categoryBreakdown.length === 0 ? (
              <div className="flex h-full items-center justify-center font-sans text-xs text-outline">
                No expense data recorded.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {categoryBreakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: unknown) => [`₹${Number(value).toLocaleString()}`, 'Amount']}
                    contentStyle={{
                      backgroundColor: 'rgb(var(--color-surface-container-lowest))',
                      borderColor: 'rgb(var(--color-outline-variant))',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                      color: 'rgb(var(--color-on-surface))',
                    }}
                    itemStyle={{ color: 'rgb(var(--color-on-surface))' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Category Legend */}
          <div className="mt-2 flex flex-wrap gap-3 pt-3 border-t border-outline-variant/40">
            {categoryBreakdown.map((cat, idx) => (
              <div key={idx} className="flex items-center gap-1.5 font-sans text-xs text-on-surface-variant">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: cat.color }}
                />
                <span>{cat.name}</span>
                <span suppressHydrationWarning className="font-mono text-on-surface font-medium tabular-nums">
                  (₹{formatCurrency(cat.value)})
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Inflow vs Outflow Cash Flow Comparison (Bar Chart) */}
        <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-4 border-b border-outline-variant/40">
            <div className="flex items-center gap-2">
              <BarChart3 size={16} className="text-secondary" />
              <h3 className="font-sans text-sm font-semibold text-on-surface">Cash Flow Comparison</h3>
            </div>
            <span className="font-sans text-xs text-on-surface-variant">Monthly Net</span>
          </div>

          <div className="h-80 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cashflowComparison} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="name"
                  stroke="rgb(var(--color-outline))"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="rgb(var(--color-outline))"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `₹${val}`}
                />
                <Tooltip
                  formatter={(value: unknown) => [`₹${Number(value).toLocaleString()}`, 'Amount']}
                  contentStyle={{
                    backgroundColor: 'rgb(var(--color-surface-container-lowest))',
                    borderColor: 'rgb(var(--color-outline-variant))',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    color: 'rgb(var(--color-on-surface))',
                  }}
                  itemStyle={{ color: 'rgb(var(--color-on-surface))' }}
                />
                <Bar dataKey="amount" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 flex items-center justify-between pt-3 border-t border-outline-variant/40 font-sans text-xs text-on-surface-variant">
            <span>Capital Efficiency Ratio</span>
            <span className="font-mono text-on-surface tabular-nums">
              {totalInflow > 0 ? `${Math.round((totalOutflow / totalInflow) * 100)}% burn of inflows` : 'N/A'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
