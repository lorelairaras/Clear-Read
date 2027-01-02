import { expect, it } from 'vitest';
import { findDetails } from '../../src/domain/details';
import { placeHints } from '../../src/domain/hints';
import { addressRanges } from '../../src/domain/meaning';
import { plainSentence } from '../../src/domain/plain';
import { segmentPages } from '../../src/domain/segment';
import { sentencesOf } from '../../src/domain/writing';
import { toParts } from '../../src/import/text';

const N = 60_000;
/** Damaged files can hold texts like these. Each one froze the page for many seconds. */
it.each([
  ['spaces', ' '], ['tabs', '\t'], ['one long word', 'a'], ['one long number', '1'], ['dashes', '1-'],
  ['dots', 'a.'], ['lines of a table', '|'], ['commas', '1,'], ['opened quotes', '‘a '], ['signs', '#'],
  ['full stops', '.'], ['exclamation marks', '!'], ['initials', 'A. '],
])('reads a long run of %s without freezing', (_, piece) => {
  const start = performance.now();
  const parts = toParts(`Pay ₱500 by June 3. a${piece.repeat(N / piece.length)}b`);
  const sentences = segmentPages(parts);
  const details = findDetails(sentences);
  for (const sentence of sentences) plainSentence(sentence, 'en');
  placeHints(sentences, 'en');
  sentencesOf(`a${piece.repeat(N / piece.length)}b`);
  expect(details.some((detail) => detail.kind === 'fee')).toBe(true);
  expect(performance.now() - start).toBeLessThan(2000);
}, 60_000);

it('still finds and keeps everything in ordinary text', () => {
  const text = 'Write to office@example.com, or see www.example.org/form (and rules.pdf).';
  expect(addressRanges(text).map(([from, to]) => text.slice(from, to))).toEqual(['office@example.com,', 'www.example.org/form', 'rules.pdf']);
  const long = `Send ${'x'.repeat(3000)}@example.com prior to Monday.`;
  expect(plainSentence({ id: 'a', text: long, kind: 'text' }, 'en')).toMatchObject({ status: 'same', text: long });
});

it('puts no hint inside a quote that follows such a word', () => {
  const quote = 'She said "Stop now. The plaintiff must pay. Then end."';
  for (const first of ['See this.', `See ${'x'.repeat(3000)}.`]) {
    const sentences = segmentPages(toParts(`${first} ${quote}`));
    expect([...placeHints(sentences, 'en').values()].flat()).toEqual([]);
  }
});

it('finds a fee and a contact after a long row of dots', () => {
  const kinds = (text: string) => findDetails(segmentPages(toParts(text))).map((detail) => detail.kind);
  expect(kinds(`Amount${'.'.repeat(3000)}₱500`)).toContain('fee');
  expect(kinds(`Office${'.'.repeat(3000)}office@example.com`)).toContain('contact');
});

it('gives easier words in a long legal sentence, and beside a long web address', () => {
  const long = `The tenant shall pay prior to Monday ${'and keep the room clean '.repeat(300)}.`;
  const address = `Open https://example.com/${'a'.repeat(700)} prior to Monday.`;
  for (const text of [long, address]) expect(plainSentence({ id: 'a', text, kind: 'text' }, 'en').status).toBe('reworded');
});
