import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { User } from '@supabase/supabase-js';

const mockUpsert = vi.fn();
const mockGetUser = vi.fn();
const mockRevalidatePath = vi.fn();

vi.mock('next/cache', () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
  revalidateTag: vi.fn(),
  unstable_cache: vi.fn((fn: () => unknown) => fn),
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn().mockResolvedValue({
    auth: {
      getUser: (...args: unknown[]) => mockGetUser(...args),
    },
    from: vi.fn().mockReturnValue({
      upsert: (...args: unknown[]) => mockUpsert(...args),
    }),
  }),
}));

import { updateProfile, updateUserProfile } from '@/lib/actions/profile';
import { sanitizeThemePreference } from '@/lib/validations';

describe('Settings Form Empty Allowance Target Handling', () => {
  const originalEnv = { ...process.env };
  const mockUser = { id: 'usr-empty-allowance', email: 'student@lifeos.dev' } as User;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('saves monthly_allowance_target as 0 without error when allowance input is empty string in authenticated mode', async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    delete process.env.DEV_BYPASS_AUTH;

    mockGetUser.mockResolvedValue({
      data: { user: mockUser },
      error: null,
    });

    mockUpsert.mockReturnValue({
      select: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({
          data: {
            id: mockUser.id,
            display_name: 'Student',
            currency_symbol: '₹',
            theme_preference: 'monsoon-garden',
            monthly_allowance_target: 0,
            daily_focus_goal_minutes: 240,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          error: null,
        }),
      }),
    });

    const formData = new FormData();
    formData.append('displayName', 'Student');
    formData.append('currencySymbol', '₹');
    formData.append('themePreference', 'monsoon-garden');
    formData.append('monthlyAllowanceTarget', '');

    const res = await updateProfile(null, formData);

    expect(res.success).toBe(true);
    expect(res.data?.monthly_allowance_target).toBe(0);
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: mockUser.id,
        monthly_allowance_target: 0,
      })
    );
  });

  it('saves monthly_allowance_target as 0 without error when allowance input is omitted entirely', async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    delete process.env.DEV_BYPASS_AUTH;

    mockGetUser.mockResolvedValue({
      data: { user: mockUser },
      error: null,
    });

    mockUpsert.mockReturnValue({
      select: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({
          data: {
            id: mockUser.id,
            display_name: 'Student',
            currency_symbol: '₹',
            theme_preference: 'monsoon-garden',
            monthly_allowance_target: 0,
            daily_focus_goal_minutes: 240,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          error: null,
        }),
      }),
    });

    const formData = new FormData();
    formData.append('displayName', 'Student');
    formData.append('currencySymbol', '₹');
    formData.append('themePreference', 'monsoon-garden');
    // monthlyAllowanceTarget deliberately omitted

    const res = await updateProfile(null, formData);

    expect(res.success).toBe(true);
    expect(res.data?.monthly_allowance_target).toBe(0);
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: mockUser.id,
        monthly_allowance_target: 0,
      })
    );
  });

  it('saves monthly_allowance_target as 0 without error in dev bypass mode when input is empty string', async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = 'development';
    process.env.DEV_BYPASS_AUTH = 'true';

    mockGetUser.mockResolvedValue({
      data: { user: null },
      error: null,
    });

    const formData = new FormData();
    formData.append('displayName', 'Student');
    formData.append('currencySymbol', '₹');
    formData.append('themePreference', 'monsoon-night');
    formData.append('monthlyAllowanceTarget', '');

    const res = await updateProfile(null, formData);

    expect(res.success).toBe(true);
    expect(res.data?.monthly_allowance_target).toBe(0);
    expect(res.data?.theme_preference).toBe('monsoon-night');
  });

  it('sanitizes unexpected, spaced, and uppercase theme preferences before upserting via updateUserProfile', async () => {
    expect(sanitizeThemePreference('  DARK  ')).toBe('dark');
    expect(sanitizeThemePreference('nordic ceramic')).toBe('nordic-ceramic');
    expect(sanitizeThemePreference('terminal')).toBe('terminal');
    expect(sanitizeThemePreference('unknown-cyberpunk')).toBe('light');
    expect(sanitizeThemePreference('custom-midnight')).toBe('dark');

    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    delete process.env.DEV_BYPASS_AUTH;

    mockGetUser.mockResolvedValue({
      data: { user: mockUser },
      error: null,
    });

    mockUpsert.mockReturnValue({
      select: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({
          data: {
            id: mockUser.id,
            display_name: 'Student',
            currency_symbol: '₹',
            theme_preference: 'light',
            monthly_allowance_target: 0,
            daily_focus_goal_minutes: 240,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          error: null,
        }),
      }),
    });

    const formData = new FormData();
    formData.append('displayName', 'Student');
    formData.append('currencySymbol', '₹');
    formData.append('theme_preference', 'not-a-real-theme');

    const res = await updateUserProfile(null, formData);
    expect(res.success).toBe(true);
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: mockUser.id,
        theme_preference: 'light',
      })
    );
  });

  it('recovers gracefully when Postgres returns 23514 profiles_theme_preference_check on remote schema', async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    delete process.env.DEV_BYPASS_AUTH;

    mockGetUser.mockResolvedValue({
      data: { user: mockUser },
      error: null,
    });

    mockUpsert
      .mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({
            data: null,
            error: {
              code: '23514',
              message:
                'new row for relation "profiles" violates check constraint "profiles_theme_preference_check"',
            },
          }),
        }),
      })
      .mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({
            data: {
              id: mockUser.id,
              display_name: 'Student',
              currency_symbol: '₹',
              theme_preference: 'dark',
              monthly_allowance_target: 0,
              daily_focus_goal_minutes: 240,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
            error: null,
          }),
        }),
      });

    const formData = new FormData();
    formData.append('displayName', 'Student');
    formData.append('currencySymbol', '₹');
    formData.append('themePreference', 'monsoon-night');

    const res = await updateUserProfile(null, formData);

    expect(res.success).toBe(true);
    expect(mockUpsert).toHaveBeenCalledTimes(2);
    expect(mockUpsert).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        id: mockUser.id,
        theme_preference: 'dark',
      })
    );
  });
});
