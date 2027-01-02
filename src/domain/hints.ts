import { addressRanges, unreadable } from './meaning';

/**
 * Short meanings shown in brackets after a hard word, and marks on words that were swapped.
 * A hint adds to the sentence and never replaces a word, but a wrong hint still misleads. A word is
 * listed only if it has one meaning, or if its guard names where that meaning is certain.
 * Left out on purpose: premium, deductible, waiver, collateral, tenure, minor, liability, subsidy.
 *
 * No native Filipino speaker has reviewed the Filipino hints.
 */
type Guard = (before: string, after: string) => boolean;
interface Hint { words: string; en: string; fil: string; when?: Guard; /** Often written with a capital in contracts and forms. */ capital?: boolean }

const after = (pattern: RegExp): Guard => (_before, rest) => pattern.test(rest);
const before = (pattern: RegExp): Guard => (start) => pattern.test(start);
const any: Guard = () => true;
/**
 * The hard word must stand alone as a noun. Before another noun it is often part of a name or a
 * longer term, such as "consent decree", "Beneficiary Designation Form" or "defendant corporation".
 */
const ALONE = /^(?:\s*(?:$|[.,;:)])|\s+(?:shall|must|may|might|will|would|can|cannot|could|should|is|are|was|were|has|have|had|do|does|did|who|whose|that|as|not|also|and|or|of|to|for|in|on|at|by|from|under|over|with|within|without|against|if|upon|unless|until|before|after|during|when|where|except|first|prior|agrees?|pays?|ng|ang|sa|na|ay|at|o)\b)/i;
/** In "third-party defendant" and similar terms the roles are different. */
const party: Guard = (start, rest) => ALONE.test(rest) && !/-(?:party|claim|defendant|plaintiff)\s+$|\b(?:cross|counter|third|co)[- ]?\s*$/i.test(start);

const HINTS: readonly Hint[] = [
  { words: 'affidavit', en: 'sworn written statement', fil: 'nakasulat na sinumpaang pahayag', capital: true },
  { words: 'notarized', en: 'signed before a notary', fil: 'pinirmahan sa harap ng notaryo', when: any },
  { words: 'beneficiary', en: 'person or group who receives the benefit', fil: 'tao o grupong tatanggap ng benepisyo', capital: true },
  { words: 'beneficiaries', en: 'people or groups who receive the benefit', fil: 'mga tao o grupong tatanggap ng benepisyo', capital: true },
  { words: 'eligible', en: 'allowed under the rules', fil: 'pasok sa mga patakaran', when: after(/^\s+(?:to|for)\b/i) },
  { words: 'liable', en: 'legally responsible', fil: 'may pananagutan sa batas', when: after(/^\s+for\b(?!\s+(?:\w+\s+){0,2}(?:tax(?:es|ation)?|dut(?:y|ies)|service|imprisonment)\b)/i) },
  { words: 'arrears', en: 'late unpaid money', fil: 'perang hindi pa nababayaran sa takdang araw', when: before(/\b(?:rent|rental|tax|loan|the|any|all|your|unpaid|outstanding)\s+$/i) },
  // "Accrue to" means "go to", and a right or claim "accrues" when it begins.
  { words: 'accrue', en: 'build up', fil: 'madagdagan', when: (start, rest) => /^(?:[\d.)(]+\s+)?(?:(?:a|any|all|the|such)\s+)?(?:\w+\s+){0,2}(?:interest|fees?|penalt(?:y|ies)|charges?|leave credits?)(?:\s+of\s[^,;]*)?\s+(?:shall|will|may|must)\s+$/i.test(start) && !/\b(?:right|claim|action)s?\b/i.test(start) && !/^\s+to\b/i.test(rest) },
  { words: 'severance pay', en: 'money paid when a job ends', fil: 'bayad kapag natapos ang trabaho' },
  { words: 'grievance', en: 'formal complaint', fil: 'pormal na reklamo' },
  { words: 'grievances', en: 'formal complaints', fil: 'mga pormal na reklamo' },
  { words: 'jurisdiction', en: 'area of authority', fil: 'sakop ng kapangyarihan' },
  { words: 'ordinance', en: 'local law', fil: 'lokal na batas', when: before(/\b(?:city|municipal|tax|zoning|provincial|barangay|local)\s+$/i) },
  { words: 'ordinances', en: 'local laws', fil: 'mga lokal na batas', when: before(/\b(?:city|municipal|tax|zoning|provincial|barangay|local)\s+$/i) },
  { words: 'certified true copy', en: 'copy stamped as matching the original', fil: 'kopyang tinatakan bilang tugma sa orihinal', capital: true },
  { words: 'lessee', en: 'renter', fil: 'umuupa', capital: true },
  { words: 'lessees', en: 'renters', fil: 'mga umuupa', capital: true },
  { words: 'lessor', en: 'person or business that rents it out', fil: 'nagpapaupa', capital: true },
  { words: 'stipend', en: 'fixed payment', fil: 'takdang bayad' },
  // A "non-refundable tax credit" is something else.
  { words: 'non-refundable', en: 'you cannot get it back', fil: 'hindi na maibabalik ang bayad', when: (start, rest) => /\b(?:fee|payment|deposit|ticket|amount|fare)s?\b/i.test(start + rest) && !/\bcredits?\b/i.test(start + rest) },
  { words: 'non-transferable', en: 'cannot be passed to another person', fil: 'hindi maaaring ilipat sa iba', when: any },
  // Only the noun. "You consent to" would read badly, and "age of consent" means something else.
  { words: 'consent', en: 'permission', fil: 'pahintulot', when: (start, rest) => ALONE.test(rest) && /\b(?:written|prior|parental|informed|your|their|my|the|of|without|express)\s+$/i.test(start) && !/\bage of\s+$/i.test(start) },
  { words: 'remuneration', en: 'pay', fil: 'bayad' },
  { words: 'reimbursement', en: 'money paid back', fil: 'perang ibinabalik' },
  // The fee itself must be what is waived. When a right or a refund is waived, the reader loses something.
  { words: 'waived', en: 'not charged', fil: 'hindi sisingilin', when: (start) => /^(?:[\d.)(]+\s+)?(?:(?:the|this|your|all|any)\s+)?(?:\w+\s+){0,2}fees?\s+(?:is|are|was|were|(?:will|may|shall|can) be)\s+$/i.test(start) && !/\b(?:rights?|claims?|refunds?|objections?|defenses?|contest|recover|lack|for|of|no|to)\b/i.test(start) },
  { words: 'revoked', en: 'cancelled', fil: 'binawi', when: any },
  { words: 'rescinded', en: 'cancelled', fil: 'binawi', when: any },
  { words: 'moratorium', en: 'temporary stop', fil: 'pansamantalang pagtigil' },
  { words: 'next of kin', en: 'closest relative', fil: 'pinakamalapit na kamag-anak' },
  { words: 'complainant', en: 'person or group making the complaint', fil: 'tao o grupong nagrereklamo', capital: true, when: party },
  { words: 'plaintiff', en: 'person or group who filed the case', fil: 'tao o grupong nagsampa ng kaso', capital: true, when: party },
  { words: 'defendant', en: 'person or group the case is against', fil: 'tao o grupong inihabla', capital: true, when: party },
  // With another word beside it, this can be a different condition.
  { words: 'hypertension', en: 'high blood pressure', fil: 'altapresyon', when: (start, rest) => /(?:^|[,(]\s*|\b(?:of|with|have|has|had|and|or|for|from)\s+)$/i.test(start) && ALONE.test(rest) && !/^\s+(?:of|in)\b/i.test(rest) },
  { words: 'concurrently', en: 'at the same time', fil: 'sabay', when: any },
  { words: 'probationary', en: 'still being tried out', fil: 'sinusubukan pa', when: after(/^\s+employees?\b/i) },
];
const LOOKUP = new Map(HINTS.map((hint) => [hint.words, hint]));
const WORDS = [...LOOKUP.keys()].sort((a, b) => b.length - a.length).map((words) => words.replace(/ /g, '\\s+')).join('|');
const PATTERN = new RegExp(`(?<![\\p{L}\\p{N}_-])(?:${WORDS})(?![\\p{L}\\p{N}_/-])`, 'giu');
/** The document already explains the word right here. */
const EXPLAINED = /^\s*(?:[([“”"'’]|,?\s*(?:(?:or|which|meaning|means|refers to)\b|i\.e\.)|(?:is|are)\s+(?:an?|the)\b)/i;
/** The document gives the word its own meaning, so a general meaning could contradict it. */
const DEFINED = new RegExp(`(?:\\bterms?\\s+["“']?(${WORDS})\\b|(?<![\\p{L}\\p{N}_-])(${WORDS})["”']?\\s*(?:[-–—:=]\\s|(?:shall\\s+)?(?:means?|includes?|refers?\\s+to|has\\s+the\\s+meaning|have\\s+the\\s+meaning)\\b|,?\\s*as\\s+(?:used|defined)\\b))`, 'giu');
const family = (words: string) => words.toLowerCase().slice(0, 7);

/** Words the document defines anywhere. They get no hint on any page. */
export function definedWords(texts: Iterable<string>): Set<string> {
  const out = new Set<string>();
  for (const text of texts) for (const match of text.matchAll(DEFINED)) out.add(family(match[1] ?? match[2]!));
  return out;
}

/** Someone's exact words, and blanks such as [name of lessee], get nothing added. A quote can run over several sentences. */
function lockedRanges(text: string, open: boolean): { ranges: [number, number][]; open: boolean } {
  const ranges: [number, number][] = [
    ...[...text.matchAll(/(?<![\p{L}\p{N}])['‘].*?['’](?!\p{L})|\[[^\]]*(?:\]|$)|^[^[]*\]/gu)].map((match): [number, number] => [match.index, match.index + match[0].length]),
    ...addressRanges(text).map(([from, to]): [number, number] => [from, to]),
  ];
  const quoted = quotes(text, open);
  return { ranges: [...ranges, ...quoted.ranges], open: quoted.open };
}

/** What stands between double quote marks. `open` says whether a quote of the sentence before is still going on. */
function quotes(text: string, open: boolean): { ranges: [number, number][]; open: boolean } {
  const ranges: [number, number][] = [];
  let from = open ? 0 : -1;
  for (const match of text.matchAll(/["“”]/g)) {
    const closes = match[0] === '”' || (match[0] === '"' && from >= 0);
    if (closes) { ranges.push([Math.max(from, 0), match.index + 1]); from = -1; } else if (from < 0) from = match.index;
  }
  if (from >= 0) ranges.push([from, text.length]);
  return { ranges, open: from >= 0 };
}

export interface PlacedHint { at: number; word: string; text: string }

/** Finds where hints go on a page. Each word is explained once, where it first appears. */
export function placeHints(sentences: readonly { id: string; text: string; kind: string; block?: number }[], language: 'en' | 'fil', defined: ReadonlySet<string> = definedWords(sentences.map((sentence) => sentence.text))): Map<string, PlacedHint[]> {
  const placed = new Map<string, PlacedHint[]>();
  const seen = new Set<Hint>();
  let open = false;
  let last: number | undefined;
  for (const { id, text, kind, block } of sentences) {
    if (unreadable(text)) {
      // No hints here, but a quote that begins in it can go on in the next sentence.
      open = quotes(text, open && block === last).open;
      last = block;
      continue;
    }
    const locked = lockedRanges(text, open && block === last);
    open = locked.open;
    last = block;
    // A line in capitals is a title, even when the file does not say so.
    if (kind === 'heading' || kind === 'row' || !/\p{Ll}/u.test(text)) continue;
    for (const match of text.matchAll(PATTERN)) {
      const hint = LOOKUP.get(match[0].toLowerCase().replace(/\s+/g, ' '));
      const end = match.index + match[0].length;
      if (!hint || seen.has(hint) || defined.has(family(hint.words)) || locked.ranges.some(([from, to]) => match.index >= from && match.index < to)) continue;
      const start = text.slice(0, match.index);
      const rest = text.slice(end);
      const first = /^[\s\d.)(a-z]{0,6}$/.test(start) && !/[a-z]{2}/.test(start);
      const capitals = /\p{Lu}/u.test(match[0]);
      if (capitals && !hint.capital && !(first && /^\p{Lu}[^\p{Lu}]*$/u.test(match[0]))) continue;
      if (EXPLAINED.test(rest) || !(hint.when ?? after(ALONE))(start, rest)) continue;
      seen.add(hint);
      placed.set(id, [...(placed.get(id) ?? []), { at: end, word: match[0], text: hint[language] }]);
    }
  }
  return placed;
}

const tokens = (text: string) => [...text.matchAll(/[\p{L}\p{N}]+(?:[-'’.,][\p{L}\p{N}]+)*/gu)].map((match) => ({ word: match[0], from: match.index, to: match.index + match[0].length }));

/** The parts of the shown sentence that are not in the original. Neighbouring words become one part. */
export function changedRanges(source: string, shown: string): [from: number, to: number][] {
  if (source === shown) return [];
  const a = tokens(source);
  const b = tokens(shown);
  if (a.length * b.length > 250_000) return [];
  // Longest shared run of words, kept in order. What is left over in the shown sentence is new.
  const best = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i -= 1) for (let j = b.length - 1; j >= 0; j -= 1) best[i]![j] = a[i]!.word === b[j]!.word ? best[i + 1]![j + 1]! + 1 : Math.max(best[i + 1]![j]!, best[i]![j + 1]!);
  const out: [number, number][] = [];
  const mark = (from: number, to: number) => {
    const last = out.at(-1);
    if (last && /^\s+$/.test(shown.slice(last[1], from))) last[1] = to;
    else out.push([from, to]);
  };
  for (let i = 0, j = 0; i < a.length || j < b.length;) {
    if (i < a.length && j < b.length && a[i]!.word === b[j]!.word) { i += 1; j += 1; continue; }
    const [i0, j0] = [i, j];
    while ((i < a.length || j < b.length) && !(i < a.length && j < b.length && a[i]!.word === b[j]!.word)) {
      if (i < a.length && (j === b.length || best[i + 1]![j]! >= best[i]![j + 1]!)) i += 1;
      else j += 1;
    }
    if (j > j0) mark(b[j0]!.from, b[j - 1]!.to);
    // Words were only taken out. Mark the word beside the gap, so the change can still be seen.
    else if (i > i0 && b.length) { const near = b[Math.max(0, j0 - 1)]!; mark(near.from, near.to); }
  }
  return out;
}

export interface Part { kind: 'text' | 'changed' | 'hint'; text: string }
/** Without its hints, the parts always join back into exactly the shown sentence. */
export function sentenceParts(shown: string, changes: readonly (readonly [number, number])[], hints: readonly PlacedHint[]): Part[] {
  const cuts = [...new Set([0, shown.length, ...changes.flat(), ...hints.map((hint) => hint.at)])].sort((a, b) => a - b);
  const parts: Part[] = [];
  cuts.forEach((from, index) => {
    hints.filter((hint) => hint.at === from).forEach((hint) => parts.push({ kind: 'hint', text: hint.text }));
    const to = cuts[index + 1];
    if (to !== undefined && to > from) parts.push({ kind: changes.some(([start, end]) => from >= start && to <= end) ? 'changed' : 'text', text: shown.slice(from, to) });
  });
  return parts;
}
