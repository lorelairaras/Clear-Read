import { detectLanguage } from './language';
import { addressRanges, compareMeaning, doubledNumbers, unreadable } from './meaning';
import type { Language, MeaningProblem, Segment } from './types';
import { ENGLISH_RULES, FILIPINO_RULES, type WordingRule } from './wording';

/**
 * reworded: simpler words were used and the checks found no change in meaning.
 * same: no rule applied, so this is the original sentence.
 * kept: a rule applied, but a check failed, so the original sentence is shown instead.
 */
export type PlainStatus = 'reworded' | 'same' | 'kept';
export type WordChange = readonly [from: string, to: string];

export interface PlainSentence {
  segmentId: string;
  /** Always one sentence for one sentence. Splitting could cut a rule off from its "not" or "one of". */
  text: string;
  status: PlainStatus;
  changes: WordChange[];
  problems: MeaningProblem[];
}

export interface PlainOptions {
  /** Only the test bench turns this off, to measure what the checks add. */
  check?: boolean;
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
const compile = (rules: readonly WordingRule[]) => ({
  pattern: new RegExp(`(?<![\\p{L}\\p{N}_-])(?:${rules.map((rule) => escape(rule.from)).join('|')})(?![\\p{L}\\p{N}_-])`, 'giu'),
  lookup: new Map(rules.map((rule) => [rule.from, rule])),
});
const RULES = { en: compile(ENGLISH_RULES), fil: compile(FILIPINO_RULES) };

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);

/** Someone's exact words, and email or web addresses, are never changed. */
const lockedRanges = (text: string) => [
  ...[...text.matchAll(/"[^"]*"|“[^”]*”|(?<![\p{L}\p{N}])['‘].*?['’](?!\p{L})/gu)].map((match) => [match.index, match.index + match[0].length] as const),
  ...addressRanges(text),
];

/** Each place where a rule applies, with its position in the text. */
export interface Swap { at: number; from: string; to: string }

export function reword(text: string, language: 'en' | 'fil'): { text: string; changes: WordChange[]; swaps: Swap[] } {
  const { pattern, lookup } = RULES[language];
  const locked = lockedRanges(text);
  const changes: WordChange[] = [];
  const swaps: Swap[] = [];
  let result = text.replace(pattern, (match: string, offset: number) => {
    if (locked.some(([from, to]) => offset >= from && offset < to)) return match;
    const before = text.slice(0, offset);
    const starts = /^[\s\d.)(]*$/.test(before);
    // A capital inside a sentence means a name or a defined term: leave it alone.
    if (/\p{Lu}/u.test(match) && !(starts && /^\p{Lu}[^\p{Lu}]*$/u.test(match))) return match;
    const rule = lookup.get(match.toLowerCase().replace(/\s+/g, ' '));
    if (!rule || (rule.when && !rule.when(before, text.slice(offset + match.length)))) return match;
    changes.push([match, rule.to]);
    // Some words add nothing. Taking out the first word would also need a new capital, so that one stays.
    if (!rule.to && (starts || !/^\s+\p{L}/u.test(text.slice(offset + match.length)))) { changes.pop(); return match; }
    const to = starts && /^\p{Lu}/u.test(match) ? capitalize(rule.to) : rule.to;
    swaps.push({ at: offset, from: match, to });
    return to ? `\u0001${to}` : '\u0002';
  }).replace(/\u0002\s+/g, '');
  // Keep "a" and "an" right in front of a swapped word.
  result = result.replace(/\b(a|an)(\s+)\u0001(\p{L}+)/giu, (all: string, article: string, space: string, letter: string, offset: number) => {
    // "Form A" and "Vitamin A" are names. Only a sentence can start with a capital article.
    if (article !== article.toLowerCase() && !/^[\s\d.)(]*$/.test(result.slice(0, offset))) return all;
    const fixed = /^(?:[aeio]|u(?!s|ni))/i.test(letter) ? 'an' : 'a';
    return `${/^A/.test(article) ? capitalize(fixed) : fixed}${space}${letter}`;
  });
  return { text: result.replaceAll('\u0001', ''), changes, swaps };
}

export function plainSentence(segment: Pick<Segment, 'id' | 'text' | 'kind'>, documentLanguage: Language, options: PlainOptions = {}): PlainSentence {
  const original: PlainSentence = { segmentId: segment.id, text: segment.text, status: 'same', changes: [], problems: [] };
  if (segment.kind === 'heading' || segment.kind === 'row' || unreadable(segment.text)) return original;
  const own = detectLanguage(segment.text);
  const language = own === 'unknown' ? documentLanguage : own;
  // Mixed sentences go through both lists. Each only matches whole words of its own language.
  let text = segment.text;
  const changes: WordChange[] = [];
  const locked = lockedRanges(text);
  for (const { from, to, digits } of doubledNumbers(text).filter((place) => !locked.some(([start, end]) => place.from >= start && place.from < end)).reverse()) {
    changes.unshift([text.slice(from, to), digits]);
    text = text.slice(0, from) + digits + text.slice(to);
  }
  // Checked when it was found: both numbers were equal. The checks below compare with this text.
  const counted = text;
  for (const key of ['en', 'fil'] as const) {
    if (language !== key && language !== 'mixed') continue;
    const next = reword(text, key);
    text = next.text;
    changes.push(...next.changes);
  }
  if (!changes.length) return original;
  const problems = options.check === false ? [] : compareMeaning(counted, text);
  if (problems.length) return { ...original, status: 'kept', changes, problems };
  return { ...original, text, status: 'reworded', changes };
}
