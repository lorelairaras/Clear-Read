import { describe, expect, it, vi } from 'vitest';
vi.mock('pdfjs-dist/build/pdf.worker.min.mjs?url', () => ({ default: '' }));
import { layoutText } from '../../src/import/pdf';

const at = (str: string, x: number, y: number) => ({ str, x, y, size: 10, width: str.length * 5, end: true });

describe('text layout of a PDF page', () => {
  it('does not join text from two columns into one sentence', () => {
    const text = layoutText([at('You must pay', 50, 700), at('Children under 5', 300, 700), at('the full fee.', 50, 686), at('do not pay.', 300, 686)]);
    expect(text).toBe('| You must pay the full fee. | Children under 5 do not pay. |');
  });
  it('sees columns even when a wide blank fills the gap, as real files do', () => {
    const blank = (y: number) => ({ str: ' ', x: 110, y, size: 10, width: 190, end: false });
    const text = layoutText([at('You must pay', 50, 700), blank(700), at('Children under 5', 300, 700), at('the full fee.', 50, 686), blank(686), at('do not pay.', 300, 686)]);
    expect(text).toBe('| You must pay the full fee. | Children under 5 do not pay. |');
  });
  const grid = (...rows: [number, string][][]) => layoutText(rows.flatMap((row, index) => row.map(([x, str]) => at(str, x, 700 - index * 14))));
  it('keeps an empty cell empty, so a fee stays under its own heading', () => {
    expect(grid([[50, 'Service'], [200, 'Adult fee'], [300, 'Child fee']], [[50, 'Bus'], [200, 'PHP 50'], [300, 'PHP 20']], [[50, 'Ferry'], [300, 'PHP 90']], [[50, 'Van']], [[50, 'Train'], [200, 'PHP 70'], [300, 'PHP 30']]))
      .toBe('| Service | Adult fee | Child fee |\n| Bus | PHP 50 | PHP 20 |\n| Ferry | – | PHP 90 |\n| Van | – | – |\n| Train | PHP 70 | PHP 30 |');
  });
  it('puts a table back together when it is stored column by column', () => {
    expect(layoutText([at('Item', 50, 700), at('Bus', 50, 686), at('Van', 50, 672), at('Fee', 200, 700), at('PHP 50', 200, 686), at('PHP 80', 200, 672)])).toBe('| Item | Fee |\n| Bus | PHP 50 |\n| Van | PHP 80 |');
  });
  it('keeps a wrapped cell in its own row', () => {
    expect(grid([[50, 'Pets'], [200, 'Not allowed unless the']], [[200, 'owner agrees in writing']], [[50, 'Guests'], [200, 'Allowed for three nights']]))
      .toBe('| Pets | Not allowed unless the owner agrees in writing |\n| Guests | Allowed for three nights |');
  });
  it('keeps a footnote mark apart from an amount', () => {
    expect(layoutText([at('PHP 500', 50, 700), { str: '1', x: 85, y: 704, size: 6, width: 3, end: false }, at('is due.', 91, 700)])).toBe('PHP 500 [1] is due.');
    expect(layoutText([at('It is 50 m', 50, 700), { str: '2', x: 100, y: 704, size: 6, width: 3, end: false }])).toBe('It is 50 m²');
  });
  it('separates side-by-side text on one line, and columns set at different heights', () => {
    expect(layoutText([at('Adults must pay the fee', 50, 700), at('Children do not pay the fee', 300, 700)])).toBe('| Adults must pay the fee | Children do not pay the fee |');
    expect(layoutText([at('Adults must', 50, 700), at('Children do', 300, 693), at('pay the fee.', 50, 686), at('not pay it.', 300, 679)])).toBe('Adults must pay the fee.\n\nChildren do not pay it.');
  });
  it('does not join a new sentence to a short list item', () => {
    expect(layoutText([at('Bring these papers when you come to the office for the first time:', 50, 700), at('1. An ID', 50, 686), at('2. A photo', 50, 672), at('The fee is not returned.', 50, 658)])).toBe('Bring these papers when you come to the office for the first time:\n1. An ID\n2. A photo\n\nThe fee is not returned.');
    expect(grid([[50, 'You may:']], [[50, '(a) pay now']], [[50, '(b) pay later']])).toBe('You may:\n(a) pay now\n(b) pay later');
  });
  it('leaves ordinary and stretched text as sentences', () => {
    expect(grid([[50, 'The'], [83, 'office'], [130, 'is'], [155, 'open']], [[50, 'every day of the week.']])).toBe('The office is open every day of the week.');
  });
  it('never loses or repeats a word, whatever the layout', () => {
    let seed = 7;
    const random = (max: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % max; };
    for (let round = 0; round < 4000; round++) {
      const items = Array.from({ length: 1 + random(30) }, (_, index) => ({ ...at(`${['Word', 'word', '1.', '(a)', '•', 'PHP'][random(6)]!}${random(3) ? ` w${index}` : `x${index}`}`, 40 + random(12) * 45, 800 - random(14) * (7 + random(3) * 7)), size: 8 + random(3) * 4 }));
      const words = (text: string) => (text.match(/[wx]\d+/g) ?? []).sort().join(' ');
      expect(words(layoutText(items))).toBe(words(items.map((item) => item.str).join(' ')));
    }
  });
  it('does not cut a date at the end of a line', () => {
    expect(layoutText([at('File the appeal before June', 50, 700), at('5. Late appeals are refused.', 50, 686)])).toBe('File the appeal before June 5. Late appeals are refused.');
    expect(layoutText([at('Bring these', 50, 700), at('1. An ID', 50, 686), at('2. A form', 50, 672)])).toBe('Bring these\n1. An ID\n2. A form');
    expect(layoutText([at('It is open twenty-', 50, 700), at('five days.', 50, 686)])).toBe('It is open twenty-five days.');
  });
  it('keeps "re-sign" apart from "resign", and still joins a broken word', () => {
    expect(layoutText([at('You must re-', 50, 700), at('sign the lease.', 50, 686)])).toBe('You must re-sign the lease.');
    expect(layoutText([at('Read the infor-', 50, 700), at('mation below.', 50, 686)])).toBe('Read the information below.');
  });
});
