import type { PageRecord, Segment, SegmentKind } from './types';

/** A full stop after one of these does not end a sentence. */
const ABBREVIATIONS = new Set(
  'mr mrs ms dr prof atty engr hon rev gov sen rep gen st sto sta brgy bldg blg dept no nos sec secs art par vol fig p pp inc corp co ltd jr sr vs etc e.g i.e cf approx php gng bb g kgg'.split(' '),
);
/** These only block a split when a number or lower-case word follows ("No. 12", "etc. and"). */
const SOFT = new Set(['no', 'nos', 'etc', 'inc', 'corp', 'co', 'ltd', 'jr', 'sr', 'st']);

export function splitSentences(text: string): string[] {
  const out: string[] = [];
  let start = 0;
  const boundary = /(?<![.!?])[.!?]+["'”’)\]]*\s+/g;
  let match: RegExpExecArray | null;
  while ((match = boundary.exec(text))) {
    const end = match.index + match[0].length;
    const next = text[end];
    if (next === undefined) break;
    if (!/[\p{Lu}\p{N}"'“‘([¿¡₱]/u.test(next)) continue;
    if (match[0].startsWith('.')) {
      // Only the last word matters. Looking at all of a very long sentence each time would take too long.
      const before = text.slice(Math.max(start, match.index - 40), match.index).match(/([\p{L}\p{N}.]+)$/u)?.[1] ?? '';
      const key = before.toLowerCase();
      if (ABBREVIATIONS.has(key) && !(SOFT.has(key) && /\p{Lu}/u.test(next))) continue;
      if (/^\p{Lu}$/u.test(before)) continue; // an initial, as in "J. Cruz"
      if (/^\d{1,3}$/.test(before) && text.slice(start, match.index).trim() === before) continue; // "1. Item"
      if (/^\d$/.test(next) && /^(?:sec|art|no|par|blg)$/i.test(key)) continue;
    }
    out.push(text.slice(start, end).trim());
    start = end;
  }
  const rest = text.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}

interface Block {
  kind: SegmentKind;
  level: number;
  text: string;
}

export function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ kind: 'text', level: 0, text: paragraph.join(' ') });
    paragraph = [];
  };
  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    const item = line.match(/^(?:[-*•▪◦]\s+)(.+)$/) ?? line.match(/^(\(?(?:\d{1,3}|[a-z]|[ivx]{1,5})[.)]\s+.+)$/i) ?? line.match(/^(\d{1,2}(?:\.\d{1,2})+\.?\s+\p{Lu}.+)$/u);
    if (!line) flush();
    else if (heading) {
      flush();
      blocks.push({ kind: 'heading', level: heading[1]!.length, text: heading[2]!.trim() });
    } else if (line.startsWith('|')) {
      flush();
      if (!/^\|[\s|:-]+\|?$/.test(line)) {
        const cells = line.replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
        blocks.push({ kind: 'row', level: 0, text: cells.join(' | ') });
      }
    } else if (item) {
      flush();
      blocks.push({ kind: 'item', level: 0, text: item[1]!.trim() });
    } else if (/^\s{2,}/.test(raw) && blocks.at(-1)?.kind === 'item' && !paragraph.length) {
      blocks.at(-1)!.text += ` ${line}`;
    } else paragraph.push(line);
  }
  flush();
  return blocks;
}

/**
 * Splits pages into sentences with ids that depend only on the page text and position.
 * The same version of a document therefore always gives the same ids, so nothing that
 * points at a sentence can drift to a different one.
 */
export function segmentPages(pages: readonly PageRecord[]): Segment[] {
  const segments: Segment[] = [];
  let section = '';
  for (const page of pages) {
    let index = 0;
    parseBlocks(page.text).forEach((block, blockIndex) => {
      if (block.kind === 'heading') section = block.text;
      const parts = block.kind === 'heading' || block.kind === 'row' ? [block.text] : splitSentences(block.text);
      for (const text of parts) {
        index += 1;
        segments.push({
          id: `p${page.number}.${index}`,
          page: page.number,
          block: blockIndex,
          kind: block.kind,
          level: block.level,
          text,
          section,
        });
      }
    });
  }
  return segments;
}
