import { describe, expect, it } from 'vitest';
import { computeAllowanceForecast } from '@/lib/finances/forecast';

describe('computeAllowanceForecast', () => {
  it('handles missing allowance', () => {
    const res = computeAllowanceForecast({
      monthlyAllowance: 0,
      monthlySpent: 0,
      remainingAllowance: 0,
      daysLeftInMonth: 15,
      currentDate: '2026-12-16',
    });
    expect(res.status).toBe('no_allowance');
    expect(res.daysUntilRunOut).toBeNull();
  });

  it('detects warning/critical run-out before month end', () => {
    const res = computeAllowanceForecast({
      monthlyAllowance: 10000,
      monthlySpent: 8000,
      remainingAllowance: 2000,
      daysLeftInMonth: 15,
      currentDate: '2026-12-16',
      currencySymbol: '₹',
    });
    // mtdPace = 8000 / 16 = 500/day -> 2000 / 500 = 4 days
    expect(res.dailyPace).toBe(500);
    expect(res.daysUntilRunOut).toBe(4);
    expect(res.projectedRunOutDate).toBe('2026-12-20');
    expect(res.willRunOutBeforeMonthEnd).toBe(true);
    expect(res.status).toBe('warning');
  });

  it('reports on_track when pace sustains remaining days', () => {
    const res = computeAllowanceForecast({
      monthlyAllowance: 15000,
      monthlySpent: 3000,
      remainingAllowance: 12000,
      daysLeftInMonth: 15,
      currentDate: '2026-12-16',
      currencySymbol: '₹',
      weeklyDays: [
        { date: '2026-12-10', spent: 200 },
        { date: '2026-12-11', spent: 200 },
      ],
    });
    // mtdPace = 3000/16 = 187.5, weeklyPace = 200, blended = 193.75
    expect(res.status).toBe('on_track');
    expect(res.willRunOutBeforeMonthEnd).toBe(false);
    expect(res.projectedEndBalance).toBeGreaterThan(0);
  });
});
