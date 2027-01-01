import { BookA, CircleCheckBig, Cpu, ListChecks, MessageCircleQuestion, Search, StickyNote, type LucideIcon } from 'lucide-react';
import { Fragment, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { explainWithModel, ModelError, type ModelErrorCode } from '../ai/local';
import { PROMPT_VERSION, type CheckedReply } from '../ai/contract';
import { ask, findText, type AskResult } from '../domain/ask';
import { DETAIL_KINDS, findDetails, type DetailKind } from '../domain/details';
import { findTerms } from '../domain/glossary';
import { makePractice } from '../domain/practice';
import type { DocumentRecord, MarkRecord, Segment } from '../domain/types';
import { listModelExplanations, saveModelExplanation } from '../storage/repository';
import { Check, Field, Fold, Notice } from './components';
import { useT, type Key } from './i18n';
import { documentLang } from './Blocks';
import { usePrefs } from './prefs';
import { href } from './router';

export const TOOLS = ['details', 'ask', 'find', 'words', 'notes', 'practice', 'model'] as const;
export type Tool = (typeof TOOLS)[number];
export const toolIcon: Record<Tool, LucideIcon> = { details: ListChecks, ask: MessageCircleQuestion, find: Search, words: BookA, notes: StickyNote, practice: CircleCheckBig, model: Cpu };
export const toolLabel: Record<Tool, Key> = { details: 'toolDetails', ask: 'toolAsk', find: 'toolFind', words: 'toolWords', notes: 'toolNotes', practice: 'toolPractice', model: 'toolModel' };

export interface ToolProps { document: DocumentRecord; version: number; segments: Segment[]; pageSegments: Segment[]; marks: MarkRecord[]; onShow: (page: number, segmentId: string) => void }

export function ToolBody({ tool, ...props }: ToolProps & { tool: Tool }) {
  const Body = { details: Details, ask: Ask, find: Find, words: Words, notes: Notes, practice: Practice, model: Model }[tool];
  return <div className="stack tool-body"><Body {...props} /></div>;
}

function Place({ segment, document, onShow }: { segment: Pick<Segment, 'id' | 'page' | 'section' | 'text'>; document: DocumentRecord; onShow: ToolProps['onShow'] }) {
  const t = useT();
  return <button type="button" className="link place" onClick={() => onShow(segment.page, segment.id)}>{t(document.hasRealPages ? 'page' : 'part')} {segment.page}{segment.section && ` · ${segment.section}`}<span className="sr-only">. {t('showPlace')}: {segment.text.slice(0, 50)}</span></button>;
}

/** Long documents can have thousands of details. Showing them in steps keeps the page quick. */
const DETAILS_STEP = 20;
function Details({ segments, document, onShow }: ToolProps) {
  const t = useT();
  const details = useMemo(() => findDetails(segments), [segments]);
  const [limits, setLimits] = useState<Record<string, number>>({});
  const byId = useMemo(() => new Map(segments.map((segment) => [segment.id, segment])), [segments]);
  if (!details.length) return <p>{t('detailsNone')}</p>;
  return (
    <>
      <p className="muted">{t('detailsIntro')}</p>
      {DETAIL_KINDS.map((kind) => {
        const items = details.filter((detail) => detail.kind === kind);
        return items.length > 0 && (
          <Fold key={kind} open={kind !== 'condition' && kind !== 'contact'} title={<><h3>{t(`k_${kind}`)}</h3><span className="tally">{items.length}</span></>}>
            <ul className="passages">{items.slice(0, limits[kind] ?? DETAILS_STEP).map((item) => <li key={item.segmentId}><p lang={documentLang(document)}>{item.text}</p>{item.dateUnclear && <p className="muted">{t('dateUnclear')}</p>}<Place segment={byId.get(item.segmentId)!} document={document} onShow={onShow} /></li>)}</ul>
            {items.length > (limits[kind] ?? DETAILS_STEP) && <button type="button" onClick={() => setLimits({ ...limits, [kind]: (limits[kind] ?? DETAILS_STEP) + 50 })}>{t('showMore', { n: Math.min(50, items.length - (limits[kind] ?? DETAILS_STEP)) })}</button>}
          </Fold>
        );
      })}
    </>
  );
}

/** Questions most readers have. Each stands for one kind of key detail, and is offered only when this document has some. */
const STARTERS = ['requirement', 'deadline', 'fee', 'contact'] as const satisfies readonly DetailKind[];
function Ask({ segments, document, onShow }: ToolProps) {
  const t = useT();
  const details = useMemo(() => findDetails(segments), [segments]);
  const starters = STARTERS.filter((kind) => details.some((detail) => detail.kind === kind));
  const [starter, setStarter] = useState<(typeof STARTERS)[number] | null>(null);
  const byId = useMemo(() => new Map(segments.map((segment) => [segment.id, segment])), [segments]);
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState<AskResult | null>(null);
  const submit = (event: FormEvent) => { event.preventDefault(); setResult(ask(question, segments)); };
  const message: Record<AskResult['status'], Key> = { found: 'askFound', unsure: 'askUnsure', 'not-found': 'askNone', 'too-short': 'askShort' };
  return (
    <>
      <form onSubmit={submit}>
        <Field label={t('askLabel')}><input value={question} maxLength={300} onChange={(event) => { setQuestion(event.target.value); setResult(null); setStarter(null); }} /></Field>
        <button type="submit" className="primary">{t('askButton')}</button>
      </form>
      {!question && starters.length > 0 && (
        <div className="starters">
          <p>{t('askStarters')}</p>
          <ul className="choices">{starters.map((kind) => <li key={kind}><button type="button" aria-pressed={starter === kind} onClick={() => { setStarter(starter === kind ? null : kind); setResult(null); }}>{t(`start_${kind}`)}</button></li>)}</ul>
        </div>
      )}
      <p className="muted">{t('askIntro')}</p>
      <div role="status">{result && <p className={result.status === 'found' ? '' : 'unsure'}>{t(message[result.status])}</p>}</div>
      {starter && <ul className="passages">{details.filter((detail) => detail.kind === starter).slice(0, 5).map((detail) => <li key={detail.segmentId}><p lang={documentLang(document)}>{detail.text}</p><Place segment={byId.get(detail.segmentId)!} document={document} onShow={onShow} /></li>)}</ul>}
      <ul className="passages">{result?.passages.map(({ segment }) => <li key={segment.id}><p>{segment.text}</p><Place segment={segment} document={document} onShow={onShow} /></li>)}</ul>
    </>
  );
}

function Find({ segments, document, onShow }: ToolProps) {
  const t = useT();
  const [query, setQuery] = useState('');
  const found = useMemo(() => findText(query, segments), [query, segments]);
  return (
    <>
      <Field label={t('findLabel')}><input type="search" value={query} maxLength={200} onChange={(event) => setQuery(event.target.value)} /></Field>
      <p role="status" className="muted">{query.trim() && (found.length ? t(found.length === 1 ? 'findOne' : 'findCount', { n: found.length }) : t('findNone'))}</p>
      <ul className="passages">{found.slice(0, 100).map((segment) => <li key={segment.id}><p>{segment.text}</p><Place segment={segment} document={document} onShow={onShow} /></li>)}</ul>
    </>
  );
}

function Words({ pageSegments }: ToolProps) {
  const t = useT();
  const { language } = usePrefs();
  const terms = useMemo(() => findTerms(pageSegments.map((segment) => segment.text).join(' ')), [pageSegments]);
  if (!terms.length) return <p>{t('wordsNone')}</p>;
  return <><p className="muted">{t('wordsIntro')}</p><dl className="terms">{terms.map((entry) => <div key={entry.term}><dt lang="en">{entry.term}</dt><dd>{entry[language]}</dd></div>)}</dl></>;
}

function Notes({ marks, document, version, onShow }: ToolProps) {
  const t = useT();
  if (!marks.length) return <p>{t('notesNone')}</p>;
  return (
    <ul className="passages">
      {marks.map((mark) => (
        <li key={mark.id}>
          <p className="muted">{t(`m_${mark.kind}`)}</p><blockquote>{mark.quote}</blockquote>{mark.note && <p className="note-text">{mark.note}</p>}
          {mark.version === version
            ? <button type="button" className="link place" onClick={() => onShow(mark.page, mark.segmentId)}>{t(document.hasRealPages ? 'page' : 'part')} {mark.page}</button>
            : <a className="place" href={href('read', document.id, { v: mark.version, page: mark.page, s: mark.segmentId })}>{t('fromVersion', { n: mark.version })}</a>}
        </li>
      ))}
    </ul>
  );
}

function Practice({ segments, document, onShow }: ToolProps) {
  const t = useT();
  const questions = useMemo(() => makePractice(findDetails(segments)), [segments]);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [missing, setMissing] = useState<string | null>(null);
  if (!questions.length) return <p>{t('practiceNone')}</p>;
  const done = questions.filter((question) => checked[question.id]);
  return (
    <>
      <p className="muted">{t('practiceIntro')}</p>
      {questions.map((question, index) => {
        const right = chosen[question.id] === question.answer;
        return (
          <form key={question.id} className="practice" onSubmit={(event) => { event.preventDefault(); if (chosen[question.id]) { setChecked({ ...checked, [question.id]: true }); setMissing(null); } else setMissing(question.id); }}>
            <fieldset>
              <legend><strong>{t('questionN', { n: index + 1 })}</strong> {question.before}<span className="blank"><span className="sr-only">{t('practiceBlank')}</span></span>{question.after}</legend>
              {question.choices.map((choice) => <Check key={choice}><input type="radio" name={question.id} disabled={checked[question.id]} checked={chosen[question.id] === choice} onChange={() => setChosen({ ...chosen, [question.id]: choice })} /><span>{choice}</span></Check>)}
            </fieldset>
            <div role="status">{checked[question.id] ? <p className={right ? 'right' : 'unsure'}>{right ? t('practiceRight') : t('practiceWrong', { answer: question.answer })}</p> : missing === question.id && <p className="problem">{t('practicePick')}</p>}</div>
            {checked[question.id] ? <Place segment={segments.find((segment) => segment.id === question.segmentId)!} document={document} onShow={onShow} /> : <button type="submit">{t('practiceCheck')}</button>}
          </form>
        );
      })}
      {done.length > 0 && <p role="status">{t('practiceScore', { right: done.filter((question) => chosen[question.id] === question.answer).length, total: done.length })}</p>}
    </>
  );
}

const PASSAGE_LIMIT = 40;
function Model({ pageSegments, document, version, onShow }: ToolProps) {
  const t = useT();
  const prefs = usePrefs();
  const [target, setTarget] = useState<'en' | 'fil'>(document.language === 'fil' ? 'fil' : 'en');
  const [reply, setReply] = useState<(CheckedReply & { model: string }) | null>(null);
  const [error, setError] = useState<ModelErrorCode | null>(null);
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const passages = useMemo(() => pageSegments.filter((segment) => segment.kind === 'text' || segment.kind === 'item').slice(0, PASSAGE_LIMIT), [pageSegments]);
  const page = pageSegments[0]?.page ?? 0;
  const current = useRef(passages);
  useEffect(() => { current.current = passages; }, [passages]);
  // A text version never changes. Watching the passages themselves would stop a request each time anything is saved.
  useEffect(() => {
    let live = true;
    setReply(null);
    setError(null);
    void listModelExplanations(document.id, version).then((saved) => {
      const latest = saved.filter((item) => item.page === page && item.language === target).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      if (!live || !latest) return;
      const covered = new Set(latest.claims.flatMap((claim) => claim.sourceSegmentIds));
      setReply({ model: latest.model, claims: latest.claims, withheld: current.current.filter((segment) => !covered.has(segment.id)).map((segment) => ({ segmentId: segment.id, problems: [] })) });
    });
    return () => { live = false; controller.current?.abort(); };
  }, [document.id, version, page, target]);
  if (!prefs.modelOn || !prefs.model) return <><p>{t('modelIntro')}</p><p><a className="place" href={href('settings')}>{t('modelOff')}</a></p></>;
  const run = async () => {
    const own = new AbortController();
    controller.current = own;
    setBusy(true);
    setError(null);
    try {
      const result = await explainWithModel(prefs.model, passages, document.language, target, own.signal);
      if (own.signal.aborted) return;
      setReply({ ...result, model: prefs.model });
      await saveModelExplanation({ id: crypto.randomUUID(), documentId: document.id, version, page, block: 0, language: target, claims: result.claims, model: prefs.model, promptVersion: PROMPT_VERSION, createdAt: new Date().toISOString() });
    } catch (failure) {
      setError(failure instanceof ModelError ? failure.code : 'bad-reply');
    } finally {
      setBusy(false);
    }
  };
  const byId = new Map(passages.map((segment) => [segment.id, segment]));
  return (
    <>
      <p className="muted">{t('modelIntro')}</p>
      <Field label={t('modelLanguage')}><select value={target} disabled={busy} onChange={(event) => setTarget(event.target.value as 'en' | 'fil')}><option value="en">English</option><option value="fil">Filipino</option></select></Field>
      <div className="actions"><button type="button" className="primary" disabled={busy || !passages.length} onClick={() => void run()}>{t('modelRun')}</button>{busy && <button type="button" onClick={() => controller.current?.abort()}>{t('stop')}</button>}</div>
      <div role="status">{busy && <p>{t('modelRunning')}</p>}</div>
      <div role="alert">{error && <Notice tone="warn">{t(`me_${error}`)}</Notice>}</div>
      {reply && (
        <>
          <h3>{t('modelClaims')}</h3><p className="muted">{t('modelMade', { model: reply.model })} {t('modelSaved')}</p>
          <ul className="passages">
            {reply.claims.map((claim, index) => <li key={index}><p lang={target}>{claim.claim}</p><p className={claim.status === 'uncertain' ? 'unsure' : 'muted'}>{t(claim.status === 'uncertain' ? 'modelUncertain' : 'modelUnverified')}</p>{claim.sourceSegmentIds.map((id) => byId.get(id) && <Fragment key={id}><blockquote lang={documentLang(document)}>{byId.get(id)!.text}</blockquote><Place segment={byId.get(id)!} document={document} onShow={onShow} /></Fragment>)}</li>)}
            {reply.withheld.map(({ segmentId }) => byId.get(segmentId) && <li key={segmentId}><p className="muted">{t('modelWithheld')}</p><blockquote lang={documentLang(document)}>{byId.get(segmentId)!.text}</blockquote><Place segment={byId.get(segmentId)!} document={document} onShow={onShow} /></li>)}
          </ul>
        </>
      )}
    </>
  );
}
