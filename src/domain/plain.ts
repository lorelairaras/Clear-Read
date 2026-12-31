import { detectLanguage } from './language';
import { compareMeaning } from './meaning';
import type { Language, MeaningProblem, Segment } from './types';
import { ENGLISH_RULES, FILIPINO_RULES, type WordingRule } from './wording';

/**
 * reworded: simpler words were used and the checks found no change in meaning.
 * same: no rule applied, so this is the original sentence.
 * kept: a rule applied, but a check failed, so the original sentence is shown instead.
 */
export type PlainStatus = 'reworded' | 'same' | 'kept';

export interface PlainSentence {
  segmentId: string;
  /** One line, or several when a long sentence was safe to break up. */
  lines: string[];
  status: PlainStatus;
  changes: WordingRule[];
  problems: MeaningProblem[];
}

export interface PlainOptions {
  /** Only the test bench turns this off, to measure what the checks add. */
  check?: boolean;
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
const compile = (rules: readonly WordingRule[]) => ({
  pattern: new RegExp(`(?<![\\p{L}\\p{N}-])(?:${rules.map(([from]) => escape(from)).join('|')})(?![\\p{L}\\p{N}-])`, 'giu'),
  lookup: new Map(rules.map(([from, to]) => [from, to])),
});
const RULES = { en: compile(ENGLISH_RULES), fil: compile(FILIPINO_RULES) };

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);

/** Text inside quotation marks is someone's exact words, so it is never changed. */
const quotedRanges = (text: string) =>
  [...text.matchAll(/"[^"]*"|“[^”]*”/g)].map((match) => [match.index, match.index + match[0].length] as const);

function reword(text: string, language: 'en' | 'fil'): { text: string; changes: WordingRule[] } {
  const { pattern, lookup } = RULES[language];
  const quoted = quotedRanges(text);
  const changes: WordingRule[] = [];
  let result = text.replace(pattern, (match: string, offset: number) => {
    if (quoted.some(([from, to]) => offset >= from && offset < to)) return match;
    const starts = offset === 0 || /^[\s\d.)(]*$/.test(text.slice(0, offset));
    // A capital inside a sentence means a name or a defined term: leave it alone.
    if (/\p{Lu}/u.test(match) && !(starts && /^\p{Lu}[^\p{Lu}]*$/u.test(match))) return match;
    const to = lookup.get(match.toLowerCase().replace(/\s+/g, ' '));
    if (to === undefined) return match;
    changes.push([match, to]);
    return `\u0001${starts && /^\p{Lu}/u.test(match) ? capitalize(to) : to}`;
  });
  // Keep "a" and "an" right in front of a swapped word.
  result = result.replace(/\b(a|an)(\s+)\u0001(\p{L})/giu, (_all, article: string, space: string, letter: string) => {
    const fixed = /[aeiou]/i.test(letter) ? 'an' : 'a';
    return `${/^A/.test(article) ? capitalize(fixed) : fixed}${space}${letter}`;
  });
  return { text: result.replaceAll('\u0001', ''), changes };
}

/** Words that tie a clause to the one before it. Breaking there could hide a condition. */
const TIED = /^(?:unless|except|if|provided|and|or|but|nor|however|otherwise|which|who|whose|that|where|when|while|only|maliban|kung|at|o|pero|ngunit|subalit|kapag)\b/i;
const CONDITION = /\b(?:unless|except|if|provided|either|both|following|kung|maliban|kapag|sumusunod)\b/i;

function breakUp(text: string): string[] {
  const parts = text.split(/;\s+/);
  if (parts.length < 2 || CONDITION.test(text)) return [text];
  const complete = parts.every((part) => part.split(/\s+/).length >= 4 && !TIED.test(part));
  if (!complete) return [text];
  return parts.map((part, index) => {
    const line = index === 0 ? part : capitalize(part);
    return /[.!?]$/.test(line) ? line : `${line}.`;
  });
}

export function plainSentence(segment: Pick<Segment, 'id' | 'text' | 'kind'>, documentLanguage: Language, options: PlainOptions = {}): PlainSentence {
  const original: PlainSentence = { segmentId: segment.id, lines: [segment.text], status: 'same', changes: [], problems: [] };
  if (segment.kind === 'heading' || segment.kind === 'row') return original;
  const own = detectLanguage(segment.text);
  const language = own === 'unknown' ? documentLanguage : own;
  // Mixed sentences go through both lists. Each only matches whole words of its own language.
  let text = segment.text;
  const changes: WordingRule[] = [];
  for (const key of ['en', 'fil'] as const) {
    if (language !== key && language !== 'mixed') continue;
    const next = reword(text, key);
    text = next.text;
    changes.push(...next.changes);
  }
  const lines = breakUp(text);
  if (!changes.length && lines.length === 1) return original;
  if (options.check === false) return { ...original, lines, status: 'reworded', changes };
  const problems = compareMeaning(segment.text, lines.join(' '));
  // A new line starts with a capital, which is not a new name.
  const real = lines.length > 1 && !compareMeaning(segment.text, text).includes('name') ? problems.filter((p) => p !== 'name') : problems;
  if (real.length) return { ...original, status: 'kept', changes, problems: real };
  return { ...original, lines, status: 'reworded', changes };
}
