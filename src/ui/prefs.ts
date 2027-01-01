import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { COLOR_PAIRS, isDark, shownText } from '../domain/contrast';

const color = z.string().regex(/^#[0-9a-f]{6}$/);
/** Used until the reader picks colors. */
const OWN = { ownText: COLOR_PAIRS[0].text, ownPaper: COLOR_PAIRS[0].paper };

const shape = z.object({
  size: z.enum(['s', 'm', 'l', 'xl']).catch('m'),
  spacing: z.enum(['s', 'm', 'l']).catch('m'),
  width: z.enum(['s', 'm', 'l']).catch('m'),
  face: z.enum(['serif', 'clear']).catch('serif'),
  theme: z.enum(['system', 'light', 'dark', 'contrast', 'own']).catch('system'),
  ownText: color.catch(OWN.ownText),
  ownPaper: color.catch(OWN.ownPaper),
  showChanges: z.boolean().catch(true),
  showHints: z.boolean().catch(true),
  language: z.enum(['en', 'fil']).catch('en'),
  modelOn: z.boolean().catch(false),
  model: z.string().max(200).catch(''),
});
export type Prefs = z.infer<typeof shape>;
const KEY = 'clearread-preferences';

function load(): Prefs {
  let raw: unknown = {};
  try {
    raw = JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    // Unreadable or blocked storage: start from the standard settings.
  }
  const first = typeof navigator !== 'undefined' && /^(fil|tl)\b/.test(navigator.language) ? 'fil' : 'en';
  return shape.parse({ language: first, ...(raw && typeof raw === 'object' ? raw : {}) });
}

let current = load();
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());
window.addEventListener('storage', (event) => {
  if (event.key === KEY || event.key === null) {
    current = load();
    tell();
  }
});

export const getPrefs = () => current;
export function setPrefs(change: Partial<Prefs>) {
  current = { ...current, ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Settings still work until the page closes.
  }
  tell();
}
export const resetReading = () => setPrefs({ size: 'm', spacing: 'm', width: 'm', face: 'serif', theme: 'system', ...OWN, showChanges: true, showHints: true });
export const usePrefs = () =>
  useSyncExternalStore((listener) => { listeners.add(listener); return () => void listeners.delete(listener); }, getPrefs);

export function applyPrefs(prefs: Prefs) {
  const root = document.documentElement;
  Object.assign(root.dataset, { size: prefs.size, spacing: prefs.spacing, width: prefs.width, face: prefs.face, theme: prefs.theme });
  // The stylesheet draws everything from these two when the theme is "own".
  root.style.setProperty('--own-paper', prefs.ownPaper);
  root.style.setProperty('--own-ink', shownText(prefs.ownText, prefs.ownPaper));
  root.dataset.tone = isDark(prefs.ownPaper) ? 'dark' : 'light';
  root.lang = prefs.language;
  // The bar around the page on a phone follows the chosen background.
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(root).backgroundColor);
}
