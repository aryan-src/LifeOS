import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getAuthenticatedUser } from '@/lib/supabase/dev-auth';
import { formatZodError } from '@/lib/validations';
import { smartInputRequestSchema } from '@/lib/smart-input/schema';
import { checkSmartInputRateLimit } from '@/lib/smart-input/rate-limit';
import {
  fetchSmartInputContext,
  type SmartInputPromptContext,
} from '@/lib/smart-input/server-context';
import {
  parseSmartInputWithGemini,
  resolveSmartInputModel,
  SmartInputParseError,
} from '@/lib/smart-input/gemini';
import { isSmartQueryEnabled } from '@/lib/feature-flags';
import { executeWhitelistedQuery } from '@/lib/smart-input/query-whitelist';
import type { SmartInputFailureReason } from '@/lib/smart-input/types';

function sanitizeLogMessage(message: string): string {
  return message.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]').slice(0, 400);
}

function logSmartInputFailure(details: {
  reason: SmartInputFailureReason;
  status: number;
  model: string;
  message: string;
}) {
  console.error('[SmartInput API] Request failed:', {
    reason: details.reason,
    status: details.status,
    model: details.model,
    message: sanitizeLogMessage(details.message),
  });
}

function isDevDebugEnabled(request: Request): boolean {
  if (process.env.NODE_ENV !== 'development') return false;
  try {
    return new URL(request.url).searchParams.get('debug') === '1';
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const configuredModel = resolveSmartInputModel();
  const debugEnabled = isDevDebugEnabled(request);

  let userId: string;
  try {
    const supabase = await createClient();
    const auth = await getAuthenticatedUser(supabase);
    if (auth.isBypass || !auth.user) {
      logSmartInputFailure({
        reason: 'unauthorized',
        status: 401,
        model: configuredModel,
        message: auth.isBypass ? 'Dev bypass session cannot access Smart Input' : 'No authenticated user',
      });
      return NextResponse.json(
        {
          error: 'Authentication required to use Smart Input.',
          reason: 'unauthorized' satisfies SmartInputFailureReason,
        },
        { status: 401 }
      );
    }
    userId = auth.user.id;
  } catch (err) {
    logSmartInputFailure({
      reason: 'unauthorized',
      status: 401,
      model: configuredModel,
      message: err instanceof Error ? err.message : 'Unauthorized',
    });
    return NextResponse.json(
      {
        error: 'Unauthorized',
        reason: 'unauthorized' satisfies SmartInputFailureReason,
      },
      { status: 401 }
    );
  }

  const rate = checkSmartInputRateLimit(userId);
  if (!rate.allowed) {
    logSmartInputFailure({
      reason: 'rate_limited',
      status: 429,
      model: configuredModel,
      message: `Rate limit exceeded (retryAfter=${rate.retryAfterSeconds}s)`,
    });
    return NextResponse.json(
      {
        error: 'Rate limit exceeded. Please try again in a few seconds.',
        reason: 'rate_limited' satisfies SmartInputFailureReason,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(rate.retryAfterSeconds) },
      }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    logSmartInputFailure({
      reason: 'schema_invalid',
      status: 400,
      model: configuredModel,
      message: 'Invalid JSON request body.',
    });
    return NextResponse.json(
      {
        error: 'Invalid JSON request body.',
        reason: 'schema_invalid' satisfies SmartInputFailureReason,
      },
      { status: 400 }
    );
  }

  const parsedBody = smartInputRequestSchema.safeParse(rawBody);
  if (!parsedBody.success) {
    const msg = formatZodError(parsedBody.error);
    logSmartInputFailure({
      reason: 'schema_invalid',
      status: 400,
      model: configuredModel,
      message: msg,
    });
    return NextResponse.json(
      {
        error: msg,
        reason: 'schema_invalid' satisfies SmartInputFailureReason,
      },
      { status: 400 }
    );
  }

  let context: SmartInputPromptContext;
  try {
    context = await fetchSmartInputContext();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load workspace context.';
    logSmartInputFailure({
      reason: 'context_error',
      status: 500,
      model: configuredModel,
      message,
    });
    return NextResponse.json(
      {
        error: 'Failed to load workspace context for Smart Input.',
        reason: 'context_error' satisfies SmartInputFailureReason,
      },
      { status: 500 }
    );
  }

  try {
    const parsed = await parseSmartInputWithGemini(parsedBody.data.input, context);
    const queryEnabled = isSmartQueryEnabled();

    const intents = await Promise.all(
      parsed.intents.map(async (intent) => {
        if (intent.type !== 'query') return intent;
        if (!queryEnabled) {
          return {
            ...intent,
            type: 'unknown' as const,
            confidence: 0,
            fields: { text: parsedBody.data.input },
            missing: [],
          };
        }
        const queryRes = await executeWhitelistedQuery({
          fn: intent.fields.queryFn,
          category: intent.fields.queryCategory ?? undefined,
          habit: intent.fields.queryHabit ?? undefined,
          period: intent.fields.queryPeriod ?? undefined,
        });
        return {
          ...intent,
          fields: {
            ...intent.fields,
            queryAnswer: queryRes.answer,
          },
          missing: [],
        };
      })
    );

    return NextResponse.json({
      intents,
      todayDate: context.todayDate,
      ...(debugEnabled
        ? { debug: { model: parsed.model, rawText: parsed.rawText } }
        : {}),
    });
  } catch (err) {
    if (err instanceof SmartInputParseError) {
      logSmartInputFailure({
        reason: err.reason,
        status: err.status,
        model: err.model,
        message: err.message,
      });
      return NextResponse.json(
        {
          error: 'Smart input is unavailable right now.',
          reason: err.reason,
          ...(debugEnabled
            ? { debug: { model: err.model, rawText: err.rawText } }
            : {}),
        },
        { status: err.status }
      );
    }

    const message = err instanceof Error ? err.message : 'Unexpected Smart Input error';
    logSmartInputFailure({
      reason: 'model_error',
      status: 502,
      model: configuredModel,
      message,
    });
    return NextResponse.json(
      {
        error: 'Smart input is unavailable right now.',
        reason: 'model_error' satisfies SmartInputFailureReason,
      },
      { status: 502 }
    );
  }
}
