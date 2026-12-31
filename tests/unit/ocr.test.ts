// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { ocrPage } from '../../src/import/ocr';

const line = (text: string, y0: number, confidence = 95) => ({ text: `${text}\n`, y0, y1: y0 + 20, words: text.split(' ').map((word) => ({ text: word, confidence })) });

describe('text read from a picture', () => {
  it('keeps an exception with its rule, even with wide line spacing', () => {
    expect(ocrPage(1, [line('Members must pay unless', 0), line('they are over sixty.', 50)], 90).text).toBe('Members must pay unless they are over sixty.');
  });
  it('still starts a new paragraph after a finished sentence or before a capital letter', () => {
    expect(ocrPage(1, [line('The office is closed.', 0), line('Bring an ID.', 50)], 90).text).toBe('The office is closed.\n\nBring an ID.');
    expect(ocrPage(1, [line('OFFICE HOURS', 0), line('Monday to Friday', 50)], 90).text).toBe('OFFICE HOURS\n\nMonday to Friday');
  });
  it('does not join list items', () => {
    expect(ocrPage(1, [line('1. Bring an ID', 0), line('2. Sign the form', 25)], 90).text).toBe('1. Bring an ID\n2. Sign the form');
  });
  it('marks unsure words, and a page with no letters as unread', () => {
    expect(ocrPage(1, [line('Fee is 5O', 0, 40)], 90)).toMatchObject({ status: 'uncertain', uncertainWords: ['Fee', 'is', '5O'] });
    expect(ocrPage(1, [line('~ .', 0)], 90)).toMatchObject({ status: 'unread', text: '' });
  });
});
