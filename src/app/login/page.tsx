'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { LoginOrbitDisplay } from '@/components/auth/login-orbit-display';

function GoogleIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

function sanitizeInternalNextPath(rawPath: string | null): string {
  if (!rawPath) return '/dashboard';
  const trimmed = rawPath.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    trimmed === '/'
  ) {
    return '/dashboard';
  }
  return trimmed;
}

function resolveInitialAuthError(
  errorCode: string | null,
  errorDescription: string | null,
  errorReason: string | null = null
): string | null {
  if (!errorCode) return null;

  let friendlyMessage: string;
  if (errorCode === 'access_denied') {
    friendlyMessage = 'Google sign-in was cancelled. Please try again when ready.';
  } else if (errorCode === 'auth_callback_failed' || errorCode === 'auth-failed') {
    friendlyMessage = 'Authentication session expired or failed. Please try again.';
  } else if (errorDescription) {
    friendlyMessage = errorDescription;
  } else {
    friendlyMessage = 'Unable to authenticate. Please try again.';
  }

  if (process.env.NODE_ENV === 'development') {
    const devCode = (errorReason && errorReason.trim()) || errorCode.trim();
    if (devCode) {
      return `${friendlyMessage} [${devCode}]`;
    }
  }

  return friendlyMessage;
}

function LoginContent() {
  const searchParams = useSearchParams();
  const noticeParam = searchParams.get('notice');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(() => {
    if (noticeParam === 'account-deleted') {
      return 'Your account and data were deleted.';
    }
    return null;
  });
  const [error, setError] = useState<string | null>(() =>
    resolveInitialAuthError(
      searchParams.get('error'),
      searchParams.get('error_description'),
      searchParams.get('reason')
    )
  );

  useEffect(() => {
    if (noticeParam === 'account-deleted' && typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('notice');
      const cleanPath = url.pathname + (url.search ? url.search : '');
      window.history.replaceState({}, '', cleanPath);
    }
  }, [noticeParam]);

  const nextPath = sanitizeInternalNextPath(
    searchParams.get('redirectTo') || searchParams.get('next')
  );

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setError(null);

      const supabase = createClient();

      // Persist requested post-login path in a short-lived cookie so redirectTo stays clean
      // and matches exact Supabase Redirect URL allow-list entries without query strings.
      if (typeof document !== 'undefined') {
        if (nextPath !== '/dashboard') {
          document.cookie = `lifeos_oauth_next=${encodeURIComponent(nextPath)}; Path=/; Max-Age=300; SameSite=Lax`;
        } else {
          document.cookie = 'lifeos_oauth_next=; Path=/; Max-Age=0; SameSite=Lax';
        }
      }

      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (authError) {
        setError(authError.message);
        setLoading(false);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'An unexpected authentication error occurred. Please try again.';
      setError(msg);
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <Link
          href="/"
          aria-label="Stash home"
          style={{ animationDelay: '0ms' }}
          className="animate-fade-up inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-surface-container-lowest border border-outline-variant shadow-xs text-on-surface mb-5 hover:border-outline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50"
        >
          <span className="font-mono text-base font-semibold tracking-tight">✦</span>
        </Link>
        <h1
          style={{ animationDelay: '60ms' }}
          className="animate-fade-up text-3xl font-serif font-semibold tracking-tight text-on-surface"
        >
          Welcome to Stash
        </h1>
        <p
          style={{ animationDelay: '120ms' }}
          className="animate-fade-up mt-2 text-sm text-on-surface-variant font-sans leading-relaxed"
        >
          Sign in to access your daily workspace.
        </p>
      </div>

      {/* Login Card */}
      <div
        style={{ animationDelay: '180ms' }}
        className="animate-fade-up bg-surface-container-lowest/95 backdrop-blur-sm border border-outline-variant/80 rounded-2xl p-7 shadow-xs"
      >
        {/* Account Deletion Notice Banner */}
        {notice && !error && (
          <div
            role="status"
            className="mb-5 p-3 rounded-xl bg-secondary/10 border border-secondary/30 text-xs text-on-surface leading-snug flex items-start gap-2"
          >
            <span className="text-secondary mt-0.5">•</span>
            <span>{notice}</span>
          </div>
        )}

        {/* Error Alert Banner */}
        {error && (
          <div
            role="alert"
            className="mb-5 p-3 rounded-xl bg-error-container/70 border border-error/30 text-xs text-on-error-container leading-snug flex items-start gap-2"
          >
            <span className="text-error mt-0.5">•</span>
            <span>{error}</span>
          </div>
        )}

        {/* Google OAuth Button */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full h-11 flex items-center justify-center gap-3 px-4 rounded-xl border border-outline-variant bg-surface hover:bg-surface-container-low hover:border-outline hover:-translate-y-0.5 text-on-surface text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 transition-all duration-150 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0 shadow-xs active:scale-[0.99] cursor-pointer"
        >
          {loading ? (
            <div className="flex items-center gap-2">
              <svg
                className="animate-spin h-4 w-4 text-on-surface-variant"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span>Connecting to Google...</span>
            </div>
          ) : (
            <>
              <GoogleIcon />
              <span>Continue with Google</span>
            </>
          )}
        </button>

        {/* Security & Multi-Tenant Info */}
        <div className="mt-6 pt-5 border-t border-outline-variant/50 text-center space-y-2">
          <p className="text-[11px] text-on-surface-variant font-mono">
            Secured by Supabase Row-Level Security
          </p>
          <p className="text-[11px] text-on-surface-variant/80 font-sans">
            By continuing, you agree to our{' '}
            <Link href="/privacy" className="underline hover:text-on-surface">
              Privacy Policy
            </Link>{' '}
            and{' '}
            <Link href="/license" className="underline hover:text-on-surface">
              License
            </Link>
            .
          </p>
        </div>
      </div>

      {/* Quiet Footer */}
      <div className="mt-8 text-center">
        <Link
          href="/"
          className="text-xs text-on-surface-variant hover:text-on-surface transition-colors font-sans focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/50 rounded"
        >
          ← Return to home
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-surface text-on-surface font-sans selection:bg-secondary/20">
      {/* Left Showcase Panel */}
      <aside
        aria-label="Stash workspace preview"
        className="hidden lg:flex relative flex-col items-center justify-between overflow-hidden border-r border-outline-variant/50 bg-surface-container-low/70 p-10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,108,73,0.09),transparent_65%)]"
        />

        <div className="relative z-10 w-full flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-sans text-sm font-semibold tracking-tight text-on-surface"
          >
            <span>Stash</span>
            <span className="h-1.5 w-1.5 rounded-full bg-secondary" aria-hidden="true" />
          </Link>
          <span className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">
            Personal OS
          </span>
        </div>

        {/* Ripple + Orbit Display */}
        <LoginOrbitDisplay />

        <p className="relative z-10 max-w-md text-center font-sans text-sm text-on-surface-variant leading-relaxed">
          Everything in one calm workspace — tasks, habits, assignments, and expenses.
        </p>
      </aside>

      {/* Right Sign-In Panel */}
      <main className="flex items-center justify-center px-6 py-12">
        <Suspense
          fallback={
            <div className="w-full max-w-sm p-8 text-center text-xs text-on-surface-variant">
              Loading...
            </div>
          }
        >
          <LoginContent />
        </Suspense>
      </main>
    </div>
  );
}
