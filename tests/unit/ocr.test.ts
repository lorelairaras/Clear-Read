// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { ocrPage } from '../../src/import/ocr';

const line = (text: string, y0: number, confidence = 95, x = 0) => {
  let left = x;
  return { y0, y1: y0 + 20, words: text.split(' ').map((word) => { const x0 = left; left += word.length * 10 + 6; return { text: word, confidence, x0, x1: left - 6 }; }) };
};

describe('text read from a picture', () => {
  it('keeps an exception with its rule, even with wide line spacing', () => {
    expect(ocrPage(1, [line('Members must pay unless', 0), line('they are over sixty.', 50)], 90).text).toBe('Members must pay unless they are over sixty.');
  });
  it('still starts a new paragraph after a finished sentence or before a capital letter', () => {
    expect(ocrPage(1, [line('The office is closed.', 0), line('Bring an ID.', 50)], 90).text).toBe('The office is closed.\n\nBring an ID.');
    expect(ocrPage(1, [line('OFFICE HOURS', 0), line('Monday to Friday', 50)], 90).text).toBe('OFFICE HOURS\n\nMonday to Friday');
  });
  it('does not join two columns', () => {
    const lines = [line('Adults pay at the', 0), line('gate', 25), line('children do not pay', 0, 95, 400), line('any fee at all.', 25, 95, 400)];
    expect(ocrPage(1, lines, 90).text).toBe('Adults pay at the gate\n\nchildren do not pay any fee at all.');
  });
  it('shows where a word could not be read', () => {
    const gap = { ...line('Review the safety', 0), words: [...line('Review the safety', 0).words, { text: '5', confidence: 20, x0: 420, x1: 430 }] };
    expect(ocrPage(1, [gap, line('Wear closed shoes in the room at all times.', 60)], 90).text).toBe('Review the safety … 5\n\nWear closed shoes in the room at all times.');
  });
  it('does not join list items', () => {
    expect(ocrPage(1, [line('1. Bring an ID', 0), line('2. Sign the form', 25)], 90).text).toBe('1. Bring an ID\n2. Sign the form');
  });
  it('marks unsure words, and a page with no letters as unread', () => {
    expect(ocrPage(1, [line('Fee is 5O', 0, 40)], 90)).toMatchObject({ status: 'uncertain', uncertainWords: ['Fee', 'is', '5O'] });
    expect(ocrPage(1, [line('~ .', 0)], 90)).toMatchObject({ status: 'unread', text: '' });
  });
});
