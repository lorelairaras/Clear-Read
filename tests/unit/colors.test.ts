import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COLOR_PAIRS, contrast, shownText, strongerText } from '../../src/domain/contrast';

/** Text colors and the backgrounds they are used on. WCAG 2.2, 1.4.6 (AAA) asks for 7 to 1. Borders of controls need 3 to 1 (1.4.11). */
const css = readFileSync('src/styles.css', 'utf8');
const tokens = (selector: string) => {
  const start = css.indexOf(`${selector} {`);
  return new Map([...css.slice(start, css.indexOf('}', start)).matchAll(/--([\w-]+):\s*(#[0-9a-f]{3,6})\b/gi)].map((match) => [match[1]!, match[2]!]));
};
const long = (hex: string) => (hex.length === 4 ? `#${[...hex.slice(1)].map((digit) => digit + digit).join('')}` : hex);
const ratio = (a: string, b: string) => contrast(long(a), long(b));
const TEXT: Record<string, string[]> = {
  ink: ['paper', 'surface', 'sunken', 'petal', 'water', 'warn-paper', 'leaf', 'mark', 'speak'],
  'ink-soft': ['paper', 'surface', 'sunken', 'petal', 'water', 'warn-paper', 'leaf'],
  accent: ['paper', 'surface', 'sunken', 'petal', 'water', 'warn-paper'],
  'on-accent': ['accent', 'accent-deep'],
  warn: ['paper', 'surface', 'warn-paper'], good: ['paper', 'surface', 'leaf'], danger: ['paper', 'surface', 'petal'], surface: ['danger'], paper: ['ink'],
};
const LINES: Record<string, string[]> = { control: ['paper', 'surface', 'sunken'], accent: ['mark', 'speak'], 'mark-line': ['paper', 'surface', 'water'], good: ['paper', 'surface', 'water'] };

it('prints dark text on white paper, whatever the theme', () => {
  const color = tokens(':root, :root[data-theme]');
  expect(ratio(color.get('on-accent')!, color.get('accent')!)).toBeGreaterThanOrEqual(7);
  expect(ratio(color.get('control')!, color.get('paper')!)).toBeGreaterThanOrEqual(3);
  for (const front of ['ink', 'ink-soft', 'accent', 'warn', 'good', 'danger']) for (const back of ['paper', 'surface', 'sunken', 'petal', 'water', 'warn-paper', 'leaf']) expect(ratio(color.get(front)!, color.get(back)!), `${front} on ${back}`).toBeGreaterThanOrEqual(7);
});

describe.each([['light', ':root'], ['dark', ":root[data-theme='dark']"], ['same as device, dark', "  :root[data-theme='system']"], ['high contrast', ":root[data-theme='contrast']"]])('%s colors', (_name, selector) => {
  const color = tokens(selector);
  const pairs = [...Object.entries(TEXT).map((pair) => [...pair, 7] as const), ...Object.entries(LINES).map((pair) => [...pair, 3] as const)].flatMap(([front, backs, least]) => backs.map((back) => [front, back, least] as const));
  it.each(pairs)('%s on %s reaches %s to 1', (front, back, least) => {
    expect(ratio(color.get(front)!, color.get(back)!)).toBeGreaterThanOrEqual(least);
  });
});

describe('own colors', () => {
  it('measures contrast as WCAG does', () => {
    expect(contrast('#000000', '#ffffff')).toBe(21);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });
  it('offers only strong pairs', () => { for (const { text, paper } of COLOR_PAIRS) expect(contrast(text, paper)).toBeGreaterThanOrEqual(7); });
  it('is never unreadable, and makes text stronger wherever that is possible', () => {
    const steps = ['00', '44', '77', 'bb', 'ff'];
    const colors = steps.flatMap((r) => steps.flatMap((g) => steps.map((b) => `#${r}${g}${b}`)));
    for (const paper of colors) for (const text of colors) {
      if (contrast(shownText(text, paper), paper) < 4.5) throw new Error(`${text} on ${paper}`);
      const better = strongerText(text, paper);
      const possible = Math.max(contrast('#000000', paper), contrast('#ffffff', paper)) >= 7;
      if ((better !== null) !== possible || (better && contrast(better, paper) < 7)) throw new Error(`stronger ${text} on ${paper}`);
    }
  });
  it('keeps a readable choice as it is', () => { expect(shownText('#2b2110', '#fff8e1')).toBe('#2b2110'); expect(strongerText('#2b2110', '#fff8e1')).toBe('#2b2110'); });
  it('draws every color of the theme from the two that were picked', () => {
    const start = css.indexOf(":root[data-theme='own'] {");
    const own = new Set([...css.slice(start, css.indexOf('}', start)).matchAll(/--([\w-]+): (?:var\(--own-|color-mix)/g)].map((match) => match[1]!));
    for (const name of tokens(":root[data-theme='contrast']").keys()) expect(own, name).toContain(name);
  });
});
