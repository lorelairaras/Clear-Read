import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { subscribe } from '../storage/repository';

export type Loaded<T> = { status: 'loading' } | { status: 'failed'; retry: () => void } | { status: 'ready'; data: T };

/**
 * Loads stored data and reloads it when any tab changes it. A failed load stays "failed" and is
 * never turned into an empty list, because "no documents" and "could not open" are different.
 */
export function useStored<T>(load: () => Promise<T>, key: string): Loaded<T> {
  const [state, setState] = useState<{ key: string; result: Loaded<T> }>({ key, result: { status: 'loading' } });
  const latest = useRef(load);
  latest.current = load;
  const run = useRef(0);
  const refresh = useCallback(() => {
    const mine = ++run.current;
    latest.current().then(
      (data) => { if (mine === run.current) setState({ key, result: { status: 'ready', data } }); },
      () => { if (mine === run.current) setState({ key, result: { status: 'failed', retry: refresh } }); },
    );
  }, [key]);
  useEffect(() => {
    refresh();
    const stop = subscribe(refresh);
    return () => { stop(); run.current += 1; };
  }, [refresh]);
  return state.key === key ? state.result : { status: 'loading' };
}

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (listener) => { const media = window.matchMedia(query); media.addEventListener('change', listener); return () => media.removeEventListener('change', listener); },
    () => window.matchMedia(query).matches,
  );
}

export function useOnline(): boolean {
  return useSyncExternalStore(
    (listener) => { window.addEventListener('online', listener); window.addEventListener('offline', listener); return () => { window.removeEventListener('online', listener); window.removeEventListener('offline', listener); }; },
    () => navigator.onLine,
  );
}

export function usePageTitle(title: string) {
  useEffect(() => { document.title = title ? `${title} · ClearRead` : 'ClearRead'; }, [title]);
}

export function saveFile(name: string, content: Blob | string, type = 'text/plain') {
  const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name.replace(/[\\/:*?"<>|]+/g, '-');
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
