/** Small decisions about lines of text: does this start a list item, and how do two lines join. */
const BULLET = /^[•▪◦*–-]\s+/;
const MARKER = /^\(?(\d{1,2}|[a-z]|[ivx]{2,4})[.)]\s|^(\d{1,2}(?:\.\d{1,2})+)\.?\s+(?=\p{Lu})/iu;
/** After these, a number at the start of the next line belongs to the sentence: "before June / 5." */
const EXPECTS_NUMBER = /\b(?:january|february|march|april|may|june|july|august|september|october|november|december|section|article|rule|page|number|no|chapter|clause|php|and|or|to|than|of|within|least|most|for|after|before)\.?$/i;
const ROMAN: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };

export const expectsNumber = (text: string) => EXPECTS_NUMBER.test(text.trim());
/** "500" or "PHP 90.00" alone. It belongs to something, but the line above may not be it. */
export const isAmountOnly = (text: string) => /^(?:php|₱|p|usd|\$)?\s*\d[\d\s.,/%-]*$/i.test(text.trim());

/** The last place reached in each kind of list on the page. */
export type ListPlaces = Map<string, number>;

function places(text: string): [kind: string, place: number][] {
  const match = text.match(MARKER);
  if (!match) return [];
  const round = text.startsWith('(') ? '(' : '';
  if (match[2]) { const parts = match[2].split('.'); return [[parts.slice(0, -1).join('.'), Number(parts.at(-1))]]; }
  const mark = match[1]!.toLowerCase();
  if (/\d/.test(mark)) return [[`${round}1`, Number(mark)]];
  return [...(mark.length === 1 ? [[`${round}a`, mark.charCodeAt(0) - 96] as [string, number]] : []), ...(ROMAN[mark] ? [[`${round}i`, ROMAN[mark]] as [string, number]] : [])];
}

/** True when a line starts a list item. `previous` is the line just above it, or null after a gap. */
export function startsItem(text: string, previous: string | null, reached: ListPlaces): boolean {
  const above = previous?.trim() ?? null;
  const finished = above === null || /[.:;!?]$/.test(above);
  // "between 5 and / - 20 degrees" is a minus sign.
  if (BULLET.test(text)) return finished || !/^[–-]\s*\d/.test(text);
  const found = places(text);
  if (!found.length) return false;
  if (!finished && (EXPECTS_NUMBER.test(above) || !found.some(([kind, place]) => place === 1 || place === (reached.get(kind) ?? 0) + 1))) return false;
  for (const [kind, place] of found) reached.set(kind, place);
  return true;
}
/** A bullet or number standing alone, before its text. */
export const isMarker = (text: string) => /^(?:[•▪◦*–-]|\(?(?:\d{1,2}|[a-z]|[ivx]{2,4})[.)]|\d{1,2}(?:\.\d{1,2})+\.?)$/i.test(text);

/** A sentence that stops halfway, followed by a line in lower case. They belong together. */
export const continues = (before: string, after: string) => /[\p{L}\p{N},-]$/u.test(before.trim()) && /^\p{Ll}/u.test(after);

const KEEP_BEFORE = /(?:^|[^\p{L}])(?:re|pre|co|non|un|anti|self|ex|semi|sub|well|part|full|half|multi|inter|post|long|short|high|low|one|two|three|four|five|six|seven|eight|nine|ten|first|second|third|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-$/iu;
const KEEP_AFTER = /^(?:in|to|of|and|the|a|free|up|off|on|out)\b/i;
/** Joins a line to the one before. "re-sign" and "resign" are opposites, so real hyphens stay. */
export function joinLines(before: string, after: string): string {
  if (!/\p{L}{2}-$/u.test(before) || !/^\p{Ll}/u.test(after)) return `${before} ${after}`;
  return KEEP_BEFORE.test(before) || KEEP_AFTER.test(after) ? before + after : before.slice(0, -1) + after;
}
