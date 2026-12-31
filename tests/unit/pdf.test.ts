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
