import { BookOpen, ClipboardPaste, EllipsisVertical, FileText, Image, Lock, Plus, RotateCw, Search, Star } from 'lucide-react';
import { useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { fold } from '../domain/ask';
import { isWorking } from '../domain/state';
import type { DocumentRecord } from '../domain/types';
import { addFile, cancelProcessing, processDocument, removeDocument } from '../import/pipeline';
import { ACCEPT, ImportError, MAX_PASTE_CHARS, type ImportErrorCode } from '../import/validate';
import { getFile, listDocuments, listPositions, updateDocument } from '../storage/repository';
import { Await, Confirm, Dialog, Empty, Field, Notice, Page, Section, StatusBadge, useAnnounce } from './components';
import { exportDocument } from './exportDocument';
import { saveFile, usePageTitle, useStored } from './hooks';
import { useT, type Key } from './i18n';
import { Pond } from './Pond';
import { href } from './router';

const errorKey = (code: string) => `err_${code}` as Key;
interface Problem { name: string; code: ImportErrorCode }

const SAMPLES = [
  { file: 'community-library-membership-guide.md', label: 'sampleLibrary' },
  { file: 'gabay-sa-tulong-sa-pag-aaral.md', label: 'sampleFilipino' },
  { file: 'workshop-instructions-scan.png', label: 'sampleScan' },
] as const;
const SAMPLE_TITLES: Record<string, string> = {
  'community-library-membership-guide.md': 'Community Library Membership Guide', 'gabay-sa-tulong-sa-pag-aaral.md': 'Gabay sa Pagkuha ng Tulong sa Pag-aaral', 'workshop-instructions-scan.png': 'Workshop Instructions',
};

export function Documents() {
  const t = useT();
  usePageTitle(t('documents'));
  const stored = useStored(async () => {
    const [documents, positions] = await Promise.all([listDocuments(), listPositions()]);
    return { documents, positions };
  }, 'library');
  return <Await value={stored}>{({ documents, positions }) => <Library documents={documents} lastRead={positions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map((p) => ({ id: p.documentId, page: p.page }))} />}</Await>;
}

function Library({ documents, lastRead }: { documents: DocumentRecord[]; lastRead: { id: string; page: number }[] }) {
  const t = useT();
  const announce = useAnnounce();
  const input = useRef<HTMLInputElement>(null);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [busy, setBusy] = useState(false);
  const [pasting, setPasting] = useState(false);
  /** The document added last, so that it can be opened without looking for it. */
  const [fresh, setFresh] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [show, setShow] = useState<'all' | 'favorites' | 'review' | 'archived'>('all');
  const [sort, setSort] = useState<'recent' | 'opened' | 'title'>('recent');
  const [tag, setTag] = useState('');

  const addAll = async (files: { file: File; sample?: boolean; title?: string }[]) => {
    setBusy(true);
    const failed: Problem[] = [];
    void navigator.storage?.persist?.().catch(() => false);
    for (const { file, ...options } of files) {
      try {
        const { id, duplicate } = await addFile(file, options);
        setFresh(id);
        announce(t(duplicate ? 'duplicate' : 'added', { name: options.title ?? file.name }));
      } catch (error) {
        failed.push({ name: file.name, code: error instanceof ImportError ? error.code : 'unexpected' });
      }
    }
    setProblems(failed);
    setBusy(false);
  };
  const addSample = async (name: string) => {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}samples/${name}`);
      if (!response.ok) throw new Error('missing');
      await addAll([{ file: new File([await response.blob()], name), sample: true, title: SAMPLE_TITLES[name] }]);
    } catch {
      setProblems([{ name: SAMPLE_TITLES[name]!, code: 'unexpected' }]);
    }
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length) void addAll([...event.dataTransfer.files].map((file) => ({ file })));
  };

  const tags = useMemo(() => [...new Set(documents.flatMap((document) => document.tags))].sort((a, b) => a.localeCompare(b)), [documents]);
  const active = tags.includes(tag) ? tag : '';
  const visible = useMemo(() => {
    const wanted = fold(query.trim());
    const list = documents.filter((document) =>
      (show === 'archived' ? document.archived : !document.archived) &&
      (show !== 'favorites' || document.favorite) && (show !== 'review' || document.state === 'needs_review') &&
      (!active || document.tags.includes(active)) && (!wanted || fold(`${document.title} ${document.tags.join(' ')}`).includes(wanted)));
    if (sort === 'title') list.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'opened') list.sort((a, b) => (b.lastOpenedAt ?? '').localeCompare(a.lastOpenedAt ?? ''));
    return list;
  }, [documents, query, show, sort, active]);
  const review = visible.filter((document) => document.state === 'needs_review');
  const next = lastRead.map((place) => ({ place, document: documents.find((document) => document.id === place.id && document.currentVersion > 0 && !document.archived) })).find((entry) => entry.document);
  const selected = documents.find((document) => document.id === open);
  const added = documents.find((document) => document.id === fresh && document.currentVersion > 0 && !isWorking(document.state) && !document.archived);
  /** With a few documents, a list is quicker to read than to search. */
  const searchable = documents.length > 3 || tags.length > 0 || documents.some((document) => document.archived);
  const filtered = query || show !== 'all' || active;

  const adder = (
    <div className="actions">
      <button type="button" className="primary" disabled={busy} onClick={() => input.current?.click()}><Plus aria-hidden />{t('add')}</button>
      <button type="button" onClick={() => setPasting(true)}><ClipboardPaste aria-hidden />{t('paste')}</button>
      <input ref={input} type="file" multiple accept={ACCEPT} className="sr-only" tabIndex={-1} aria-label={t('add')} onChange={(event) => { const files = [...(event.target.files ?? [])]; event.target.value = ''; if (files.length) void addAll(files.map((file) => ({ file }))); }} />
    </div>
  );

  return (
    // Dropping files is an extra. The buttons do the same job.
    <div className={`library ${dragging ? 'dragging' : ''}`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={(event) => { if (event.currentTarget === event.target) setDragging(false); }} onDrop={drop}>
      {documents.length === 0 ? (
        <div className="frame">
          <div className="welcome">
            <div className="stack">
              <h1>{t('emptyTitle')}</h1>
              <p className="lead">{t('emptyBody')}</p>
              {adder}
              <p className="muted">{t('formats')} <span className="pointer-only">{t('dropHere')}</span></p>
              <p className="private"><Lock aria-hidden />{t('privacyLine')}</p>
              <Failures problems={problems} />
            </div>
            <Pond />
          </div>
          <Samples onAdd={addSample} />
        </div>
      ) : (
        <Page title={t('documents')} lead={t('libraryLead')}>
          {adder}
          <Failures problems={problems} />
          <div role="status">{added && <a className="continue" href={href('read', added.id)}><BookOpen aria-hidden /><span><small>{t('readyToRead')}</small><strong>{added.title}</strong></span><span className="button primary">{t('readNow')}</span></a>}</div>
          {next && !filtered && next.document!.id !== added?.id && (
            <a className="continue" href={href('read', next.document!.id)}><BookOpen aria-hidden /><span><small>{t('continueReading')}</small><strong>{next.document!.title}</strong></span>
              <span className="muted">{t('pageOf', { label: t(next.document!.hasRealPages ? 'page' : 'part'), n: Math.min(next.place.page, next.document!.pageCount), total: next.document!.pageCount })}</span></a>
          )}
          {searchable && <search className="filters">
            <Field className="grow" label={t('searchLibrary')}><span className="with-icon"><Search aria-hidden /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></span></Field>
            <Field label={t('show')}><select value={show} onChange={(event) => setShow(event.target.value as typeof show)}><option value="all">{t('showAll')}</option><option value="favorites">{t('showFavorites')}</option><option value="review">{t('showReview')}</option><option value="archived">{t('showArchived')}</option></select></Field>
            {tags.length > 0 && <Field label={t('tag')}><select value={active} onChange={(event) => setTag(event.target.value)}><option value="">{t('anyTag')}</option>{tags.map((name) => <option key={name}>{name}</option>)}</select></Field>}
            <Field label={t('sort')}><select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}><option value="recent">{t('sortRecent')}</option><option value="opened">{t('sortOpened')}</option><option value="title">{t('sortTitle')}</option></select></Field>
          </search>}
          <p className="muted count" role="status">{visible.length === 1 ? t('documentCountOne') : t('documentCount', { n: visible.length })}</p>
          {visible.length === 0 ? (
            <Empty action={<button type="button" onClick={() => { setQuery(''); setShow('all'); setTag(''); }}>{t('clearFilters')}</button>}><p>{t('noResults')}</p></Empty>
          ) : (
            <ul className="documents">
              {visible.map((document) => <Row key={document.id} document={document} onOptions={() => setOpen(document.id)} />)}
            </ul>
          )}
          {review[0] && (
            <Notice tone="warn" title={t('reviewTitle')} actions={<><a className="button primary" href={href('review', review[0].id)}>{t('review')}</a><button type="button" onClick={() => void processDocument(review[0]!.id)}><RotateCw aria-hidden />{t('readAgain')}</button></>}>{t('reviewBody', { name: review[0].title })}</Notice>
          )}
          {documents.length < 3 && <Samples onAdd={addSample} />}
        </Page>
      )}
      {pasting && <Paste onClose={() => setPasting(false)} onAdd={(file, title) => { setPasting(false); void addAll([{ file, title }]); }} />}
      {selected && <Options document={selected} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Failures({ problems }: { problems: Problem[] }) {
  const t = useT();
  return <div role="alert">{problems.map((problem, index) => <Notice key={index} tone="warn" title={problem.name}>{t(errorKey(problem.code))}</Notice>)}</div>;
}

function Samples({ onAdd }: { onAdd: (name: string) => Promise<void> }) {
  const t = useT();
  return (
    <Section title={t('samples')}>
      <ul className="choices">{SAMPLES.map(({ file, label }) => <li key={file}><button type="button" onClick={() => void onAdd(file)}>{file.endsWith('.png') ? <Image aria-hidden /> : <FileText aria-hidden />}{t(label)}</button></li>)}</ul>
      <p className="muted">{t('samplesNote')}</p>
    </Section>
  );
}

function Row({ document, onOptions }: { document: DocumentRecord; onOptions: () => void }) {
  const t = useT();
  const working = isWorking(document.state);
  const readable = document.currentVersion > 0;
  const Icon = document.format === 'image' ? Image : FileText;
  return (
    <li>
      <Icon aria-hidden className="kind" />
      <div className="name">
        {readable ? <a href={href('read', document.id)}>{document.title}</a> : <span>{document.title}</span>}
        <span className="meta">{document.favorite && <span><Star aria-hidden className="filled" /><span className="sr-only">{t('isFavorite')}</span></span>}{document.sample && <span>{t('sampleBadge')}</span>}{document.tags.map((name) => <span key={name} className="tag">{name}</span>)}</span>
        {document.state === 'failed' && <span className="problem">{t(errorKey(document.errorCode ?? 'unexpected'))}</span>}
        {document.state === 'ocr' && <span className="muted">{t('ocrNote')}</span>}
      </div>
      <StatusBadge document={document} />
      <div className="row-actions">
        {working && <button type="button" onClick={() => void cancelProcessing(document.id)}>{t('stop')}<span className="sr-only"> {document.title}</span></button>}
        {(document.state === 'failed' || document.state === 'cancelled') && <button type="button" onClick={() => void processDocument(document.id)}>{t('retry')}<span className="sr-only"> {document.title}</span></button>}
        <button type="button" className="icon" onClick={onOptions} aria-label={t('optionsFor', { name: document.title })}><EllipsisVertical aria-hidden /></button>
      </div>
    </li>
  );
}

function Paste({ onClose, onAdd }: { onClose: () => void; onAdd: (file: File, title: string) => void }) {
  const t = useT();
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState<Key | null>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return setError('pasteEmpty');
    if (text.length > MAX_PASTE_CHARS) return setError('pasteLong');
    const title = name.trim() || t('pasteDefault');
    onAdd(new File([text], `${title}.txt`, { type: 'text/plain' }), title);
  };
  return (
    <Dialog title={t('pasteTitle')} onClose={onClose} unsaved={text !== ''} wide>
      <form onSubmit={submit} noValidate>
        <Field label={t('pasteName')}><input value={name} maxLength={200} placeholder={t('pasteDefault')} onChange={(event) => setName(event.target.value)} /></Field>
        <Field label={t('pasteText')}><textarea rows={10} value={text} aria-invalid={Boolean(error)} aria-describedby="paste-error" onChange={(event) => { setText(event.target.value); setError(null); }} /></Field>
        <p id="paste-error" className="problem" role="alert">{error && t(error)}</p>
        <div className="actions"><button type="button" onClick={onClose}>{t('cancel')}</button><button type="submit" className="primary">{t('save')}</button></div>
      </form>
    </Dialog>
  );
}

function Options({ document, onClose }: { document: DocumentRecord; onClose: () => void }) {
  const t = useT();
  const announce = useAnnounce();
  const [title, setTitle] = useState(document.title);
  const [tags, setTags] = useState(document.tags.join(', '));
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState(false);
  const working = isWorking(document.state);
  if (confirming) {
    return <Confirm title={t('removeTitle', { name: document.title })} body={t('removeBody')} action={t('remove')} onClose={onClose}
      onConfirm={() => { void removeDocument(document.id).then(() => announce(t('removed', { name: document.title }))); onClose(); }} />;
  }
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return setError(true);
    await updateDocument(document.id, { title: title.trim(), tags: [...new Set(tags.split(',').map((name) => name.trim()).filter(Boolean))].slice(0, 20) });
    onClose();
  };
  const run = (action: () => unknown) => () => { void action(); onClose(); };
  return (
    <Dialog title={t('optionsFor', { name: document.title })} onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Field label={t('rename')}><input value={title} maxLength={200} aria-invalid={error} aria-describedby="name-error" onChange={(event) => { setTitle(event.target.value); setError(false); }} /></Field>
        <p id="name-error" className="problem" role="alert">{error && t('nameRequired')}</p>
        <Field label={t('tags')}><input value={tags} maxLength={400} onChange={(event) => setTags(event.target.value)} /><small>{t('tagsHelp')}</small></Field>
        <div className="actions"><button type="submit" className="primary">{t('save')}</button></div>
      </form>
      <ul className="menu">
        <li><button type="button" onClick={run(() => updateDocument(document.id, { favorite: !document.favorite }))}>{t(document.favorite ? 'unfavorite' : 'favorite')}</button></li>
        <li><button type="button" onClick={run(() => updateDocument(document.id, { archived: !document.archived }))}>{t(document.archived ? 'unarchive' : 'archive')}</button></li>
        {document.currentVersion > 0 && <li><a className="button" href={href('review', document.id)}>{t('review')}</a></li>}
        {document.currentVersion > 0 && <li><button type="button" onClick={run(() => exportDocument(document, t))}>{t('exportText')}</button></li>}
        <li><button type="button" onClick={run(async () => { const blob = await getFile(document.id); if (blob) saveFile(document.fileName, blob); })}>{t('getOriginal')}</button></li>
        {!working && <li><button type="button" onClick={run(() => processDocument(document.id))}>{t('readAgain')}<small>{t('readAgainHelp')}</small></button></li>}
        <li><button type="button" className="danger-text" onClick={() => setConfirming(true)}>{t('remove')}</button></li>
      </ul>
    </Dialog>
  );
}
