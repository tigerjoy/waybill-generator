import { useState } from 'react';

export const UI_MODES = ['tabular', 'present'] as const;
export type UiMode = (typeof UI_MODES)[number];

const UI_MODE_KEY = 'joymaa_ui_mode';
const DEFAULT_UI_MODE: UiMode = 'tabular';

/** Read the saved UI view preference, defaulting to tabular mode. */
export function loadUiMode(): UiMode {
  try {
    const saved = localStorage.getItem(UI_MODE_KEY);
    return saved === 'present' || saved === 'tabular' ? saved : DEFAULT_UI_MODE;
  } catch {
    return DEFAULT_UI_MODE;
  }
}

/** Save the user's chosen UI view preference across sessions. */
export function persistUiMode(mode: UiMode): void {
  try {
    localStorage.setItem(UI_MODE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

/** React state wrapper around the persisted UI mode preference. */
export function useUiMode(): {
  uiMode: UiMode;
  setUiMode: (next: UiMode) => void;
} {
  const [uiMode, setUiModeState] = useState<UiMode>(loadUiMode);

  const setUiMode = (next: UiMode) => {
    persistUiMode(next);
    setUiModeState(next);
  };

  return { uiMode, setUiMode };
}
