import { ask } from '../domain/ask';
import { detailKinds } from '../domain/details';
import { detectLanguage } from '../domain/language';
import { plainSentence } from '../domain/plain';
import { splitSentences } from '../domain/segment';
import type { Segment } from '../domain/types';
import { WORDING_VERSION } from '../domain/wording';

export interface Corpus {
  version: string;
  authoring: string;
  fidelity: { id: string; lang: string; category: string; source: string; mustKeep: string[][]; mustNotSay: string[] }[];
  details: { id: string; lang: string; source: string; expected: { kind: string; quote: string }[]; absent: string[] }[];
  questions: { id: string; lang: string; passages: string[]; question: string; answerable: boolean; answerPassage: number | null }[];
}
export type CorpusName = 'development' | 'held-out';

export const METHODS = ['checked', 'unchecked', 'original'] as const;
/** checked: what readers get. unchecked: the same rules without the meaning checks. original: no change. */
export type Method = (typeof METHODS)[number];

export interface Score { hits: number; total: number }
export const METRICS = ['factsKept', 'itemsFaithful', 'sentencesReworded', 'detailsFound', 'detailsWronglyAdded', 'answerFirst', 'answerInThree', 'didNotClaimAnswer'] as const;
/** These do not depend on the wording method, so comparing two methods on them says nothing. */
export const SHARED_METRICS: readonly Metric[] = ['detailsFound', 'detailsWronglyAdded', 'answerFirst', 'answerInThree', 'didNotClaimAnswer'];
export type Metric = (typeof METRICS)[number];

export interface Finding { itemId: string; lang: string; area: 'fidelity' | 'details' | 'questions'; category: string; source: string; output: string; problem: string }
export interface RunRecord {
  id: string;
  createdAt: string;
  corpus: CorpusName;
  corpusVersion: string;
  corpusHash: string;
  scoring: string;
  method: Method;
  wordingVersion: string;
  scores: Record<Metric, Score>;
  byLanguage: Record<string, Score>;
  findings: Finding[];
}

/** Raised when a score is counted differently. Runs with different scoring are not comparable. */
export const SCORING_VERSION = '2.0.0';

const toSegments = (texts: readonly string[]): Segment[] =>
  texts.map((text, index) => ({ id: `p1.${index + 1}`, page: 1, block: index, kind: 'text', level: 0, text, section: '' }));

const normal = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');

/** Finds a phrase, but not a number inside a longer number: "PHP 250" is not in "PHP 2500", but it is "PHP 250.00". */
export function says(text: string, phrase: string): boolean {
  const wanted = normal(phrase);
  for (let at = text.indexOf(wanted); at >= 0; at = text.indexOf(wanted, at + 1)) {
    const before = text.slice(0, at);
    const after = text.slice(at + wanted.length);
    if (!(/^\d/.test(wanted) && /\d[.,]?$/.test(before)) && !(/\d$/.test(wanted) && /^(?:\d|[.,]\d)/.test(after) && !/^\.00(?!\d)/.test(after))) return true;
  }
  return false;
}

export function rewrite(source: string, method: Method): { text: string; reworded: number; sentences: number } {
  const sentences = toSegments(splitSentences(source));
  if (method === 'original') return { text: source, reworded: 0, sentences: sentences.length };
  const language = detectLanguage(source);
  const plain = sentences.map((sentence) => plainSentence(sentence, language, { check: method === 'checked' }));
  return { text: plain.map((item) => item.text).join(' '), reworded: plain.filter((item) => item.status === 'reworded').length, sentences: sentences.length };
}

export function evaluate(corpus: Corpus, method: Method): Pick<RunRecord, 'scores' | 'byLanguage' | 'findings'> {
  const scores = Object.fromEntries(METRICS.map((metric) => [metric, { hits: 0, total: 0 }])) as Record<Metric, Score>;
  const byLanguage: Record<string, Score> = {};
  const findings: Finding[] = [];
  const count = (metric: Metric, hit: boolean) => {
    scores[metric].total += 1;
    if (hit) scores[metric].hits += 1;
  };

  for (const item of corpus.fidelity) {
    const { text, reworded, sentences } = rewrite(item.source, method);
    const output = normal(text);
    const missing = item.mustKeep.filter((forms) => !forms.some((form) => says(output, form)));
    const wrong = item.mustNotSay.filter((phrase) => says(output, phrase));
    item.mustKeep.forEach((forms) => count('factsKept', !missing.includes(forms)));
    const faithful = !missing.length && !wrong.length;
    count('itemsFaithful', faithful);
    scores.sentencesReworded.hits += reworded;
    scores.sentencesReworded.total += sentences;
    const language = (byLanguage[item.lang] ??= { hits: 0, total: 0 });
    language.total += 1;
    if (faithful) language.hits += 1;
    else {
      const problem = [...missing.map((forms) => `missing: ${forms.join(' / ')}`), ...wrong.map((phrase) => `says: ${phrase}`)].join('; ');
      findings.push({ itemId: item.id, lang: item.lang, area: 'fidelity', category: item.category, source: item.source, output: text, problem });
    }
  }

  for (const item of corpus.details) {
    const found = splitSentences(item.source).map((quote) => ({ quote, kinds: detailKinds(quote) as string[] }));
    const missed = item.expected.filter(({ kind, quote }) => !found.some((entry) => entry.kinds.includes(kind) && (entry.quote.includes(quote) || quote.includes(entry.quote))));
    const added = item.absent.filter((kind) => found.some((entry) => entry.kinds.includes(kind)));
    item.expected.forEach((entry) => count('detailsFound', !missed.includes(entry)));
    item.absent.forEach((kind) => count('detailsWronglyAdded', added.includes(kind)));
    if (missed.length || added.length) {
      const problem = [...missed.map(({ kind, quote }) => `missed ${kind}: ${quote}`), ...added.map((kind) => `wrongly added ${kind}`)].join('; ');
      findings.push({ itemId: item.id, lang: item.lang, area: 'details', category: 'details', source: item.source, output: found.map((entry) => entry.kinds.join('+') || '-').join(' | '), problem });
    }
  }

  for (const item of corpus.questions) {
    const result = ask(item.question, toSegments(item.passages));
    const places = result.passages.map((passage) => passage.segment.block);
    if (item.answerable) {
      count('answerFirst', places[0] === item.answerPassage);
      count('answerInThree', places.includes(item.answerPassage!));
    } else count('didNotClaimAnswer', result.status !== 'found');
    const good = item.answerable ? places[0] === item.answerPassage : result.status !== 'found';
    if (!good) {
      findings.push({ itemId: item.id, lang: item.lang, area: 'questions', category: item.answerable ? 'answerable' : 'not answerable', source: item.question,
        output: places.length ? places.map((place) => item.passages[place]).join(' | ') : 'nothing found',
        problem: item.answerable ? `expected: ${item.passages[item.answerPassage!]}` : 'expected no clear answer' });
    }
  }
  return { scores, byLanguage, findings };
}

export async function runBench(corpus: Corpus, name: CorpusName, method: Method): Promise<RunRecord> {
  const bytes = new TextEncoder().encode(JSON.stringify(corpus));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const corpusHash = [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, '0')).join('').slice(0, 16);
  return {
    id: crypto.randomUUID(), createdAt: new Date().toISOString(), corpus: name, corpusVersion: corpus.version, corpusHash, scoring: SCORING_VERSION,
    method, wordingVersion: WORDING_VERSION, ...evaluate(corpus, method),
  };
}

/** Two runs can be compared only when they used the same test set and were counted the same way. */
export function comparable(a: RunRecord, b: RunRecord): 'yes' | 'same-run' | 'corpus' | 'scoring' {
  if (a.id === b.id) return 'same-run';
  if (a.corpusHash !== b.corpusHash) return 'corpus';
  return a.scoring === b.scoring ? 'yes' : 'scoring';
}
