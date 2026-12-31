import type { MeaningProblem } from './types';

/**
 * Compares the facts carried by two sentences. It looks at signals a careful reader would
 * check: numbers, units, "not", "must", "may", conditions, exceptions, limits and names.
 *
 * It can miss a change of meaning. A pass means "these checks found nothing", never "this is
 * correct", and the interface has to say so.
 */

type Signal =
  | 'by' | 'atLeast' | 'atMost' | 'unless' | 'except' | 'despite' | 'only' | 'pending'
  | 'forbid' | 'noDuty' | 'not' | 'must' | 'should' | 'may' | 'if' | 'before' | 'after' | 'until' | 'within' | 'approx' | 'per' | 'or';

/**
 * Order matters: longer phrases are taken out first, so "not later than" is read as a time
 * limit and does not also count as a "not". English and Filipino share the same signals.
 */
const SIGNALS: readonly (readonly [Signal | null, RegExp])[] = [
  // A rule starting is not somebody's duty. "Shall commence work" is, so it stays a "must".
  [null, /\bshall take effect\b/g],
  ['by', /\b(?:not|no) later than\b|\bon or before\b|\bnot after\b|\bat the latest\b|\bhindi (?:lalampas|lalagpas) (?:sa|ng)\b|\b(?:sa|noong) o bago(?: ang| ng)?\b/g],
  ['atLeast', /\b(?:not|no) (?:less|fewer) than\b|\bat least\b|\ba minimum of\b|\bhindi bababa sa\b/g],
  ['atMost', /\b(?:not|no) more than\b|\b(?:must|shall|may|does|do|should|will|can)?\s*not (?:to )?exceed(?:ing)?\b|\bat most\b|\bup to\b|\ba maximum of\b|\bhindi (?:hihigit|lalampas|sosobra) (?:sa|ng)\b/g],
  ['unless', /\bunless\b|\bexcept (?:if|when|where)\b|\bsave where\b|\bmaliban kung\b/g],
  ['except', /\bwith the exception of\b|\bexcept(?:ing)?(?: for| that)?\b|\bexclud(?:ing|es?|ed)\b|\bexempt(?:ed|ion|ions|s)?\b|\bother than\b|\bdoes not apply to\b|\bmaliban sa\b|\bliban sa\b/g],
  ['despite', /\bnotwithstanding\b|\bdespite\b|\bregardless of\b|\birrespective of\b|\bsa kabila ng\b/g],
  ['pending', /\bnot yet\b|\b(?:has|have) yet to\b|\bto be announced\b|\bhindi pa\b|\bwala pa(?:ng)?\b/g],
  ['only', /\bonly\b|\bsolely\b|\bexclusively\b|\blamang\b|\btanging\b/g],
  ['noDuty', /\b(?:shall|will|must)?\s*not (?:be )?(?:required|mandatory|compulsory|necessary)(?: to)?\b|\bneed not\b|\b(?:do|does|did) not (?:need|have) to\b|\b(?:hindi|di) (?:na )?(?:kailangan|kailangang|kinakailangan|kinakailangang|obligado)\b/g],
  // "No employee is required to" frees people from a duty. It does not forbid anything.
  ['noDuty', /\b(?:no one|no|nobody|none|neither|nor)\b(?:(?!\b(?:but|and|if)\b)[^.;:¦]){0,80}?\b(?:shall be required|required|obliged|obligated|(?:has|have|need|needs) to)\b|\b(?:walang|wala)\b[^.;:¦]{0,60}?\b(?:kinakailangang?|kailangang?|obligadong?)\b/g],
  // "may not", "must not" and "is not allowed to" all forbid something.
  ['forbid', /\bcannot\b|\b(?:shall|will|must) not be (?:allowed|permitted)(?: to)?\b|\b(?:is|are) not (?:allowed|permitted)(?: to)?\b|\b(?:must|shall|may|can) not\b|\bnot (?:allowed|permitted)\b|\b(?:prohibited|forbidden)\b|\bhindi (?:maaari|maaaring|puwede|puwedeng|pwede|pwedeng|dapat|pinapayagan|pinahihintulutan)\b|\b(?:huwag|bawal|ipinagbabawal)\b/g],
  ['not', /\b(?:not|no|never|none|without|neither|nor)\b|n['’]t\b|\b(?:hindi|wala|walang)\b/g],
  ['must', /\b(?:shall|will|must) be required\b|\b(?:must|shall|mandatory|compulsory|obliged|obligated)\b|\b(?:is|are|be|was|were)?\s*required\b|\b(?:have|has|need|needs) to\b|\b(?:kailangan|kailangang|kinakailangan|kinakailangang|dapat|obligado|nararapat)\b/g],
  ['should', /\bshould\b|\b(?:recommended|advised|encouraged)\b|\b(?:hinihikayat|iminumungkahi|ipinapayo)\b/g],
  ['may', /\b(?:may|might|can|could|optional)\b|\b(?:allowed|permitted|entitled)\b|\b(?:maaari|maaaring|puwede|puwedeng|pwede|pwedeng)\b/g],
  ['if', /\bin the event (?:that|of)\b|\bin case(?: of)?\b|\bprovided that\b|\bon (?:the )?condition that\b|\bas long as\b|\bif\b|\bkung sakali(?:ng)?\b|\bkung\b|\bkapag\b|\bsakaling\b/g],
  ['before', /\bprior to\b|\bbefore\b|\bbago\b/g],
  ['after', /\bsubsequent to\b|\b(?:there)?after\b|\bupon (?:receipt|completion)\b|\bpagkatapos\b|\bmatapos\b/g],
  ['until', /\buntil\b|\bhanggang\b/g],
  ['within', /\bwithin\b|\bsa loob ng\b/g],
  ['approx', /\bapproximately\b|\b(?:about|around)(?= (?:php |₱)?\d)|\bhumigit-kumulang\b/g],
  ['per', /\b(?:per|each|every)\b|\b(?:bawat|kada)\b/g],
  ['or', /\bor\b|\bo\b/g],
];

const PROBLEM: Record<Signal, MeaningProblem> = {
  by: 'limit', atLeast: 'limit', atMost: 'limit', within: 'limit', only: 'exception',
  unless: 'exception', except: 'exception', despite: 'exception', pending: 'uncertainty',
  forbid: 'negation', noDuty: 'negation', not: 'negation', must: 'obligation', should: 'advice', may: 'permission', if: 'condition',
  before: 'time', after: 'time', until: 'time', approx: 'uncertainty', per: 'unit', or: 'condition',
};

const MONTH = 'January|February|March|April|May|June|July|August|September|October|November|December';
/** The month May must not be read as the permission "may". */
const maskMonths = (text: string) =>
  text
    .replace(/\bMay(?=\s+\d)/g, 'Month5')
    .replace(/(\d(?:st|nd|rd|th)?\s+)May\b/g, '$1Month5')
    .replace(/\b(in|of|until|by|before|after|since|from|to|and|early|late) May\b/g, '$1 Month5');

export function signals(text: string): Map<Signal, number> {
  let rest = maskMonths(text).toLowerCase().replace(/\s+/g, ' ');
  const found = new Map<Signal, number>();
  for (const [signal, pattern] of SIGNALS) {
    rest = rest.replace(pattern, () => {
      if (signal) found.set(signal, (found.get(signal) ?? 0) + 1);
      return ' ¦ ';
    });
  }
  return found;
}

const NUMBER_WORDS =
  'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million half twice once isa dalawa dalawang tatlo tatlong apat limang lima anim pito walo siyam sampu sampung'.split(' ');
const NUMBER_WORD = new RegExp(`\\b(?:${NUMBER_WORDS.join('|')})\\b`, 'g');

const cleanNumber = (value: string) => value.replace(/,(?=\d{3}\b)/g, '').replace(/[.,:]+$/, '');

/** Digits, written-out numbers, month names and weekdays. */
export function numbers(text: string): Set<string> {
  const found = new Set<string>();
  for (const value of text.match(/\d[\d,.:/-]*/g) ?? []) found.add(cleanNumber(value));
  for (const value of text.toLowerCase().match(NUMBER_WORD) ?? []) found.add(value);
  for (const value of text.match(new RegExp(`\\b(?:${MONTH}|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)s?\\b`, 'g')) ?? []) {
    if (value === 'May' && !/\bMay\b/.test(text.replace(/^May\b/, ''))) continue;
    found.add(value.toLowerCase());
  }
  return found;
}

const UNIT_WORDS: Record<string, string> = {
  '%': 'percent', percent: 'percent', porsiyento: 'percent', porsyento: 'percent', pesos: 'peso', peso: 'peso', piso: 'peso',
  day: 'day', days: 'day', araw: 'day', week: 'week', weeks: 'week', linggo: 'week', month: 'month', months: 'month', buwan: 'month', buwang: 'month',
  year: 'year', years: 'year', taon: 'year', taong: 'year', hour: 'hour', hours: 'hour', oras: 'hour', minute: 'minute', minutes: 'minute', minuto: 'minute',
  km: 'km', kilometers: 'km', kg: 'kg', kilograms: 'kg', mg: 'mg', ml: 'ml', am: 'am', 'a.m': 'am', pm: 'pm', 'p.m': 'pm',
};

/** A number together with what it counts, so 30 days cannot quietly become 30 weeks. */
export function units(text: string): Set<string> {
  const found = new Set<string>();
  const pattern = /(₱|php|p(?=\d)|usd|\$)?\s?(\d[\d,.:]*)\)?(?:\s*(?:calendar|working|business)\s+)?\s*(%|[a-z.]+)?/gi;
  for (const match of text.matchAll(pattern)) {
    const value = cleanNumber(match[2]!);
    if (match[1]) found.add(`${/usd|\$/i.test(match[1]) ? 'usd' : 'peso'}:${value}`);
    const unit = UNIT_WORDS[(match[3] ?? '').toLowerCase().replace(/\.$/, '')];
    if (unit) found.add(`${unit}:${value}`);
  }
  for (const word of ['working', 'business', 'calendar', 'consecutive']) {
    if (new RegExp(`\\b${word} (?:day|week|month|hour)`, 'i').test(text)) found.add(`kind:${word}`);
  }
  return found;
}

/** Capitalized words inside a sentence, and all-capital abbreviations. */
export function names(text: string): Set<string> {
  const found = new Set<string>();
  for (const match of text.matchAll(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’&-]*/gu)) {
    const word = match[0];
    const before = text.slice(0, match.index).trimEnd();
    const startsSentence = before === '' || /[.!?:|]["'”’)]*$/.test(before) || /["“‘(]$/.test(before);
    const acronym = /^[\p{Lu}\p{N}]*\p{Lu}[\p{Lu}\p{N}&-]+$/u.test(word);
    if (acronym || (/^\p{Lu}/u.test(word) && !startsSentence && word.length > 1)) found.add(word.toLowerCase());
  }
  return found;
}

const ADDRESS = /[^\s<>()"“”]*(?:@|:\/\/|\bwww\.)[^\s<>()"“”]*|\b[\w-]+(?:\.[\w-]+)*\.(?:com|org|net|gov|edu|ph|info|io|example)\b[^\s<>()"“”]*|\b[\w-]+\.(?:pdf|docx?|xlsx?|jpe?g|png|txt|zip)\b/gi;
/** Where email addresses, web addresses and file names are. One changed letter could send private papers to a stranger. */
export const addressRanges = (text: string) => [...text.matchAll(ADDRESS)].map((match) => [match.index, match.index + match[0].length] as const);
const addresses = (text: string) => (text.match(ADDRESS) ?? []).map((value) => value.replace(/[.,;:!?]+$/, '').toLowerCase()).sort().join(' ');

/** Numbers in reading order, so two amounts cannot trade places unnoticed. */
const sequence = (text: string) =>
  (text.toLowerCase().match(new RegExp(`\\d[\\d,.:/-]*|${NUMBER_WORD.source}`, 'g')) ?? []).map(cleanNumber).join(' ');

/** Number words in both languages, so "limang araw" and "ten days" can be compared. "One" is left out: it is also "a". */
const WORD_VALUES = new Map(
  'two dalawa dalawang=2|three tatlo tatlong=3|four apat=4|five lima limang=5|six anim=6|seven pito pitong=7|eight walo walong=8|nine siyam=9|ten sampu sampung=10|eleven labing-isa labing-isang=11|twelve labindalawa labindalawang=12|fifteen labinlima labinlimang=15|twenty dalawampu dalawampung=20|thirty tatlumpu tatlumpung=30|forty apatnapu apatnapung=40|fifty limampu limampung=50|sixty animnapu animnapung=60|ninety siyamnapu siyamnapung=90|half kalahati kalahating=half|hundred daan daang sandaan sandaang=100|thousand libo libong sanlibo sanlibong=1000'
    .split('|').flatMap((group) => { const [names, value] = group.split('='); return names!.split(' ').map((name) => [name, value!] as const); }),
);
/** Every number in order. "Five (5) days" counts once. */
const anyLanguageNumbers = (text: string) =>
  (text.toLowerCase().match(/\d[\d,.:/-]*|[\p{L}-]+/gu) ?? []).map((word) => (/\d/.test(word) ? cleanNumber(word) : WORD_VALUES.get(word))).filter((value, index, all) => value !== undefined && value !== all.slice(0, index).findLast((earlier) => earlier !== undefined)).join(' ');

const differs = (a: Set<string>, b: Set<string>) => a.size !== b.size || [...a].some((value) => !b.has(value));

export interface CompareOptions {
  /** Skips checks that cannot work across languages, such as "or", which has other uses in Filipino. */
  translated?: boolean;
}

export function compareMeaning(source: string, output: string, options: CompareOptions = {}): MeaningProblem[] {
  const problems = new Set<MeaningProblem>();
  const digits = (set: Set<string>) => new Set([...set].filter((value) => /\d/.test(value)));
  const sourceNumbers = options.translated ? digits(numbers(source)) : numbers(source);
  const outputNumbers = options.translated ? digits(numbers(output)) : numbers(output);
  if (differs(sourceNumbers, outputNumbers)) problems.add('number');
  if (options.translated ? anyLanguageNumbers(source) !== anyLanguageNumbers(output) : sequence(source) !== sequence(output)) problems.add('number');
  if (differs(units(source), units(output))) problems.add('unit');
  if (addresses(source) !== addresses(output)) problems.add('address');

  const before = signals(source);
  const after = signals(output);
  for (const signal of new Set([...before.keys(), ...after.keys()])) {
    if (options.translated && signal === 'or') continue;
    if ((before.get(signal) ?? 0) !== (after.get(signal) ?? 0)) problems.add(PROBLEM[signal]);
  }

  const lower = output.toLowerCase();
  for (const name of names(source)) if (!lower.includes(name)) problems.add('name');
  const sourceLower = source.toLowerCase();
  for (const name of names(output)) if (!sourceLower.includes(name)) problems.add('name');
  return [...problems];
}
