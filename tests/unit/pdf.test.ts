import { describe, expect, it, vi } from 'vitest';
vi.mock('pdfjs-dist/build/pdf.worker.min.mjs?url', () => ({ default: '' }));
import { layoutText } from '../../src/import/pdf';

const at = (str: string, x: number, y: number) => ({ str, x, y, size: 10, width: str.length * 5, end: true });

describe('text layout of a PDF page', () => {
  it('does not join text from two columns into one sentence', () => {
    const text = layoutText([at('You must pay', 50, 700), at('Children under 5', 300, 700), at('the full fee.', 50, 686), at('do not pay.', 300, 686)]);
    expect(text).toBe('| You must pay | Children under 5 |\n| the full fee. | do not pay. |');
  });
  it('sees columns even when a wide blank fills the gap, as real files do', () => {
    const blank = (y: number) => ({ str: ' ', x: 110, y, size: 10, width: 190, end: false });
    const text = layoutText([at('You must pay', 50, 700), blank(700), at('Children under 5', 300, 700), at('the full fee.', 50, 686), blank(686), at('do not pay.', 300, 686)]);
    expect(text).toBe('| You must pay | Children under 5 |\n| the full fee. | do not pay. |');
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
  it('never glues raised cents or a list of marks to an amount', () => {
    const raised = (str: string, size: number) => layoutText([at('PHP 500', 50, 700), { str, x: 85, y: 704, size, width: str.length * 3, end: false }]);
    expect(raised('00', 10)).toBe('PHP 500 [00]');
    expect(raised('1,2', 6)).toBe('PHP 500 [1,2]');
    expect(raised('123', 9)).toBe('PHP 500 [123]');
  });
  it('keeps rows in lower case apart, and joins a label that wraps', () => {
    expect(grid([[50, 'repair of water meter'], [250, '500']], [[50, 'removal of water meter']], [[50, 'new water meter'], [250, '900']])).toBe('| repair of water meter | 500 |\n| removal of water meter | – |\n| new water meter | 900 |');
    expect(layoutText([at('Certificate of Live', 50, 700), at('155', 250, 700), at('Birth', 50, 688), at('Marriage Record', 50, 660), at('210', 250, 660), at('Clearance', 50, 632), at('90', 250, 632)])).toBe('| Certificate of Live Birth | 155 |\n| Marriage Record | 210 |\n| Clearance | 90 |');
  });
  it('uses the columns above for rows further down', () => {
    expect(layoutText([at('Trip', 50, 700), at('Adult', 200, 700), at('Child', 300, 700), at('Bus', 50, 686), at('50', 200, 686), at('20', 300, 686), at('Ferry', 50, 630), at('90', 300, 630)])).toContain('| Ferry | – | 90 |');
  });
  it('marks a cell that covers two columns', () => {
    expect(grid([[50, 'Trip'], [200, 'Adult fee'], [260, 'Child fee']], [[50, 'Bus'], [200, 'PHP 50'], [260, 'PHP 20']], [[50, 'Ferry'], [200, 'PHP 30 for every person']])).toContain('| Ferry | PHP 30 for every person | 〃 |');
  });
  it('puts long labels back beside their amounts when stored column by column', () => {
    expect(layoutText([at('Copy of a birth certificate for one person', 50, 700), at('Copy of a marriage certificate for two people', 50, 680), at('500', 400, 700), at('900', 400, 680)])).toBe('| Copy of a birth certificate for one person | 500 |\n| Copy of a marriage certificate for two people | 900 |');
  });
  it('does not take a narrow row of amounts for stretched text', () => {
    expect(grid([[50, 'Zone'], [85, 'Bus'], [115, 'Van'], [145, 'Taxi']], [[50, 'East'], [85, '500'], [115, '600'], [145, '700']], [[50, 'West'], [85, '510'], [145, '710']])).toBe('| Zone | Bus | Van | Taxi |\n| East | 500 | 600 | 700 |\n| West | 510 | – | 710 |');
  });
  it('never merges the rows of a short bill, even when the total is set apart', () => {
    expect(layoutText([at('Water', 50, 700), at('300.00', 200, 700), at('Tax', 50, 686), at('20.00', 200, 686), at('Total', 50, 668), at('320.00', 200, 668)])).toBe('| Water | 300.00 |\n| Tax | 20.00 |\n| Total | 320.00 |');
    expect(layoutText([at('Water', 50, 700), at('300.00', 200, 700), at('Tax', 50, 686), at('Total', 50, 658), at('300.00', 200, 658)])).toBe('| Water | 300.00 |\n| Tax | – |\n| Total | 300.00 |');
    expect(layoutText([at('Trip', 50, 730), at('Adult', 200, 730), at('Child', 300, 730), at('Bus', 50, 710), at('50.00', 200, 710), at('Ferry', 50, 696), at('90.00', 300, 696)])).toContain('| Bus | 50.00 | – |\n| Ferry | – | 90.00 |');
  });
  it('does not move a paragraph into rows above and below it', () => {
    const text = layoutText([at('City Office', 50, 780), at('We looked at the papers that you sent to us last week.', 50, 700), at('We have no record of a visit.', 50, 686), at('Page 1', 50, 60), at('June 5', 400, 780), at('Form 7', 400, 60)]);
    expect(text).toContain('We looked at the papers that you sent to us last week. We have no record of a visit.');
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
  }, 30_000);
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
