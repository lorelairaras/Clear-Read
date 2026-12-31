import { describe, expect, it, vi } from 'vitest';
vi.mock('pdfjs-dist/build/pdf.worker.min.mjs?url', () => ({ default: '' }));
import { layoutText } from '../../src/import/pdf';

const at = (str: string, x: number, y: number) => ({ str, x, y, size: 10, width: str.length * 5, end: true });

describe('text layout of a PDF page', () => {
  it('does not join text from two columns into one sentence', () => {
    const text = layoutText([at('You must pay', 50, 700), at('Children under 5', 300, 700), at('the full fee.', 50, 686), at('do not pay.', 300, 686)]);
    expect(text).toBe('| You must pay | Children under 5 |\n| the full fee. | do not pay. |');
  });
  it('keeps "re-sign" apart from "resign", and still joins a broken word', () => {
    expect(layoutText([at('You must re-', 50, 700), at('sign the lease.', 50, 686)])).toBe('You must re-sign the lease.');
    expect(layoutText([at('Read the infor-', 50, 700), at('mation below.', 50, 686)])).toBe('Read the information below.');
  });
});
