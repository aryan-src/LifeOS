import { describe, expect, it } from 'vitest';
import { formatEstimate, parseEstimateInput } from '@/lib/time/estimate';

describe('parseEstimateInput', () => {
  it('parses all specified English and Hinglish formats', () => {
    expect(parseEstimateInput('90')).toBe(90);
    expect(parseEstimateInput('90m')).toBe(90);
    expect(parseEstimateInput('1h')).toBe(60);
    expect(parseEstimateInput('1.5h')).toBe(90);
    expect(parseEstimateInput('2h 30m')).toBe(150);
    expect(parseEstimateInput('2h30m')).toBe(150);
    expect(parseEstimateInput('3 hours')).toBe(180);
    expect(parseEstimateInput('3 ghante')).toBe(180);
    expect(parseEstimateInput('ek ghanta')).toBe(60);
    expect(parseEstimateInput('aadha ghanta')).toBe(30);
  });

  it('handles case, extra whitespace, and boundary values (5..1440)', () => {
    expect(parseEstimateInput('  1.5H  ')).toBe(90);
    expect(parseEstimateInput('Ek   Ghanta')).toBe(60);
    expect(parseEstimateInput('5m')).toBe(5);
    expect(parseEstimateInput('1440')).toBe(1440);
    expect(parseEstimateInput('24h')).toBe(1440);
  });

  it('returns null for out-of-range or invalid inputs', () => {
    expect(parseEstimateInput('')).toBeNull();
    expect(parseEstimateInput('   ')).toBeNull();
    expect(parseEstimateInput(null)).toBeNull();
    expect(parseEstimateInput(undefined)).toBeNull();
    expect(parseEstimateInput('4')).toBeNull();
    expect(parseEstimateInput('4m')).toBeNull();
    expect(parseEstimateInput('0h')).toBeNull();
    expect(parseEstimateInput('1441')).toBeNull();
    expect(parseEstimateInput('25h')).toBeNull();
    expect(parseEstimateInput('-30m')).toBeNull();
    expect(parseEstimateInput('tomorrow')).toBeNull();
  });
});

describe('formatEstimate', () => {
  it('formats minutes into compact hour/minute strings', () => {
    expect(formatEstimate(90)).toBe('1h 30m');
    expect(formatEstimate(45)).toBe('45m');
    expect(formatEstimate(60)).toBe('1h');
    expect(formatEstimate(1440)).toBe('24h');
    expect(formatEstimate(null)).toBe('');
    expect(formatEstimate(undefined)).toBe('');
    expect(formatEstimate(0)).toBe('');
  });
});
