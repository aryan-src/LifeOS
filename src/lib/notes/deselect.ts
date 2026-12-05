export interface PointerTargetLike {
  closest?: (selector: string) => unknown;
}

export interface StageContainerLike {
  contains: (target: never) => boolean;
}

export const DESELECT_PROTECTED_SELECTOR = [
  '[data-note-pane]',
  '[data-note-card]',
  '[data-keep-selection]',
  '[role="dialog"]',
  '[role="alertdialog"]',
  '[role="listbox"]',
  '[role="menu"]',
  '[data-sonner-toast]',
  'button',
  'a',
  'input',
  'textarea',
  'select',
  '[contenteditable="true"]',
].join(', ');

/**
 * Determines whether a `pointerdown` event should deselect the active note.
 * - Decided strictly on `pointerdown` so text-selection drags starting inside
 *   the editor and ending outside never deselect.
 * - Protects the editor pane, note cards, interactive controls, autocomplete
 *   dropdowns, toasts, dialogs, and anything outside the notes stage (sidebar,
 *   header, floating dock, smart input bar, portals).
 */
export function shouldDeselectOnPointerDown(
  target: PointerTargetLike | null | undefined,
  stageElement: StageContainerLike | null | undefined,
  isMobileViewport = false
): boolean {
  if (isMobileViewport) return false;
  if (!target || typeof target.closest !== 'function') return false;

  // Anything outside the notes stage (header, sidebar, dock, portals) keeps selection.
  if (stageElement && !stageElement.contains(target as never)) {
    return false;
  }

  // Any press starting inside the editor pane, a note card, or interactive/floating UI keeps selection.
  if (target.closest(DESELECT_PROTECTED_SELECTOR)) {
    return false;
  }

  return true;
}

/**
 * Flushes any pending autosave (or discards an empty unsaved draft) before
 * clearing selection so typed text is never lost on click-outside deselect.
 */
export async function flushAndDeselect(options: {
  hasActiveSelection: boolean;
  flushCurrent: () => Promise<void>;
  clearSelection: () => void;
}): Promise<boolean> {
  if (!options.hasActiveSelection) return false;
  await options.flushCurrent();
  options.clearSelection();
  return true;
}
