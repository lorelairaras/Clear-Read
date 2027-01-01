import { Bookmark, Flag, Highlighter, Link2, StickyNote } from 'lucide-react';
import { memo, useContext, useState, type FormEvent, type ReactNode } from 'react';
import { sentenceParts, type PlacedHint } from '../domain/hints';
import type { PlainSentence } from '../domain/plain';
import { REPORT_KINDS, type DocumentRecord, type MarkKind, type MarkRecord, type ReadingView, type ReportKind, type Segment } from '../domain/types';
import { deleteMark, saveMark, saveReport } from '../storage/repository';
import { Dialog, useAnnounce } from './components';
import { LanguageContext, useT, type Key } from './i18n';

export interface Block { index: number; kind: Segment['kind']; level: number; segments: Segment[] }
export function groupBlocks(segments: readonly Segment[]): Block[] {
  const blocks: Block[] = [];
  for (const segment of segments) {
    const last = blocks.at(-1);
    if (last && last.index === segment.block) last.segments.push(segment);
    else blocks.push({ index: segment.block, kind: segment.kind, level: segment.level, segments: [segment] });
  }
  return blocks;
}

/** The page can be in one language and the document in another. Screen readers need both. */
export const documentLang = (document: DocumentRecord) => (document.language === 'fil' ? 'fil' : 'en');

interface Shared {
  document: DocumentRecord;
  version: number;
  view: ReadingView;
  plain: Map<string, PlainSentence>;
  hints: Map<string, PlacedHint[]>;
  changes: Map<string, [number, number][]>;
  marks: readonly MarkRecord[];
  speaking: string | null;
  located: string | null;
}

export const PageBlocks = memo(function PageBlocks({ blocks, ...shared }: Shared & { blocks: Block[] }) {
  const out: ReactNode[] = [];
  for (let at = 0; at < blocks.length; at += 1) {
    const block = blocks[at]!;
    if (block.kind !== 'item' && block.kind !== 'row') {
      out.push(<BlockRow key={block.index} block={block} {...shared} />);
      continue;
    }
    const group = [block];
    while (blocks[at + 1]?.kind === block.kind) group.push(blocks[(at += 1)]!);
    out.push(block.kind === 'item'
      ? <ul className="items" key={block.index}>{group.map((item) => <li key={item.index} className={/^[\da-z]{1,5}[.)]\s/i.test(item.segments[0]!.text) ? 'numbered' : ''}><BlockRow block={item} {...shared} /></li>)}</ul>
      : <Table key={block.index} lang={documentLang(shared.document)} rows={group.map((row) => row.segments[0]!)} />);
  }
  return <>{out}</>;
});

function Table({ rows, lang }: { rows: Segment[]; lang: string }) {
  const [head, ...body] = rows.map((row) => ({ id: row.id, cells: row.text.split(' | ') }));
  return (
    // The scroll area takes focus so that a wide table can be read with the keyboard.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <div lang={lang} className="table-scroll reading-text" tabIndex={0} role="group">
      <table><thead><tr data-segment={head!.id}>{head!.cells.map((cell, index) => <th key={index} scope="col">{cell}</th>)}</tr></thead>
        <tbody>{body.map((row) => <tr key={row.id} data-segment={row.id}>{row.cells.map((cell, index) => <td key={index}>{cell}</td>)}</tr>)}</tbody></table>
    </div>
  );
}

function BlockRow({ block, ...shared }: Shared & { block: Block }) {
  const { t, language } = useContext(LanguageContext);
  const [open, setOpen] = useState(false);
  const { view, plain, hints, changes, marks, speaking, located } = shared;
  const lang = documentLang(shared.document);
  if (block.kind === 'heading') {
    const Tag = `h${Math.min(6, block.level + 1)}` as 'h2';
    const segment = block.segments[0]!;
    return <Tag className={`doc-heading ${located === segment.id ? 'located' : ''}`} data-segment={segment.id} tabIndex={-1} lang={lang}>{segment.text}</Tag>;
  }
  const changed = block.segments.some((segment) => plain.get(segment.id)?.status === 'reworded' || hints.has(segment.id));
  const simpler = (segment: Segment) => sentenceParts(plain.get(segment.id)!.text, changes.get(segment.id) ?? [], hints.get(segment.id) ?? []).map((part, index) => {
    if (part.kind === 'hint') return <span key={index} className="hint" lang={language}> [{part.text}]</span>;
    return part.kind === 'changed' ? <span key={index} className="changed-word">{part.text}</span> : part.text;
  });
  const look = (segment: Segment) => [
    marks.some((mark) => mark.segmentId === segment.id && mark.kind === 'highlight') && 'highlight',
    marks.some((mark) => mark.segmentId === segment.id && mark.kind === 'bookmark') && 'bookmark',
    speaking === segment.id && 'speaking', located === segment.id && 'located',
  ].filter(Boolean).join(' ');
  const sentences = (simple: boolean, main: boolean) => block.segments.map((segment) => (
    <span key={segment.id} data-segment={main ? segment.id : undefined} tabIndex={main ? -1 : undefined} className={look(segment)}>{simple ? simpler(segment) : segment.text}{' '}</span>
  ));
  const id = `source-${block.segments[0]!.id.replace('.', '-')}`;
  const count = marks.filter((mark) => block.segments.some((segment) => segment.id === mark.segmentId)).length;
  return (
    <div className={`block ${view}`}>
      {view !== 'simplified' && <p lang={lang} className="reading-text source-text">{view === 'compare' && <span className="side-label" lang={language}>{t('original')}</span>}{sentences(false, true)}</p>}
      {view === 'compare' && <p lang={lang} className={`reading-text simple-text ${changed ? '' : 'same'}`}><span className="side-label" lang={language}>{t('simplified')}</span>{changed ? sentences(true, false) : <><span className="same-text" aria-hidden="true">{sentences(true, false)}</span><span className="same-note" lang={language}>{t('asOriginal')}</span></>}</p>}
      {view === 'simplified' && <p lang={lang} className="reading-text simple-text">{sentences(true, true)}</p>}
      <button type="button" className="source-button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <Link2 aria-hidden />{t(open ? 'hideSource' : 'viewSource')}{count > 0 && <span className="mark-count">{count}</span>}<span className="sr-only">: {block.segments[0]!.text.slice(0, 60)}</span>
      </button>
      <div id={id} hidden={!open}>{open && <SourceDetails block={block} {...shared} />}</div>
    </div>
  );
}

function SourceDetails({ block, document, version, plain, hints, marks }: Shared & { block: Block }) {
  const t = useT();
  const announce = useAnnounce();
  const [noteFor, setNoteFor] = useState<Segment | null>(null);
  const [reportFor, setReportFor] = useState<Segment | null>(null);
  const toggle = async (segment: Segment, kind: 'bookmark' | 'highlight') => {
    const existing = marks.find((mark) => mark.segmentId === segment.id && mark.kind === kind);
    if (existing) await deleteMark(existing.id);
    else await saveMark(newMark(document.id, version, segment, kind));
  };
  return (
    <div className="source-details">
      <p className="place">{t(document.hasRealPages ? 'page' : 'part')} {block.segments[0]!.page}{block.segments[0]!.section && ` · ${block.segments[0]!.section}`}</p>
      <ol>
        {block.segments.map((segment) => {
          const simple = plain.get(segment.id)!;
          const name = (action: Key) => t('sourceFor', { action: t(action), text: segment.text.slice(0, 60) });
          const has = (kind: MarkKind) => marks.some((mark) => mark.segmentId === segment.id && mark.kind === kind);
          return (
            <li key={segment.id}>
              <blockquote lang={documentLang(document)}>{segment.text}</blockquote>
              {simple.status === 'reworded' && <p><strong>{t('shownAs')}:</strong> {simple.text}</p>}
              {simple.status === 'reworded' && simple.changes.length > 0 && <p className="changes"><strong>{t('changed')}:</strong> {simple.changes.map(([from, to], index) => <span key={index}>“{from}” {t('becomes')} “{to}”</span>)}</p>}
              {hints.has(segment.id) && <p className="changes"><strong>{t('hintsAdded')}:</strong> {hints.get(segment.id)!.map((hint) => <span key={hint.at}>{hint.word} [{hint.text}]</span>)}</p>}
              <p className="muted">{t(`status_${simple.status}`, { problems: simple.problems.map((problem) => t(`p_${problem}`)).join(', ') })}</p>
              {marks.filter((mark) => mark.segmentId === segment.id && mark.kind === 'note').map((mark) => <p key={mark.id} className="note-text">{mark.note}</p>)}
              <div className="actions small">
                <button type="button" aria-pressed={has('bookmark')} aria-label={name('bookmark')} onClick={() => void toggle(segment, 'bookmark')}><Bookmark aria-hidden />{t('bookmark')}</button>
                <button type="button" aria-pressed={has('highlight')} aria-label={name('highlight')} onClick={() => void toggle(segment, 'highlight')}><Highlighter aria-hidden />{t('highlight')}</button>
                <button type="button" aria-label={name('note')} onClick={() => setNoteFor(segment)}><StickyNote aria-hidden />{t('note')}</button>
                <button type="button" aria-label={name('report')} onClick={() => setReportFor(segment)}><Flag aria-hidden />{t('report')}</button>
              </div>
            </li>
          );
        })}
      </ol>
      {noteFor && <NoteDialog quote={noteFor.text} onClose={() => setNoteFor(null)} onSave={async (note) => { await saveMark({ ...newMark(document.id, version, noteFor, 'note'), note }); setNoteFor(null); announce(t('noteSaved')); }} />}
      {reportFor && <ReportDialog segment={reportFor} shown={sentenceParts(plain.get(reportFor.id)!.text, [], hints.get(reportFor.id) ?? []).map((part) => (part.kind === 'hint' ? ` [${part.text}]` : part.text)).join('')} documentId={document.id} version={version} onClose={() => setReportFor(null)} />}
    </div>
  );
}

const newMark = (documentId: string, version: number, segment: Segment, kind: MarkKind): MarkRecord => {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), documentId, version, page: segment.page, segmentId: segment.id, quote: segment.text, kind, note: '', createdAt: now, updatedAt: now };
};

export function NoteDialog({ quote, initial = '', onClose, onSave }: { quote: string; initial?: string; onClose: () => void; onSave: (note: string) => Promise<void> }) {
  const t = useT();
  const [note, setNote] = useState(initial);
  const [error, setError] = useState(false);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (note.trim()) void onSave(note.trim());
    else setError(true);
  };
  return (
    <Dialog title={t(initial ? 'editNote' : 'note')} onClose={onClose} unsaved={note !== initial}>
      <form onSubmit={submit}>
        <blockquote>{quote}</blockquote>
        <label className="field"><span>{t('noteLabel')}</span><textarea rows={5} maxLength={5000} value={note} aria-invalid={error} aria-describedby="note-error" onChange={(event) => { setNote(event.target.value); setError(false); }} /></label>
        <p id="note-error" className="problem" role="alert">{error && t('noteEmpty')}</p>
        <div className="actions"><button type="button" onClick={onClose}>{t('cancel')}</button><button type="submit" className="primary">{t('save')}</button></div>
      </form>
    </Dialog>
  );
}

function ReportDialog({ segment, shown, documentId, version, onClose }: { segment: Segment; shown: string; documentId: string; version: number; onClose: () => void }) {
  const t = useT();
  const announce = useAnnounce();
  const [kind, setKind] = useState<ReportKind>('wrong-meaning');
  const [comment, setComment] = useState('');
  const [include, setInclude] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    await saveReport({ id: crypto.randomUUID(), documentId, version, segmentId: segment.id, kind, comment: comment.trim(), source: include ? segment.text : null, shown: include ? shown : null, createdAt: new Date().toISOString() });
    onClose();
    announce(t('reportSaved'));
  };
  return (
    <Dialog title={t('reportTitle')} onClose={onClose} unsaved={comment !== ''}>
      <form onSubmit={submit}>
        <label className="field"><span>{t('reportKind')}</span><select value={kind} onChange={(event) => setKind(event.target.value as ReportKind)}>{REPORT_KINDS.map((value) => <option key={value} value={value}>{t(`rk_${value}`)}</option>)}</select></label>
        <label className="field"><span>{t('reportComment')}</span><textarea rows={3} maxLength={2000} value={comment} onChange={(event) => setComment(event.target.value)} /></label>
        <label className="check"><input type="checkbox" checked={include} onChange={(event) => setInclude(event.target.checked)} /><span>{t('reportInclude')}<small>{t('reportIncludeHelp')}</small></span></label>
        <p className="muted">{t('reportLocal')}</p>
        <div className="actions"><button type="button" onClick={onClose}>{t('cancel')}</button><button type="submit" className="primary">{t('save')}</button></div>
      </form>
    </Dialog>
  );
}
