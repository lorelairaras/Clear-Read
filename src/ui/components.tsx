import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, CircleSlash, Clock, FileWarning, LoaderCircle, X } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode, type Ref } from 'react';
import { isWorking } from '../domain/state';
import type { DocumentRecord, DocumentState } from '../domain/types';
import type { Loaded } from './hooks';
import { useT } from './i18n';
import { go } from './router';

export function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 32 28" aria-hidden="true"><path d="M16 6C13 3.4 8.6 2.4 3 2.6v19.6c5.6-.2 10 .8 13 3.4 3-2.6 7.4-3.6 13-3.4V2.6C23.4 2.4 19 3.4 16 6Zm0 0v19.6" /></svg>
      ClearRead
    </span>
  );
}

/*
 * The parts every page is built from. A page is a <Page> with <Section> cards inside.
 * Labels, tick boxes, folding lists, empty states and page steppers each have one version, here.
 */

/** A small lily pad and bud beside a page title. Decoration only. */
function LilyPad() {
  return (
    <svg className="lily" viewBox="0 0 168 84" aria-hidden="true">
      <path className="stem" d="M108 74C104 50 112 40 104 22" />
      <path className="petal-back" d="M104 30C88 24 84 12 86 4c10 2 17 10 18 26Zm0 0c16-6 20-18 18-26-10 2-17 10-18 26Z" />
      <path className="petal" d="M104 32C94 22 94 8 104 0c10 8 10 22 0 32Z" />
      <path className="pad" d="M4 66c0-10 27-17 58-17 20 0 38 3 49 8L66 66l52-3c2 1 2 2 2 3 0 10-27 17-58 17S4 76 4 66Z" />
      <path className="pad-vein" d="M66 66 18 60m48 6-34 11m34-11-12-15m12 15 22 12" />
      <path className="pad-far" d="M118 76c0-4 11-7 24-7s24 3 24 7-11 7-24 7-24-3-24-7Z" />
    </svg>
  );
}
export function PageTop({ title, lead, back, art = true }: { title: ReactNode; lead?: ReactNode; back?: ReactNode; art?: boolean }) {
  return (
    <header className="page-top">
      <div>{back}<h1>{title}</h1>{lead && <p className="lead">{lead}</p>}</div>
      {art && <LilyPad />}
    </header>
  );
}
export function Page({ title, lead, back, lang, className = '', children }: { title: ReactNode; lead?: ReactNode; back?: ReactNode; lang?: string; className?: string; children: ReactNode }) {
  return <div className={`frame ${className}`} lang={lang}><PageTop title={title} lead={lead} back={back} />{children}</div>;
}
/** One group of related things. On wide screens the title stands beside the content, unless the content needs the room. */
export function Section({ title, wide = false, region = false, headingRef, className = '', children }: { title?: ReactNode; wide?: boolean; region?: boolean; headingRef?: Ref<HTMLHeadingElement>; className?: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className={`section ${wide || !title ? 'wide' : ''} ${className}`} aria-labelledby={region ? id : undefined}>
      {title && <h2 id={id} ref={headingRef} tabIndex={headingRef ? -1 : undefined}>{title}</h2>}
      <div className="stack">{children}</div>
    </section>
  );
}
export function Field({ label, className = '', children }: { label: ReactNode; className?: string; children: ReactNode }) {
  return <label className={`field ${className}`}><span>{label}</span>{children}</label>;
}
/** A tick box or a round button with its words. The whole line can be pressed. */
export function Check({ children }: { children: ReactNode }) {
  return <label className="check">{children}</label>;
}
export function Fold({ title, open, className = '', children }: { title: ReactNode; open?: boolean; className?: string; children: ReactNode }) {
  return <details className={`fold ${className}`} open={open}><summary>{title}</summary><div className="stack">{children}</div></details>;
}
export function Empty({ icon, title, action, children }: { icon?: ReactNode; title?: ReactNode; action?: ReactNode; children?: ReactNode }) {
  return <div className="empty">{icon}{title}{children}{action}</div>;
}
export function Pager({ page, label, options, link }: { page: number; label: string; options: readonly string[]; link: (page: number) => string }) {
  const t = useT();
  return (
    <nav className="pager" aria-label={label}>
      {page > 1 ? <a className="button" href={link(page - 1)}><ChevronLeft aria-hidden />{t('previous')}</a> : <span />}
      <label><span className="sr-only">{t('goTo', { label })}</span><select value={page} onChange={(event) => go(link(Number(event.target.value)))}>{options.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}</select></label>
      {page < options.length ? <a className="button" href={link(page + 1)}>{t('next')}<ChevronRight aria-hidden /></a> : <span />}
    </nav>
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
  // Keyboard users must always see where they are, so the message moves up when it would cover that place.
  const [high, setHigh] = useState(false);
  const toast = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!message.text) return setHigh(false);
    const look = () => {
      const place = document.activeElement?.matches('a, button, input, select, textarea, summary, [tabindex="0"]') && document.activeElement.getBoundingClientRect();
      const size = toast.current?.offsetHeight ?? 0;
      if (place) setHigh(place.bottom > window.innerHeight - size - 32 && place.top < window.innerHeight && place.top > size + 32);
    };
    look();
    document.addEventListener('focusin', look);
    return () => document.removeEventListener('focusin', look);
  }, [message]);
  return (
    <Announce.Provider value={announce}>
      {children}
      <div className={`toast-area ${high ? 'high' : ''}`} role="status">{message.text && <p className="toast" ref={toast} key={message.id}>{message.text}</p>}</div>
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
        <div className="stack">{children}</div>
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
