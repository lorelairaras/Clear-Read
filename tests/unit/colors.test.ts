import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Text colors and the backgrounds they are used on. WCAG 2.2, 1.4.6 (AAA) asks for 7 to 1. Borders of controls need 3 to 1 (1.4.11). */
const css = readFileSync('src/styles.css', 'utf8');
const tokens = (selector: string) => {
  const start = css.indexOf(`${selector} {`);
  return new Map([...css.slice(start, css.indexOf('}', start)).matchAll(/--([\w-]+):\s*(#[0-9a-f]{3,6})\b/gi)].map((match) => [match[1]!, match[2]!]));
};
const light = (hex: string) => {
  const full = hex.length === 4 ? [...hex.slice(1)].map((digit) => digit + digit).join('') : hex.slice(1);
  const [r, g, b] = [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16) / 255).map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m) as [number, number]; return (x + 0.05) / (y + 0.05); };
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
