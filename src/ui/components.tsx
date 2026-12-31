import { AlertTriangle, CheckCircle2, CircleSlash, Clock, FileWarning, LoaderCircle, X } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { isWorking } from '../domain/state';
import type { DocumentRecord, DocumentState } from '../domain/types';
import type { Loaded } from './hooks';
import { useT } from './i18n';

export function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 32 28" aria-hidden="true"><path d="M16 6C13 3.4 8.6 2.4 3 2.6v19.6c5.6-.2 10 .8 13 3.4 3-2.6 7.4-3.6 13-3.4V2.6C23.4 2.4 19 3.4 16 6Zm0 0v19.6" /></svg>
      ClearRead
    </span>
  );
}

const Announce = createContext<(message: string) => void>(() => undefined);
export const useAnnounce = () => useContext(Announce);
/** One message at a time, read aloud by screen readers and shown long enough to read. */
export function AnnounceProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState({ text: '', id: 0 });
  const announce = useCallback((text: string) => setMessage((old) => ({ text, id: old.id + 1 })), []);
  useEffect(() => {
    if (!message.text) return;
    const timer = setTimeout(() => setMessage((old) => (old.id === message.id ? { text: '', id: old.id } : old)), 4500);
    return () => clearTimeout(timer);
  }, [message]);
  return (
    <Announce.Provider value={announce}>
      {children}
      <div className="toast-area" role="status">{message.text && <p className="toast" key={message.id}>{message.text}</p>}</div>
    </Announce.Provider>
  );
}

/** Uses the browser's own dialog, which keeps focus inside, closes with Escape and returns focus. */
export function Dialog({ title, onClose, children, wide = false, unsaved = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; unsaved?: boolean }) {
  const t = useT();
  // Escape, the backdrop and the close button are easy to hit by accident, so typed text is asked about.
  const leave = () => { if (!unsaved || window.confirm(t('discard'))) onClose(); };
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return () => {
      dialog.close();
      // The control that opened this may be gone, for example after a delete.
      if (opener?.isConnected) opener.focus();
      else document.getElementById('main')?.focus();
    };
  }, []);
  return (
    // Clicking the backdrop is an extra. The close button and Escape do the same job.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <dialog ref={ref} aria-labelledby={id} className={wide ? 'wide' : ''} onCancel={(event) => { if (event.target === ref.current) { event.preventDefault(); leave(); } }}
      onMouseDown={(event) => { if (event.target === ref.current) leave(); }}>
      <div className="dialog-body">
        <header><h2 id={id}>{title}</h2><button type="button" className="icon" onClick={leave} aria-label={t('close')}><X aria-hidden /></button></header>
        {children}
      </div>
    </dialog>
  );
}

export function Confirm({ title, body, action, onConfirm, onClose }: { title: string; body: string; action: string; onConfirm: () => void; onClose: () => void }) {
  const t = useT();
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{body}</p>
      <div className="actions"><button type="button" onClick={onClose}>{t('cancel')}</button><button type="button" className="danger" onClick={onConfirm}>{action}</button></div>
    </Dialog>
  );
}

/** A set of choices where exactly one is on. Native radio buttons, so arrow keys work. */
export function Choice<T extends string>({ label, value, options, onChange, hideLabel = false, className = '' }: {
  label: string; value: T; options: readonly { value: T; label: string; show?: ReactNode }[]; onChange: (value: T) => void; hideLabel?: boolean; className?: string;
}) {
  const name = useId();
  return (
    <fieldset className={`choice ${className}`}>
      <legend className={hideLabel ? 'sr-only' : ''}>{label}</legend>
      <div>
        {options.map((option) => (
          <label key={option.value}>
            <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} />
            <span>{option.show ? <><span aria-hidden>{option.show}</span><span className="sr-only">{option.label}</span></> : option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const ICONS: Record<DocumentState, typeof Clock> = {
  queued: Clock, extracting: LoaderCircle, ocr: LoaderCircle, ready: CheckCircle2, needs_review: AlertTriangle, failed: FileWarning, cancelled: CircleSlash,
};
export function StatusBadge({ document }: { document: DocumentRecord }) {
  const t = useT();
  const Icon = ICONS[document.state];
  const working = isWorking(document.state);
  return (
    <span className={`badge ${document.state}`}>
      <Icon aria-hidden className={working && document.state !== 'queued' ? 'spin' : ''} />{t(`state_${document.state}`)}
      {working && document.progress && <span className="muted"> {t('progressPages', document.progress)}</span>}
    </span>
  );
}

export function Notice({ tone = 'info', title, children, actions }: { tone?: 'info' | 'warn'; title?: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className={`notice ${tone}`}>
      {tone === 'warn' && <AlertTriangle aria-hidden />}
      <div>{title && <p className="notice-title">{title}</p>}{children && <div>{children}</div>}{actions && <div className="actions">{actions}</div>}</div>
    </div>
  );
}

export function Await<T>({ value, children }: { value: Loaded<T>; children: (data: T) => ReactNode }) {
  const t = useT();
  if (value.status === 'loading') return <p className="muted" role="status">{t('loading')}</p>;
  if (value.status === 'failed') {
    return <div role="alert"><Notice tone="warn" title={t('loadFailed')} actions={<button type="button" onClick={value.retry}>{t('tryAgain')}</button>}>{t('loadFailedHelp')}</Notice></div>;
  }
  return <>{children(value.data)}</>;
}
