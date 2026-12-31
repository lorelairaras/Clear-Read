import type { PageRecord } from '../domain/types';

const PART_WORDS = 700;
const count = (text: string) => text.split(/\s+/).filter(Boolean).length;

/**
 * Files without real pages are cut into parts for reading, at a heading or between paragraphs.
 * The app calls them "Part", never "Page", because the file itself has no page numbers.
 */
export function toParts(text: string): PageRecord[] {
  const blocks = text.replace(/\r\n?/g, '\n').split(/\n{2,}/).map((block) => block.replace(/\s+$/, '')).filter((block) => block.trim());
  const parts: string[][] = [[]];
  let size = 0;
  for (const block of blocks) {
    const words = count(block);
    const heading = /^#{1,2}\s/.test(block);
    if (size && ((heading && size >= 60) || size + words > PART_WORDS)) {
      parts.push([]);
      size = 0;
    }
    parts.at(-1)!.push(block);
    size += words;
  }
  return parts.filter((part) => part.length).map((part, index) => ({
    number: index + 1, text: part.join('\n\n'), status: 'read', method: 'direct', uncertainWords: [],
  }));
}
