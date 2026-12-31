import { useSyncExternalStore } from 'react';

/** Addresses live after "#" because GitHub Pages can only serve real files. Links can be bookmarked. */
export interface Route { name: string; id: string; query: URLSearchParams }

const decode = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};
export function parseRoute(hash: string): Route {
  const [path = '', search = ''] = hash.replace(/^#\/?/, '').split('?');
  const [name = '', id = ''] = path.split('/');
  return { name: name || 'documents', id: decode(id), query: new URLSearchParams(search) };
}
export const href = (name: string, id = '', query: Record<string, string | number | null | undefined> = {}) => {
  const params = new URLSearchParams(Object.entries(query).filter(([, value]) => value !== null && value !== undefined && value !== '').map(([key, value]) => [key, String(value)]));
  return `#/${name}${id ? `/${encodeURIComponent(id)}` : ''}${params.size ? `?${params}` : ''}`;
};

/** A page with unsaved work can ask before the address changes. */
let guard: (() => boolean) | null = null;
export const setGuard = (next: (() => boolean) | null) => { guard = next; };
let accepted = window.location.hash;
const listeners = new Set<() => void>();
window.addEventListener('hashchange', () => {
  if (window.location.hash === accepted) return;
  if (guard && !guard()) {
    history.replaceState(null, '', accepted || '#/');
    return;
  }
  guard = null;
  accepted = window.location.hash;
  listeners.forEach((listener) => listener());
});

export function go(to: string, replace = false) {
  if (replace) {
    history.replaceState(null, '', to);
    accepted = to;
    listeners.forEach((listener) => listener());
  } else window.location.hash = to;
}
export const useHash = () => useSyncExternalStore((listener) => { listeners.add(listener); return () => void listeners.delete(listener); }, () => accepted);
