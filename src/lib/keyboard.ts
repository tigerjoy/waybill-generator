import type { KeyboardEvent } from 'react';

/** True when a keyboard event represents pressing Enter / Return (including mobile IME). */
export function isEnterKey(e: KeyboardEvent<HTMLElement>): boolean {
  return e.key === 'Enter' || e.keyCode === 13;
}

/**
 * Move focus to the next editable text/numeric input inside `container` after
 * `current`, or blur `current` if it is the last one.
 */
export function advanceInputFocus(
  current: HTMLInputElement,
  container: HTMLElement | null,
): boolean {
  if (!container) {
    current.blur();
    return false;
  }
  const inputs = Array.from(
    container.querySelectorAll<HTMLInputElement>(
      'input:not([disabled]):not([readonly])',
    ),
  ).filter((el) => el.type !== 'date' && el.type !== 'hidden');

  const idx = inputs.indexOf(current);
  if (idx !== -1 && idx + 1 < inputs.length) {
    inputs[idx + 1].focus();
    return true;
  }
  current.blur();
  return false;
}
