import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { detectLanguage } from '../domain/language';
import type { DocumentRecord, PageRecord, VersionRecord } from '../domain/types';
import { addVersion, getDocument, getFile, listVersions } from '../storage/repository';
import { Await, Notice, StatusBadge, useAnnounce } from './components';
import { saveFile, usePageTitle, useStored } from './hooks';
import { useT, type Key } from './i18n';
import { hasPictures, PagePicture } from './PagePicture';
import { Missing } from './Reader';
import { go, href, setGuard, type Route } from './router';

export function Review({ route }: { route: Route }) {
  const t = useT();
  const stored = useStored(async () => {
    const [document, versions] = await Promise.all([getDocument(route.id), listVersions(route.id)]);
    return { document, versions };
  }, `review:${route.id}`);
  return <Await value={stored}>{({ document, versions }) => {
    if (!document) return <Missing title={t('missing')} body={t('missingBody')} />;
    const newest = versions.find((version) => version.version === document.currentVersion);
    if (!newest) return <Missing title={t('notReadable')} body={document.title} badge={document} />;
    return <ReviewPage document={document} versions={versions} newest={newest} asked={Number(route.query.get('page')) || 0} />;
  }}</Await>;
}

function ReviewPage({ document, versions, newest, asked }: { document: DocumentRecord; versions: VersionRecord[]; newest: VersionRecord; asked: number }) {
  const t = useT();
  usePageTitle(t('reviewPageTitle'));
  const firstProblem = newest.pages.find((page) => page.status === 'uncertain' || page.status === 'unread')?.number ?? 1;
  const number = Math.min(newest.pages.length, Math.max(1, asked || firstProblem));
  const label = t(document.hasRealPages ? 'page' : 'part');
  const link = (page: number) => href('review', document.id, { page });
  return (
    <div className="review">
      <a className="back" href={href('read', document.id, { page: number })}><ArrowLeft aria-hidden />{t('open')}: {document.title}</a>
      <h1>{t('reviewPageTitle')}</h1>
      <p className="lead">{t('reviewLead')}</p>
      <p><StatusBadge document={document} /></p>
      <nav className="pager" aria-label={label}>
        {number > 1 ? <a className="button" href={link(number - 1)}><ChevronLeft aria-hidden />{t('previous')}</a> : <span />}
        <label><span className="sr-only">{t('goTo', { label })}</span><select value={number} onChange={(event) => go(link(Number(event.target.value)))}>{newest.pages.map((page) => <option key={page.number} value={page.number}>{t('pageOf', { label, n: page.number, total: newest.pages.length })} · {t(`s_${page.status}`)}</option>)}</select></label>
        {number < newest.pages.length ? <a className="button" href={link(number + 1)}>{t('next')}<ChevronRight aria-hidden /></a> : <span />}
      </nav>
      <PageEditor key={number} document={document} version={newest} page={newest.pages[number - 1]!} label={label} />
      <details className="versions"><summary>{t('versions')} ({versions.length})</summary>
        <ol>{[...versions].reverse().map((version) => <li key={version.version}><a href={href('read', document.id, { v: version.version === document.currentVersion ? null : version.version })}>{t('versionN', { n: version.version })}</a>{version.version === document.currentVersion && ` (${t('current')})`} <span className="muted">{t(`r_${version.reason}`)} · {new Date(version.createdAt).toLocaleString()}</span></li>)}</ol>
      </details>
    </div>
  );
}

function PageEditor({ document, version, page, label }: { document: DocumentRecord; version: VersionRecord; page: PageRecord; label: string }) {
  const t = useT();
  const announce = useAnnounce();
  // The version this edit started from. If another tab saves first, saving here is refused.
  const [base, setBase] = useState({ version: version.version, text: page.text });
  const [text, setText] = useState(page.text);
  const [error, setError] = useState<Key | null>(null);
  const [saving, setSaving] = useState(false);
  const dirty = text !== base.text;
  useEffect(() => {
    if (!dirty) { setBase({ version: version.version, text: page.text }); setText(page.text); }
    // Only follow the stored text while there is nothing unsaved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version.version, page.text]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    setGuard(() => window.confirm(t('unsaved')));
    return () => { window.removeEventListener('beforeunload', warn); setGuard(null); };
  }, [dirty, t]);
  const save = async () => {
    setSaving(true);
    const clean = text.replace(/\r\n?/g, '\n').trimEnd();
    const pages = version.pages.map((item): PageRecord => item.number === page.number ? { ...item, text: clean, status: clean.trim() ? 'read' : 'blank', method: 'corrected', uncertainWords: [] } : item);
    const result = await addVersion(document.id, { reason: 'corrected', note: `${page.number}`, pages, basedOn: base.version, document: { language: detectLanguage(pages.map((item) => item.text).join('\n').slice(0, 20_000)) } }).catch(() => 'failed' as const);
    setSaving(false);
    if (result === 'saved') {
      setBase({ version: base.version + 1, text: clean });
      setText(clean);
      setError(null);
      announce(t('correctionSaved', { n: base.version + 1 }));
    } else setError(result === 'failed' ? 'err_storage-full' : 'correctionConflict');
  };
  const flagged = page.status === 'uncertain' || page.status === 'unread';
  return (
    <div className="review-grid">
      <section aria-labelledby="review-original"><h2 id="review-original">{t('original')}</h2>
        {hasPictures(document) ? <PagePicture document={document} page={page.number} />
          : <><p>{t('noOriginalPicture')}</p><button type="button" onClick={async () => { const blob = await getFile(document.id); if (blob) saveFile(document.fileName, blob); }}>{t('getOriginal')}</button></>}
      </section>
      <section aria-labelledby="review-text"><h2 id="review-text">{t('extractedText')}</h2>
        {page.status === 'unread' && <Notice tone="warn">{t('unreadPage')}</Notice>}
        {page.uncertainWords.length > 0 && <Notice tone="warn" title={t('uncertainWords')}><ul className="words">{page.uncertainWords.map((word) => <li key={word}><mark>{word}</mark></li>)}</ul></Notice>}
        <label className="field"><span>{t('textEditor', { label, n: page.number })}</span><textarea rows={16} readOnly={saving} value={text} aria-describedby="editor-help" onChange={(event) => { setText(event.target.value); setError(null); }} /></label>
        <p id="editor-help" className="muted">{t('editorHelp')}</p>
        <div role="alert">{error && <Notice tone="warn">{t(error)}</Notice>}</div>
        <div className="actions"><button type="button" className="primary" disabled={saving || (!dirty && !flagged)} onClick={() => void save()}>{t(dirty || !flagged ? 'saveCorrection' : 'markCorrect')}</button></div>
        <p className="muted">{t('saveNote')}</p>
      </section>
    </div>
  );
}
