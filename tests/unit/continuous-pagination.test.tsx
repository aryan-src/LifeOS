import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';

const capturedButtons: Array<Record<string, unknown>> = [];

vi.mock('motion/react', () => ({
  useReducedMotion: () => false,
  motion: {
    button: (props: Record<string, unknown>) => {
      capturedButtons.push(props);
      const {
        whileHover: _wh,
        whileTap: _wt,
        transition: _tr,
        children,
        ...rest
      } = props;
      return React.createElement('button', rest, children as React.ReactNode);
    },
    span: (props: Record<string, unknown>) => {
      const {
        layoutId: _lid,
        transition: _tr,
        initial: _ini,
        animate: _ani,
        children,
        ...rest
      } = props;
      return React.createElement('span', rest, children as React.ReactNode);
    },
  },
}));

import {
  ContinuousPagination,
  getPageWindow,
} from '@/components/ui/continuous-pagination';

describe('getPageWindow', () => {
  it('returns [1] for 1 page and all pages for <= 7 pages', () => {
    expect(getPageWindow(1, 1)).toEqual([1]);
    expect(getPageWindow(3, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(getPageWindow(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('returns 7 slots with ellipsis for 20 pages at start, middle, and end', () => {
    expect(getPageWindow(1, 20)).toEqual([1, 2, 3, 4, 5, 'ellipsis', 20]);
    expect(getPageWindow(4, 20)).toEqual([1, 2, 3, 4, 5, 'ellipsis', 20]);
    expect(getPageWindow(10, 20)).toEqual([1, 'ellipsis', 9, 10, 11, 'ellipsis', 20]);
    expect(getPageWindow(17, 20)).toEqual([1, 'ellipsis', 16, 17, 18, 19, 20]);
    expect(getPageWindow(20, 20)).toEqual([1, 'ellipsis', 16, 17, 18, 19, 20]);
  });

  it('clamps out-of-range pages cleanly', () => {
    expect(getPageWindow(0, 20)).toEqual([1, 2, 3, 4, 5, 'ellipsis', 20]);
    expect(getPageWindow(99, 20)).toEqual([1, 'ellipsis', 16, 17, 18, 19, 20]);
  });
});

describe('ContinuousPagination component', () => {
  beforeEach(() => {
    capturedButtons.length = 0;
  });

  it('renders aria-label="Pagination", aria-current="page" on active page, and disables ends', () => {
    const htmlFirst = renderToString(
      <ContinuousPagination page={1} totalPages={5} onPageChange={vi.fn()} />
    );
    expect(htmlFirst).toContain('aria-label="Pagination"');
    expect(htmlFirst).toContain('aria-label="Page 1" aria-current="page"');
    expect(htmlFirst).toContain('aria-label="Previous page" aria-disabled="true" disabled=""');
    expect(htmlFirst).toContain('aria-label="Next page" aria-disabled="false"');

    const htmlLast = renderToString(
      <ContinuousPagination page={5} totalPages={5} onPageChange={vi.fn()} />
    );
    expect(htmlLast).toContain('aria-label="Page 5" aria-current="page"');
    expect(htmlLast).toContain('aria-label="Next page" aria-disabled="true" disabled=""');
  });

  it('calls onPageChange with the right page on page, previous, and next clicks', () => {
    const onPageChange = vi.fn();
    renderToString(
      <ContinuousPagination page={3} totalPages={5} onPageChange={onPageChange} />
    );

    const prevBtn = capturedButtons.find((b) => b['aria-label'] === 'Previous page');
    const nextBtn = capturedButtons.find((b) => b['aria-label'] === 'Next page');
    const page5Btn = capturedButtons.find((b) => b['aria-label'] === 'Page 5');
    const page3Btn = capturedButtons.find((b) => b['aria-label'] === 'Page 3');

    expect(page3Btn?.['aria-current']).toBe('page');

    (prevBtn?.onClick as () => void)?.();
    expect(onPageChange).toHaveBeenLastCalledWith(2);

    (nextBtn?.onClick as () => void)?.();
    expect(onPageChange).toHaveBeenLastCalledWith(4);

    (page5Btn?.onClick as () => void)?.();
    expect(onPageChange).toHaveBeenLastCalledWith(5);

    onPageChange.mockClear();
    (page3Btn?.onClick as () => void)?.();
    expect(onPageChange).not.toHaveBeenCalled();
  });
});
