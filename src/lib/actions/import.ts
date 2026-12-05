'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getAuthenticatedUser } from '@/lib/supabase/dev-auth';
import {
  executeAccountImport,
  type ImportDbClient,
  type ImportResultData,
} from '@/lib/import/engine';
import type { ActionResponse } from '@/types/action.types';

const activeImportsByUser = new Set<string>();

export async function importAccountData(
  rawJson: string,
  options: { dryRun?: boolean } = {}
): Promise<ActionResponse<ImportResultData>> {
  const supabase = await createClient();
  const { user } = await getAuthenticatedUser(supabase);

  if (!user) {
    return {
      success: false,
      error: 'You must be signed in to import data.',
    };
  }

  const userId = user.id;
  if (!options.dryRun && activeImportsByUser.has(userId)) {
    return {
      success: false,
      error: 'An import is already in progress. Please wait for it to finish.',
    };
  }

  if (!options.dryRun) {
    activeImportsByUser.add(userId);
  }

  try {
    const result = await executeAccountImport(
      supabase as unknown as ImportDbClient,
      userId,
      rawJson,
      options
    );

    if (result.success && !options.dryRun && (result.data?.totalToAdd ?? 0) > 0) {
      const paths = [
        '/dashboard',
        '/tasks',
        '/projects',
        '/assignments',
        '/habits',
        '/finances',
        '/notes',
        '/settings',
      ];
      for (const path of paths) {
        revalidatePath(path);
      }
    }

    return result;
  } finally {
    if (!options.dryRun) {
      activeImportsByUser.delete(userId);
    }
  }
}
