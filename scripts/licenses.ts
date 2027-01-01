/** Collects the license text of everything that reaches a reader's browser. The build stops if one is missing. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';

export interface PackageLicense { name: string; version: string; license: string; text: string }
interface LockEntry { version: string; dev?: boolean; optional?: boolean; license?: string }

/** Needed only when the code runs outside a browser, so they are never sent to a reader. */
export const NOT_SENT = new Set(['argparse', 'node-fetch', 'opencollective-postinstall', 'tr46', 'webidl-conversions', 'whatwg-url', 'csstype']);

/** Libraries inside the text recognizer, which npm does not list. Texts come from the source commits that this version uses. */
const CORE_VERSION = '7.0.0';
const INSIDE_CORE = [
  ['giflib', 'MIT'], ['leptonica', 'BSD-2-Clause'], ['libjpeg', 'IJG'], ['libpng', 'libpng-2.0'], ['libtiff', 'libtiff'],
  ['libwebp', 'BSD-3-Clause'], ['openlibm', 'MIT, ISC and BSD'], ['zlib', 'Zlib'], ['buffer', 'MIT'], ['ieee754', 'BSD-3-Clause'],
] as const;

const read = (path: string) => readFileSync(path, 'utf8').replace(/\r/g, '').trim();

function packageText(folder: string): string {
  const files = readdirSync(folder).filter((name) => /^(licen[cs]e|notice|copying)/i.test(name));
  if (files.length) return files.map((name) => read(`${folder}/${name}`)).join('\n\n');
  const readme = existsSync(`${folder}/README.md`) ? read(`${folder}/README.md`) : '';
  return /^#+ licen[cs]e\s*\n([\s\S]+)/im.exec(readme)?.[1]?.trim() ?? '';
}

export function collectLicenses(): PackageLicense[] {
  const lock = JSON.parse(read('package-lock.json')) as { packages: Record<string, LockEntry> };
  const apache = read('LICENSE');
  const list: PackageLicense[] = [];
  for (const [folder, entry] of Object.entries(lock.packages)) {
    const name = folder.split('node_modules/').pop() ?? '';
    if (!name || entry.dev || entry.optional || name.startsWith('@types/') || NOT_SENT.has(name)) continue;
    // The language packages carry no text. Their data comes from the Tesseract project, which uses Apache 2.0.
    const data = name.startsWith('@tesseract.js-data/');
    const text = data ? `The package is marked MIT and carries no license text. Its language data comes from the Tesseract project (tessdata_best), under the Apache License 2.0:\n\n${apache}` : packageText(folder);
    list.push({ name, version: entry.version, license: data ? 'MIT, data Apache-2.0' : (entry.license ?? 'See text'), text });
  }
  for (const part of ['cmaps', 'standard_fonts', 'wasm']) {
    for (const file of readdirSync(`node_modules/pdfjs-dist/${part}`).filter((name) => name.startsWith('LICENSE'))) {
      list.push({ name: `pdfjs-dist: ${part}${file.replace('LICENSE', '').replace(/_/g, ' ')}`, version: '', license: 'See text', text: read(`node_modules/pdfjs-dist/${part}/${file}`) });
    }
  }
  const core = list.find((item) => item.name === 'tesseract.js-core');
  if (core?.version !== CORE_VERSION) throw new Error(`The text recognizer is now ${core?.version}. Check which libraries it includes, update licenses/, then change CORE_VERSION.`);
  for (const [name, license] of INSIDE_CORE) list.push({ name: `${name} (in the text recognizer)`, version: '', license, text: read(`licenses/${name}.txt`) });
  const missing = list.filter((item) => item.text.length < 100).map((item) => item.name);
  if (missing.length) throw new Error(`No license text found for: ${missing.join(', ')}`);
  return list.sort((a, b) => a.name.localeCompare(b.name, 'en'));
}
