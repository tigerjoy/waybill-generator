import { useEffect, useRef } from 'react';

const backHandlers: Array<() => void> = [];

/**
 * Register a callback to intercept the next browser Back navigation while
 * `active` is true (e.g. an open drawer or modal). Handlers run in LIFO order.
 */
export function useBackHandler(active: boolean, onBack: () => void): void {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!active) return;
    const handler = () => onBackRef.current();
    backHandlers.push(handler);
    return () => {
      const idx = backHandlers.lastIndexOf(handler);
      if (idx !== -1) backHandlers.splice(idx, 1);
    };
  }, [active]);
}

/** Invoke the most recently registered back handler, returning true if one ran. */
export function runTopBackHandler(): boolean {
  const top = backHandlers[backHandlers.length - 1];
  if (!top) return false;
  top();
  return true;
}
