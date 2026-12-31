/** Decides how lines on a page belong together. Used for PDF text and for text read from pictures. */
const MARKER = /^(\d{1,2}|[a-z])[.)]\s/i;
const place = (marker: string) => (/\d/.test(marker) ? Number(marker) : marker.toLowerCase().charCodeAt(0) - 96);

/**
 * True when a line starts a list item. A line such as "5. Late appeals are refused" may only be the end
 * of "before June", so a number counts when it starts a list, follows the last number, or comes after
 * a finished sentence or a gap.
 */
export function startsItem(text: string, previous: string | null, last: number | null, gap: boolean): boolean {
  if (/^[•▪◦*-]\s+/.test(text)) return true;
  const marker = text.match(MARKER)?.[1];
  if (!marker) return false;
  if (previous === null || gap || /[.:;!?]$/.test(previous.trim())) return true;
  return place(marker) === (last ?? 0) + 1;
}
export const itemNumber = (text: string): number | null => {
  const marker = text.match(MARKER)?.[1];
  return marker ? place(marker) : null;
};

const KEEP_BEFORE = /(?:^|[^\p{L}])(?:re|pre|co|non|un|anti|self|ex|semi|sub|well|part|full|half|multi|inter|post|long|short|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-$/iu;
const KEEP_AFTER = /^(?:in|to|of|and|the|a|free|up|off|on|out)\b/i;
/** Joins a line to the one before. "re-sign" and "resign" are opposites, so real hyphens stay. */
export function joinLines(before: string, after: string): string {
  if (!/\p{L}{2}-$/u.test(before) || !/^\p{Ll}/u.test(after)) return `${before} ${after}`;
  return KEEP_BEFORE.test(before) || KEEP_AFTER.test(after) ? before + after : before.slice(0, -1) + after;
}
