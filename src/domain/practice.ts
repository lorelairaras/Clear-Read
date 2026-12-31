import type { Detail } from './details';

/** A fill-the-gap question made only from the document's own sentence. */
export interface PracticeQuestion {
  id: string;
  segmentId: string;
  page: number;
  before: string;
  after: string;
  answer: string;
  choices: string[];
}

const VALUE = /(?:₱|PHP\s?|P(?=\d))\s?\d[\d,.]*\d|\b\d+(?:\.\d+)?\s?%|\b\d+\s(?:(?:working|calendar)\s)?(?:days?|weeks?|months?|years?|hours?|minutes?|araw|linggo|buwan|taon|oras)\b/;
const RULE = /\b(must not|may not|must|may|should)\b/;
const RULES = ['must', 'must not', 'may', 'should'];

/** Puts choices in a steady order that does not give the answer away. */
const mix = (values: string[], seed: string) => {
  const key = (value: string) => [...`${seed}${value}`].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) % 9973, 7);
  return [...values].sort((a, b) => key(a) - key(b) || a.localeCompare(b));
};

function nearby(value: string): string[] {
  const number = value.match(/\d[\d,.]*/)![0];
  const amount = Number(number.replace(/,/g, ''));
  return [amount * 2, amount + (amount >= 100 ? 50 : 5), Math.max(1, Math.round(amount / 2))]
    .filter((other) => other !== amount)
    .map((other) => value.replace(number, amount >= 1000 ? other.toLocaleString('en-US') : String(Math.round(other * 100) / 100)));
}

export function makePractice(details: readonly Detail[], limit = 6): PracticeQuestion[] {
  const questions: PracticeQuestion[] = [];
  const used = new Set<string>();
  for (const detail of details) {
    if (questions.length >= limit) break;
    if (used.has(detail.segmentId) || detail.text.length > 260 || detail.text.includes(' | ')) continue;
    const match = detail.text.match(VALUE) ?? detail.text.match(RULE);
    if (!match || match.index === undefined) continue;
    const answer = match[0];
    const others = RULE.test(answer) ? RULES.filter((rule) => rule !== answer && !(answer === 'may not' && rule === 'must not')) : nearby(answer);
    const choices = [...new Set([answer, ...others])].slice(0, 4);
    if (choices.length < 3) continue;
    used.add(detail.segmentId);
    questions.push({
      id: `practice-${detail.segmentId}`,
      segmentId: detail.segmentId,
      page: detail.page,
      before: detail.text.slice(0, match.index),
      after: detail.text.slice(match.index + answer.length),
      answer,
      choices: mix(choices, detail.segmentId),
    });
  }
  return questions;
}
