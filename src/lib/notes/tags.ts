/**
 * Tag normalization, editing, and autocomplete helpers for inline Notes.
 */

export function normalizeTag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .slice(0, 50);
}

export function normalizeTagList(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: string[] = [];

  for (const item of input) {
    if (typeof item !== 'string') continue;
    const normalized = normalizeTag(item);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    out.push(normalized);
  }
  return out;
}

export function addTagToList(
  existing: string[],
  rawInput: string
): { nextTags: string[]; added: string[] } {
  const parts = rawInput
    .split(',')
    .map((part) => normalizeTag(part))
    .filter(Boolean);

  if (parts.length === 0) {
    return { nextTags: existing, added: [] };
  }

  const seen = new Set(existing.map((t) => normalizeTag(t)));
  const nextTags = [...existing];
  const added: string[] = [];

  for (const part of parts) {
    if (!seen.has(part)) {
      seen.add(part);
      nextTags.push(part);
      added.push(part);
    }
  }

  return { nextTags, added };
}

export function removeLastTagOnBackspace(
  existing: string[],
  inputValue: string
): { nextTags: string[]; removed: string | null } {
  if (inputValue.length > 0 || existing.length === 0) {
    return { nextTags: existing, removed: null };
  }
  const removed = existing[existing.length - 1] ?? null;
  return {
    nextTags: existing.slice(0, -1),
    removed,
  };
}

export function filterTagSuggestions(
  query: string,
  availableTags: string[],
  selectedTags: string[],
  limit = 6
): string[] {
  const normalizedQuery = normalizeTag(query);
  const selectedSet = new Set(selectedTags.map((t) => normalizeTag(t)));

  const candidates = normalizeTagList(availableTags).filter(
    (tag) => !selectedSet.has(tag)
  );

  if (!normalizedQuery) {
    return candidates.slice(0, limit);
  }

  return candidates
    .filter((tag) => tag.includes(normalizedQuery))
    .sort((a, b) => {
      const aStarts = a.startsWith(normalizedQuery) ? 0 : 1;
      const bStarts = b.startsWith(normalizedQuery) ? 0 : 1;
      if (aStarts !== bStarts) return aStarts - bStarts;
      return a.localeCompare(b);
    })
    .slice(0, limit);
}
