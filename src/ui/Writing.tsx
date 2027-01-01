import { Copy, Redo2, SpellCheck, Undo2 } from 'lucide-react';
import { useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { applyFixes, checkWriting, isSlip, sentencesOf, wordCount, type Finding } from '../domain/writing';
import { Notice, Page, Section, useAnnounce } from './components';
import { getDraft, setDraft } from './draft';
import { usePageTitle } from './hooks';
import { LanguageContext } from './i18n';

const MAX = 50_000;
/** How many suggestions to draw at once in each list. */
const SHOWN = 50;
/** Names a suggestion by its words and the words beside it, so that ignoring one does not hide the others. */
const keyOf = (text: string, finding: Finding) => `${finding.kind}:${text.slice(Math.max(0, finding.from - 20), finding.from)}|${text.slice(finding.from, finding.to)}|${text.slice(finding.to, finding.to + 20)}`;

/** Browsers do not all scroll a text box to what is selected, so this measures where the words are. */
function scrollToWords(area: HTMLTextAreaElement, from: number) {
  const copy = document.createElement('div');
  const style = getComputedStyle(area);
  copy.style.cssText = `position:absolute;visibility:hidden;white-space:pre-wrap;overflow-wrap:break-word;box-sizing:border-box;width:${area.clientWidth}px`;
  copy.style.font = style.font;
  copy.style.lineHeight = style.lineHeight;
  copy.style.letterSpacing = style.letterSpacing;
  copy.style.padding = style.padding;
  copy.textContent = area.value.slice(0, from);
  document.body.append(copy);
  area.scrollTop = Math.max(0, copy.offsetHeight - area.clientHeight / 2);
  copy.remove();
}

export default function Writing() {
  const { t, language } = useContext(LanguageContext);
  const announce = useAnnounce();
  const area = useRef<HTMLTextAreaElement>(null);
  const results = useRef<HTMLHeadingElement>(null);
  const note = useId();
  const [text, setText] = useState(getDraft);
  const [checked, setChecked] = useState<string | null>(null);
  const [ignored, setIgnored] = useState<ReadonlySet<string>>(new Set());
  const [past, setPast] = useState<string[]>([]);
  const [future, setFuture] = useState<string[]>([]);
  const [shown, setShown] = useState({ slips: SHOWN, ideas: SHOWN });
  const [target, setTarget] = useState<{ list?: string; index: number } | null>(null);
  usePageTitle(t('write'));
  // The pressed button may be gone. So the focus moves to the suggestion that took its place, or to the heading.
  useEffect(() => {
    if (!target) return;
    const item = target.list && document.querySelectorAll<HTMLElement>(`.findings[data-list="${target.list}"] > li`)[target.index];
    (item || results.current)?.focus();
  }, [target]);

  const findings = useMemo(() => (checked === null ? [] : checkWriting(checked, language).filter((finding) => !ignored.has(keyOf(checked, finding)))), [checked, language, ignored]);
  const slips = findings.filter(isSlip);
  const ideas = findings.filter((finding) => !isSlip(finding));
  const tooLong = text.length > MAX;
  const stale = checked !== null && checked !== text;

  const write = (next: string) => { setText(next); setDraft(next); };
  const toResults = (list?: string, index = 0) => setTarget({ list, index });
  const check = () => { setChecked(text); setShown({ slips: SHOWN, ideas: SHOWN }); toResults(); };
  const apply = (chosen: readonly Finding[], place?: string, index?: number) => {
    const next = applyFixes(text, chosen);
    setPast([...past.slice(-49), text]);
    write(next);
    setChecked(next);
    announce(t(chosen.length === 1 ? 'writeFixedOne' : 'writeFixed', { n: chosen.length }));
    toResults(place, index);
  };
  /** Each step keeps the text it leaves, typing included, so that no step can lose words. */
  const step = (from: string[], setFrom: (list: string[]) => void, to: string[], setTo: (list: string[]) => void, message: 'writeUndone' | 'writeRedone') => {
    const next = from.at(-1)!;
    setFrom(from.slice(0, -1));
    setTo([...to.slice(-49), text]);
    write(next);
    setChecked(next);
    announce(t(message));
    toResults();
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      announce(t('writeCopied'));
    } catch {
      area.current?.focus();
      area.current?.select();
      announce(t('writeCopyFailed'));
    }
  };
  const show = (finding: Finding) => {
    area.current?.focus();
    area.current?.setSelectionRange(finding.from, finding.to);
    if (area.current) scrollToWords(area.current, finding.from);
  };

  const list = (items: Finding[], place: 'slips' | 'ideas') => (<>
    <ul className="findings" data-list={place}>
      {items.slice(0, shown[place]).map((finding, index) => {
        const source = checked!;
        const part = source.slice(finding.from, finding.to);
        const before = source.slice(Math.max(0, finding.from - 40), finding.from).replace(/^.*\n/s, '').replace(/^\S*\s/, (cut) => (finding.from > 40 ? '' : cut));
        const after = source.slice(finding.to, finding.to + 30).replace(/\n.*$/s, '').replace(/\s\S*$/, (cut) => (finding.to + 30 < source.length ? '' : cut));
        const seen = /^\s*$/.test(part) ? '␣'.repeat(part.length) : part;
        const name = part.trim().slice(0, 50) || before.trim().split(/\s+/).pop() || '';
        const change = finding.kind === 'space' ? t('writeFixSpace') : t('writeChange', { to: finding.fix ?? '' });
        return (
          <li key={`${finding.kind}-${finding.from}`} tabIndex={-1}>
            <p className="finding-why">{t(`w_${finding.kind}`, { n: finding.note ?? '', meaning: finding.note ?? '' })}</p>
            <blockquote>{finding.kind === 'long' ? <span>{part.length > 220 ? `${part.slice(0, 220)}…` : part}</span> : <>{before}<mark>{seen}</mark>{after}</>}</blockquote>
            <div className="actions small">
              {finding.fix !== undefined && <button type="button" disabled={stale} aria-label={`${change}: ${name}`} onClick={() => apply([finding], place, index)}>{change}</button>}
              <button type="button" disabled={stale} aria-label={`${t('writeShow')}: ${name}`} onClick={() => show(finding)}>{t('writeShow')}</button>
              <button type="button" aria-label={`${t('writeIgnore')}: ${name}`} onClick={() => { setIgnored(new Set([...ignored, keyOf(source, finding)])); toResults(place, index); }}>{t('writeIgnore')}</button>
            </div>
          </li>
        );
      })}
    </ul>
    {items.length > shown[place] && <button type="button" onClick={() => { setShown({ ...shown, [place]: shown[place] + SHOWN }); toResults(place, shown[place]); }}>{t('writeMore', { n: items.length - shown[place] })}</button>}
  </>);

  const live = useMemo(() => ({ words: wordCount(text), sentences: text.trim() ? sentencesOf(text).length : 0 }), [text]);
  const example = () => {
    const next = t('writeExampleText');
    setPast([...past.slice(-49), text]);
    write(next);
    setChecked(next);
    toResults();
  };
  // With nothing written there is nothing to report, so the panel says what the check looks for.
  const reporting = checked !== null && text.trim() !== '';

  return (
    <Page className="writing" title={t('write')} lead={t('writeLead')}>
      <div className="split">
        <Section wide title={t('writeText')}>
          <div className="editor">
            {/* Some browsers send text to an online spelling service, so the browser's own checker stays off. */}
            <textarea ref={area} aria-label={t('writeText')} rows={12} autoComplete="off" aria-invalid={tooLong || undefined} value={text} placeholder={t('writeHint')} spellCheck={false} autoCorrect="off" autoCapitalize="sentences" data-gramm="false" aria-describedby={note} onChange={(event) => { write(event.target.value); }} />
            <div className="editor-bar">
              <p>{t('writeCounts', live)}</p>
              <div>
                <button type="button" disabled={!past.length} onClick={() => step(past, setPast, future, setFuture, 'writeUndone')}><Undo2 aria-hidden />{t('writeUndo')}</button>
                <button type="button" disabled={!future.length} onClick={() => step(future, setFuture, past, setPast, 'writeRedone')}><Redo2 aria-hidden />{t('writeRedo')}</button>
                <button type="button" disabled={!text} onClick={() => void copy()}><Copy aria-hidden />{t('writeCopy')}</button>
              </div>
            </div>
          </div>
          <div role="status">{tooLong && <p className="problem">{t('writeTooLong', { max: MAX.toLocaleString('en'), n: text.length.toLocaleString('en') })}</p>}</div>
          <div className="actions">
            <button type="button" className="primary" disabled={!text.trim() || tooLong} onClick={check}><SpellCheck aria-hidden />{t(checked === null ? 'writeCheck' : 'writeCheckAgain')}</button>
            {!text && <button type="button" onClick={example}>{t('writeExample')}</button>}
          </div>
          <p id={note} className="muted">{t('writePrivate')}</p>
        </Section>
        <Section wide className="report" headingRef={results} title={!reporting ? t('writeLooks') : findings.length === 0 ? t('writeNone') : findings.length === 1 ? t('writeFoundOne') : t('writeFound', { n: findings.length })}>
          {reporting ? (
            <>
              <div role="status">{stale && <Notice>{t('writeStale')}</Notice>}</div>
              {slips.length > 0 && <><h3>{t('writeSlips')}</h3>{slips.length > 1 && <div className="actions"><button type="button" disabled={stale} onClick={() => apply(slips)}>{t('writeFixAll', { n: slips.length })}</button></div>}{list(slips, 'slips')}</>}
              {ideas.length > 0 && <><h3>{t('writeIdeas')}</h3><p className="muted">{t('writeIdeasNote')}</p>{list(ideas, 'ideas')}</>}
            </>
          ) : <ul className="points"><li>{t('writeLooks1')}</li><li>{t('writeLooks2')}</li><li>{t('writeLooks3')}</li></ul>}
          <p className="muted">{t('writeLimits')}</p>
        </Section>
      </div>
    </Page>
  );
}
