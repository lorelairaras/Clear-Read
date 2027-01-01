import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { collectLicenses } from '../../scripts/licenses';

describe('the license list', () => {
  const list = collectLicenses();
  const names = list.map((item) => item.name);
  it('covers every package the app depends on', () => {
    const { dependencies } = JSON.parse(readFileSync('package.json', 'utf8')) as { dependencies: Record<string, string> };
    expect(Object.keys(dependencies).filter((name) => !names.includes(name))).toEqual([]);
  });
  it('covers the libraries inside the text recognizer and the PDF reader', () => {
    for (const name of ['leptonica', 'libjpeg', 'libwebp', 'zlib']) expect(names).toContain(`${name} (in the text recognizer)`);
    expect(names.filter((name) => name.startsWith('pdfjs-dist: ')).length).toBeGreaterThan(5);
  });
  it('has a real text for each, and names each once', () => {
    expect(new Set(names).size).toBe(names.length);
    for (const item of list) expect(item.text, item.name).toMatch(/copyright|permission|licen[cs]e/i);
  });
});
