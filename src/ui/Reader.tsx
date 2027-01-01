import { ArrowLeft, CircleCheckBig, Ellipsis, FileText, Focus, ListChecks, Printer, Settings2, Volume2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { changedRanges, definedWords, placeHints } from '../domain/hints';
import { plainSentence } from '../domain/plain';
import { segmentPages } from '../domain/segment';
import type { DocumentRecord, MarkRecord, PositionRecord, ReadingView, VersionRecord } from '../domain/types';
import { getDocument, getPosition, getVersion, listMarks, savePosition, updateDocument } from '../storage/repository';
import { documentLang, groupBlocks, PageBlocks } from './Blocks';
import { Await, Choice, Dialog, Empty, Fold, Notice, Pager, PageTop, Section, StatusBadge, useAnnounce } from './components';
import { useMedia, usePageTitle, useStored } from './hooks';
import { useT, type Key } from './i18n';
import { hasPictures, PagePicture } from './PagePicture';
import { ReadingPrefs } from './ReadingPrefs';
import { usePrefs } from './prefs';
import { go, href, type Route } from './router';
import { ToolBody, toolIcon, toolLabel, TOOLS, type Tool } from './Tools';
import { useSpeech } from './useSpeech';

/** What people need most often. On a phone these stay in view and the other tools are one press away. */
const FIRST_TOOLS: readonly Tool[] = ['details', 'ask'];

export function Reader({ route }: { route: Route }) {
  const t = useT();
  const asked = Number(route.query.get('v')) || null;
  // If another tab saves a newer text, keep showing this one, so an open note or the place is not lost.
  const open = useRef<{ id: string; version: number } | null>(null);
  const stored = useStored(async () => {
    const document = await getDocument(route.id);
    if (!document) return null;
    const wanted = asked ?? (open.current?.id === route.id ? open.current.version : document.currentVersion);
    const [version, marks, position] = await Promise.all([getVersion(route.id, wanted), listMarks(route.id), getPosition(route.id)]);
    if (version) open.current = { id: route.id, version: version.version };
    return { document, version, marks, position };
  }, `read:${route.id}:${asked}`);
  const id = route.id;
  useEffect(() => { void updateDocument(id, { lastOpenedAt: new Date().toISOString() }).catch(() => undefined); }, [id]);
  return (
    <Await value={stored}>{(data) => {
      if (!data) return <Missing title={t('missing')} body={t('missingBody')} />;
      if (!data.version) return <Missing title={t('notReadable')} body={data.document.title} badge={data.document} />;
      return <ReaderPage key={`${id}:${data.version.version}`} route={route} document={data.document} version={data.version} marks={data.marks} position={data.position} />;
    }}</Await>
  );
}

export function Missing({ title, body, badge }: { title: string; body: string; badge?: DocumentRecord }) {
  const t = useT();
  usePageTitle(title);
  return <Empty title={<h1>{title}</h1>} action={<a className="button" href={href('documents')}><ArrowLeft aria-hidden />{t('back')}</a>}><p>{body}</p>{badge && <p><StatusBadge document={badge} /></p>}</Empty>;
}

function ReaderPage({ route, document: record, version, marks, position }: { route: Route; document: DocumentRecord; version: VersionRecord; marks: MarkRecord[]; position: PositionRecord | undefined }) {
  const t = useT();
  const announce = useAnnounce();
  usePageTitle(record.title);
  const wide = useMedia('(min-width: 70rem)');
  const small = useMedia('(max-width: 40rem)');
  const segments = useMemo(() => segmentPages(version.pages), [version]);
  const total = version.pages.length;
  const isCurrent = version.version === record.currentVersion;

  // Decided once, when the document opens. Later saves must not move the reader around.
  const [opened] = useState(() => {
    const usable = position && position.version === version.version && position.page <= total ? position : null;
    const fromLink = route.query.has('page');
    return { page: fromLink ? null : (usable?.page ?? 1), segment: fromLink ? null : (usable?.segmentId ?? null), view: position?.view ?? 'compare', resumed: Boolean(!fromLink && usable && (usable.page > 1 || (usable.segmentId && usable.segmentId !== segments[0]?.id))) };
  });
  const page = Math.min(total, Math.max(1, Math.floor(Number(route.query.get('page'))) || opened.page || 1));
  const target = route.query.get('s');
  const [view, setView] = useState<ReadingView>(opened.view);
  const [picture, setPicture] = useState(false);
  const [tool, setTool] = useState<Tool | null>(null);
  const [settings, setSettings] = useState(false);
  const [more, setMore] = useState(false);
  const [focus, setFocus] = useState(false);
  const [resumed, setResumed] = useState(opened.resumed);
  const [located, setLocated] = useState<string | null>(null);
  const { speaking, start, stop } = useSpeech();
  const heading = useRef<HTMLParagraphElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const enterFocus = useRef<HTMLButtonElement>(null);
  const leaveFocus = useRef<HTMLButtonElement>(null);
  const label = t(record.hasRealPages ? 'page' : 'part');

  const pageRecord = version.pages[page - 1]!;
  const pageSegments = useMemo(() => segments.filter((segment) => segment.page === page), [segments, page]);
  const blocks = useMemo(() => groupBlocks(pageSegments), [pageSegments]);
  const plain = useMemo(() => new Map(pageSegments.map((segment) => [segment.id, plainSentence(segment, record.language)])), [pageSegments, record.language]);
  const { showChanges, showHints, language } = usePrefs();
  const defined = useMemo(() => definedWords(segments.map((segment) => segment.text)), [segments]);
  const hints = useMemo(() => (showHints ? placeHints(pageSegments.map(({ id, kind, block }) => ({ id, kind, block, text: plain.get(id)!.text })), language, defined) : new Map()), [showHints, pageSegments, plain, language, defined]);
  const changes = useMemo(() => new Map(showChanges ? pageSegments.filter(({ id }) => plain.get(id)!.status === 'reworded').map(({ id, text }) => [id, changedRanges(text, plain.get(id)!.text)] as const) : []), [showChanges, pageSegments, plain]);
  const pageMarks = useMemo(() => marks.filter((mark) => mark.version === version.version && mark.page === page), [marks, version, page]);
  const outline = useMemo(() => segments.filter((segment) => segment.kind === 'heading'), [segments]);
  const anyChange = [...plain.values()].some((sentence) => sentence.status === 'reworded');
  const link = useCallback((to: number, segment?: string) => href('read', record.id, { page: to, s: segment, v: isCurrent ? null : version.version }), [record.id, isCurrent, version.version]);

  const show = useCallback((id: string, focusIt: boolean) => {
    const element = content.current?.querySelector<HTMLElement>(`[data-segment="${CSS.escape(id)}"]`);
    if (!element) return;
    element.scrollIntoView({ block: 'center' });
    if (focusIt) { setLocated(id); element.focus({ preventScroll: true }); }
  }, []);

  // Go to the passage a link points at, or back to where reading stopped.
  const first = useRef(true);
  useEffect(() => {
    const opening = first.current;
    first.current = false;
    setLocated(null);
    if (target) { setPicture(false); requestAnimationFrame(() => show(target, true)); }
    else if (opening) { if (opened.segment) requestAnimationFrame(() => show(opened.segment!, false)); }
    else { window.scrollTo({ top: 0 }); heading.current?.focus({ preventScroll: true }); }
  }, [page, target, show, opened.segment]);

  // Remember the first passage in view.
  useEffect(() => {
    // Looking at an older text must not lose the place in the newest one.
    if (!isCurrent) return;
    let timer = 0;
    const remember = () => {
      const visible = [...(content.current?.querySelectorAll<HTMLElement>('[data-segment]') ?? [])].find((element) => element.getBoundingClientRect().bottom > 120);
      const atTop = window.scrollY < 40;
      void savePosition({ documentId: record.id, version: version.version, page, segmentId: atTop ? null : (visible?.dataset.segment ?? null), view, updatedAt: new Date().toISOString() }).catch(() => undefined);
    };
    const later = () => { window.clearTimeout(timer); timer = window.setTimeout(remember, 400); };
    const leaving = () => { if (window.document.visibilityState === 'hidden') remember(); };
    later();
    window.addEventListener('scroll', later, { passive: true });
    window.document.addEventListener('visibilitychange', leaving);
    return () => { window.clearTimeout(timer); window.removeEventListener('scroll', later); window.document.removeEventListener('visibilitychange', leaving); };
  }, [record.id, version.version, page, view, isCurrent]);

  useEffect(() => stop, [page, view, stop]);
  useEffect(() => {
    window.document.documentElement.toggleAttribute('data-focus', focus);
    if (!focus) return;
    const opener = enterFocus.current;
    leaveFocus.current?.focus();
    const leave = (event: KeyboardEvent) => { if (event.key === 'Escape' && !window.document.querySelector('dialog[open]')) setFocus(false); };
    window.addEventListener('keydown', leave);
    return () => { window.removeEventListener('keydown', leave); window.document.documentElement.removeAttribute('data-focus'); opener?.focus({ preventScroll: true }); };
  }, [focus]);

  const listen = () => {
    if (speaking) return stop();
    const parts = pageSegments.map((segment) => ({ id: segment.id, text: view === 'simplified' ? plain.get(segment.id)!.text : segment.text }));
    if (!start(parts, record.language === 'fil' ? 'fil' : 'en')) announce(t('noVoice'));
  };
  const onShow = useCallback((to: number, segment: string) => {
    if (!wide) setTool(null);
    const next = link(to, segment);
    // The same link twice does not change the address, so move there directly.
    if (window.location.hash === next) { setPicture(false); requestAnimationFrame(() => show(segment, true)); } else go(next);
  }, [wide, link, show]);

  const toolProps = { document: record, version: version.version, segments, pageSegments, marks, onShow };
  const showingPicture = picture && view === 'original' && hasPictures(record);
  const pager = <Pager page={page} label={label} link={link} options={version.pages.map((item) => t('pageOf', { label, n: item.number, total }))} />;

  return (
    <div className={`reader ${tool && wide ? 'with-tool' : ''}`}>
      <div className="reader-head">
        <PageTop art={false} title={record.title} back={<a className="back" href={href('documents')}><ArrowLeft aria-hidden />{t('back')}</a>} />
        {resumed && <p className="resumed" role="status">{t('resumed', { place: t('pageOf', { label, n: page, total }) })} <a href={link(1)} onClick={() => setResumed(false)}>{t('startOver')}</a></p>}
        {!isCurrent && <Notice actions={<a className="button" href={href('read', record.id, { v: record.currentVersion })}>{t('newest')}</a>}>{t('oldVersion', { n: version.version })}</Notice>}
        {record.warnings.map((warning) => <Notice key={warning}>{t(`warn_${warning}` as Key)}</Notice>)}
        <div className="toolbar">
          <Choice label={t('view')} hideLabel className="tabs" value={view} onChange={setView} options={(['original', 'compare', 'simplified'] as const).map((value) => ({ value, label: t(value) }))} />
          {!small && <div className="toolbar-actions">
            <button type="button" onClick={() => setSettings(true)}><Settings2 aria-hidden />{t('readingSettings')}</button>
            <button type="button" aria-pressed={Boolean(speaking)} onClick={listen}><Volume2 aria-hidden />{t(speaking ? 'stopListening' : 'listen')}</button>
            <button type="button" ref={enterFocus} onClick={() => setFocus(true)}><Focus aria-hidden />{t('focus')}</button>
            <button type="button" className="print-button" onClick={() => window.print()}><Printer aria-hidden />{t('print')}</button>
          </div>}
        </div>
        <div className="tool-tabs" role="group" aria-label={t('tools')}>
          {(small ? FIRST_TOOLS : TOOLS).map((name) => { const Icon = toolIcon[name]; return <button key={name} type="button" aria-pressed={tool === name} onClick={() => setTool(tool === name ? null : name)}><Icon aria-hidden />{t(toolLabel[name])}</button>; })}
          {small && <button type="button" aria-pressed={Boolean(speaking)} onClick={listen}><Volume2 aria-hidden />{t(speaking ? 'stopListening' : 'listen')}</button>}
          {small && <button type="button" ref={enterFocus} aria-haspopup="dialog" onClick={() => setMore(true)}><Ellipsis aria-hidden />{t('more')}</button>}
        </div>
      </div>
      {focus && <div className="focus-bar"><h1>{record.title}</h1><button type="button" ref={leaveFocus} onClick={() => setFocus(false)}><X aria-hidden />{t('leaveFocus')}</button></div>}
      <div className="reader-grid">
        <details className="outline" open={wide}><summary>{t('outline')}</summary>
          {outline.length ? <ol lang={documentLang(record)}>{outline.map((item) => <li key={item.id} className={`level-${Math.min(3, item.level)}`}><a href={link(item.page, item.id)} aria-current={item.page === page ? 'true' : undefined}>{item.text}</a></li>)}</ol> : <p className="muted">{t('noOutline')}</p>}
        </details>
        <div className="page" ref={content}>
          <div className="page-head"><p className="page-label" ref={heading} tabIndex={-1}>{t('pageOf', { label, n: page, total })}</p>
            {view === 'original' && hasPictures(record) && <button type="button" onClick={() => setPicture(!picture)}>{t(picture ? 'pageText' : 'pagePicture')}</button>}</div>
          {total > 1 && <progress className="progress" max={total} value={page} aria-hidden="true" />}
          {pageRecord.status === 'uncertain' && <Notice tone="warn" actions={<a className="button" href={href('review', record.id, { page })}>{t('review')}</a>}>{t('uncertainPage')}</Notice>}
          {pageRecord.status === 'unread' && <Notice tone="warn" actions={<a className="button" href={href('review', record.id, { page })}>{t('review')}</a>}>{t('unreadPage')}</Notice>}
          {pageRecord.status === 'read' && pageRecord.method === 'ocr' && <p className="muted">{t('fromPicture')} <a href={href('review', record.id, { page })}>{t('review')}</a></p>}
          {!showingPicture && hasPictures(record) && pageRecord.method !== 'corrected' && blocks.some((block) => block.kind === 'row') && <Notice actions={<button type="button" onClick={() => { setView('original'); setPicture(true); }}>{t('seePicture')}</button>}>{t('tableNote')}</Notice>}
          {pageRecord.status === 'blank' && <p className="muted">{t('blankPage')}</p>}
          {view !== 'original' && blocks.length > 0 && (
            <div className="simple-note">
              <p>{t(anyChange ? 'simplifiedNote' : hints.size ? 'noSimplerHere' : 'nothingChanged')}</p>
              {((anyChange && showChanges) || hints.size > 0) && <Fold title={t('marksHelp')}>{anyChange && showChanges && <p>{t('changesLegend')}</p>}{hints.size > 0 && <p>{t('hintsLegend')}</p>}</Fold>}
            </div>
          )}
          {view === 'compare' && <div className="compare-head" aria-hidden="true"><span>{t('original')}</span><span>{t('simplified')}</span></div>}
          {showingPicture ? <PagePicture document={record} page={page} />
            : <div className="blocks"><PageBlocks blocks={blocks} document={record} version={version.version} view={view} plain={plain} hints={hints} changes={changes} marks={pageMarks} speaking={speaking} located={located} /></div>}
          {pager}
          {page === total && blocks.length > 0 && (
            <Section wide className="the-end" title={t('endTitle')}>
              <p>{t('endBody')}</p>
              <div className="actions">
                <button type="button" onClick={() => setTool('details')}><ListChecks aria-hidden />{t('endDetails')}</button>
                <button type="button" onClick={() => setTool('practice')}><CircleCheckBig aria-hidden />{t('endPractice')}</button>
                <a className="button" href={href('documents')}><FileText aria-hidden />{t('endNext')}</a>
              </div>
            </Section>
          )}
        </div>
        {tool && wide && <aside className="tool" aria-label={t(toolLabel[tool])}><header><h2>{t(toolLabel[tool])}</h2><button type="button" className="icon" aria-label={t('close')} onClick={() => setTool(null)}><X aria-hidden /></button></header><ToolBody key={tool} tool={tool} {...toolProps} /></aside>}
      </div>
      {tool && !wide && <Dialog title={t(toolLabel[tool])} onClose={() => setTool(null)}><ToolBody key={tool} tool={tool} {...toolProps} /></Dialog>}
      {more && (
        <Dialog title={t('more')} onClose={() => setMore(false)}>
          <ul className="menu">
            {TOOLS.filter((name) => !FIRST_TOOLS.includes(name)).map((name) => { const Icon = toolIcon[name]; return <li key={name}><button type="button" onClick={() => { setMore(false); setTool(name); }}><Icon aria-hidden />{t(toolLabel[name])}<small>{t(`about_${name}` as Key)}</small></button></li>; })}
            <li><button type="button" onClick={() => { setMore(false); setSettings(true); }}><Settings2 aria-hidden />{t('readingSettings')}<small>{t('about_settings')}</small></button></li>
            <li><button type="button" onClick={() => { setMore(false); setFocus(true); }}><Focus aria-hidden />{t('focus')}<small>{t('about_focus')}</small></button></li>
          </ul>
        </Dialog>
      )}
      {settings && <Dialog title={t('readingSettings')} onClose={() => setSettings(false)}><ReadingPrefs /><div className="actions"><button type="button" className="primary" onClick={() => setSettings(false)}>{t('done')}</button></div></Dialog>}
    </div>
  );
}
