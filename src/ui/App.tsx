import { Bookmark, CircleHelp, FileText, PenLine, Settings2 } from 'lucide-react';
import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { recoverInterrupted } from '../import/pipeline';
import { AnnounceProvider, Empty, Logo } from './components';
import { Documents } from './Documents';
import { Help } from './Help';
import { useOnline } from './hooks';
import { LanguageContext, translator, useT } from './i18n';
import { applyPrefs, usePrefs } from './prefs';
import { Reader } from './Reader';
import { Review } from './Review';
import { href, parseRoute, useHash } from './router';
import { Saved } from './Saved';
import { Settings } from './Settings';

const Licenses = lazy(() => import('./Licenses'));
const Writing = lazy(() => import('./Writing'));
const Research = lazy(() => import('./Research').then((module) => ({ default: module.Research })));

class ErrorBoundary extends Component<{ children: ReactNode; message: string; action: string }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() {
    if (!this.state.failed) return this.props.children;
    return <div role="alert"><Empty action={<button type="button" onClick={() => window.location.reload()}>{this.props.action}</button>}><p>{this.props.message}</p></Empty></div>;
  }
}

function Shell() {
  const t = useT();
  const hash = useHash();
  const route = useMemo(() => parseRoute(hash), [hash]);
  const online = useOnline();
  const [update, setUpdate] = useState<ServiceWorker | null>(null);
  const main = useRef<HTMLElement>(null);
  const screen = `${route.name}/${route.id}`;
  const last = useRef(screen);

  useEffect(() => { void recoverInterrupted().catch(() => undefined); }, []);
  useEffect(() => {
    if (last.current === screen) return;
    last.current = screen;
    window.scrollTo({ top: 0 });
    main.current?.focus({ preventScroll: true });
  }, [screen]);
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).then((registration) => {
      const watch = () => {
        const worker = registration.installing;
        worker?.addEventListener('statechange', () => { if (worker.state === 'installed' && navigator.serviceWorker.controller) setUpdate(worker); });
      };
      if (registration.waiting && navigator.serviceWorker.controller) setUpdate(registration.waiting);
      registration.addEventListener('updatefound', watch);
    }).catch(() => undefined);
  }, []);
  const applyUpdate = () => {
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
    update?.postMessage('activate');
  };

  const links = [['documents', FileText], ['saved', Bookmark], ['write', PenLine], ['settings', Settings2], ['help', CircleHelp]] as const;
  const active = route.name === 'read' || route.name === 'review' ? 'documents' : route.name;
  const body = () => {
    switch (route.name) {
      case 'read': return <Reader route={route} />;
      case 'review': return <Review route={route} />;
      case 'saved': return <Saved />;
      case 'settings': return <Settings />;
      case 'help': return <Help />;
      case 'research': return <Suspense fallback={<p role="status">{t('loading')}</p>}><Research /></Suspense>;
      case 'licenses': return <Suspense fallback={<p role="status">{t('loading')}</p>}><Licenses /></Suspense>;
      case 'write': return <Suspense fallback={<p role="status">{t('loading')}</p>}><Writing /></Suspense>;
      default: return <Documents />;
    }
  };
  return (
    <>
      <button type="button" className="skip" onClick={() => main.current?.focus()}>{t('skip')}</button>
      <header className="app-head">
        <a href={href('documents')} className="home"><Logo /></a>
        <nav aria-label={t('nav')}>{links.map(([name, Icon]) => <a key={name} href={href(name)} aria-current={active === name ? 'page' : undefined}><Icon aria-hidden /><span>{t(name === 'write' ? 'writeNav' : name)}</span></a>)}</nav>
      </header>
      {!online && <p className="strip" role="status">{t('offline')}</p>}
      {update && <div className="strip" role="status"><p>{t('updateReady')}</p><button type="button" onClick={applyUpdate}>{t('updateNow')}</button></div>}
      <main id="main" ref={main} tabIndex={-1} className={`screen-${route.name}`}><ErrorBoundary key={screen} message={t('err_unexpected')} action={t('updateNow')}>{body()}</ErrorBoundary></main>
    </>
  );
}

export function App() {
  const prefs = usePrefs();
  useEffect(() => applyPrefs(prefs), [prefs]);
  const language = useMemo(() => ({ t: translator(prefs.language), language: prefs.language }), [prefs.language]);
  return <LanguageContext.Provider value={language}><AnnounceProvider><Shell /></AnnounceProvider></LanguageContext.Provider>;
}
