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
 * What happens to a thing, not what a person must do. "The deposit shall be forfeited" gives nobody a
 * duty, so "shall" means "will" here. The wording rules and the checks share this list.
 */
export const OUTCOMES = 'take effect|be forfeited|be announced|be effective|be deemed|be considered|be valid|be void|be final|be binding|be charged|be imposed|be added|be computed|be calculated|be determined|be credited|be deducted|be suspended|be cancelled|be rejected|be denied|be disqualified|be liable|be responsible|be entitled to|be allowed|be classified|be construed as|be disconnected|be governed|be excluded|be entertained|expire|accrue|lapse|constitute|incur|terminate on|commence on|begin on|end on'.split('|');
/** With "by the board" somebody has to do it, so it stays a duty. */
export const BY_SOMEONE = /^[^.;:]{0,80}?\bby (?:the|a|an|your?|their|his|her|its|our|any|each|all)\b/i;
const OUTCOME = new RegExp(`\\bshall (?=(?:not )?(?:${OUTCOMES.join('|')})\\b)`, 'g');

/**
 * Order matters: longer phrases are taken out first, so "not later than" is read as a time
 * limit and does not also count as a "not". English and Filipino share the same signals.
 */
const SIGNALS: readonly (readonly [Signal | null, RegExp])[] = [
  ['if', /^[\s\d.)(]*should you\b/g],
  ['may', /\b(?:is|are|be) entitled to\b|\b(?:have|has) a right to\b|\breserves? the right to\b/g],
  ['by', /\b(?:not|no) later than\b|\bon or before\b|\bnot after\b|\bat the latest\b|\bhindi (?:lalampas|lalagpas) (?:sa|ng)\b|\b(?:sa|noong) o bago(?: ang| ng)?\b/g],
  ['atLeast', /\b(?:not|no) (?:less|fewer) than\b|\bat least\b|\ba minimum of\b|\bhindi bababa sa\b/g],
  ['atMost', /\b(?:not|no) more than\b|\b(?:must|shall|may|does|do|should|will|can)?\s*not (?:to )?exceed(?:ing)?\b|\bat most\b|\bup to\b|\ba maximum of\b|\bhindi (?:hihigit|lalampas|sosobra) (?:sa|ng)\b/g],
  ['unless', /\bunless\b|\bexcept (?:if|when|where)\b|\bsave where\b|\bmaliban kung\b/g],
  ['except', /\bwith the exception of\b|\bsave for\b|\bexcept(?:ing)?(?: for| that)?\b|\bexclud(?:ing|es?|ed)\b|\bexempt(?:ed|ion|ions|s)?\b|\bother than\b|\bdoes not apply to\b|\bmaliban sa\b|\bliban sa\b/g],
  ['despite', /\bnotwithstanding\b|\bdespite\b|\bregardless of\b|\birrespective of\b|\bsa kabila ng\b/g],
  ['pending', /\bnot yet\b|\b(?:has|have) yet to\b|\bto be announced\b|\bhindi pa\b|\bwala pa(?:ng)?\b/g],
  ['only', /\bonly\b|\bsolely\b|\bexclusively\b|\blamang\b|\blang\b|\btanging\b/g],
  ['noDuty', /\b(?:shall|will|must)?\s*not (?:be )?(?:required|mandatory|compulsory|necessary)(?: to)?\b|\bneed not\b|\b(?:do|does|did) not (?:need|have) to\b|\b(?:hindi|di) (?:na )?(?:kailangan|kailangang|kinakailangan|kinakailangang|obligado)\b/g],
  // "No employee is required to" frees people from a duty. It does not forbid anything.
  ['noDuty', /\b(?:no one|no|nobody|none|neither|nor)\b(?:(?!\b(?:but|and|if)\b)[^.;:¦]){0,80}?\b(?:shall be required|required|obliged|obligated|(?:has|have|need|needs) to)\b|\b(?:walang|wala)\b[^.;:¦]{0,60}?\b(?:kinakailangang?|kailangang?|obligadong?)\b/g],
  // "may not", "must not" and "is not allowed to" all forbid something.
  ['forbid', /\bcannot\b|\b(?:shall|will|must) not be (?:allowed|permitted)(?: to)?\b|\b(?:is|are) not (?:allowed|permitted)(?: to)?\b|\b(?:must|shall|may|can) not\b|\bnot (?:allowed|permitted)\b|\b(?:prohibited|forbidden)\b|\bhindi (?:maaari|maaaring|puwede|puwedeng|pwede|pwedeng|dapat|pinapayagan|pinahihintulutan)\b|\b(?:huwag|bawal|ipinagbabawal)\b/g],
  ['not', /\b(?:not|no|never|none|without|neither|nor)\b|n['’]t\b|\b(?:hindi|wala|walang)\b/g],
  ['must', /\b(?:shall|will|must) be required\b|\b(?:must|shall|mandatory|compulsory|obliged|obligated)\b|\b(?:is|are|be|was|were)?\s*required\b|\b(?:have|has|need|needs) to\b|\b(?:kailangan|kailangang|kinakailangan|kinakailangang|dapat|obligado|nararapat)\b/g],
  ['should', /\bshould\b|\b(?:recommended|advised|encouraged)\b|\b(?:hinihikayat|iminumungkahi|ipinapayo)\b/g],
  ['may', /\b(?:may|might|can|could|optional)\b|\b(?:allowed|permitted|entitled)\b|\b(?:maaari|maaaring|puwede|puwedeng|pwede|pwedeng)\b/g],
  ['if', /\bin the event (?:that|of)\b|\bin case(?: of)?\b|\bprovided (?:that|they|you|it|the)\b|\bon (?:the )?condition that\b|\bas long as\b|\bif\b|\bkung sakali(?:ng)?\b|\bkung\b|\bkapag\b|\bsakaling\b/g],
  ['before', /\bprior to\b|\bbefore\b|\bbago\b/g],
  ['after', /\bsubsequent to\b|\b(?:there)?after\b|\bupon (?:receipt|completion)\b|\bpagkatapos\b|\bmatapos\b/g],
  ['until', /\buntil\b|\bhanggang\b/g],
  ['within', /\bwithin\b|\bsa loob ng\b/g],
  ['approx', /\bapproximately\b|\b(?:about|around)(?= (?:php |₱)?\d)|\bhumigit-kumulang\b/g],
  ['per', /(?<!\bas )\b(?:per|each|every)\b|\b(?:bawat|kada)\b/g],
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
  let rest = maskMonths(text).toLowerCase().replace(/\s+/g, ' ').replace(OUTCOME, (match: string, at: number, whole: string) => (BY_SOMEONE.test(whole.slice(at + match.length)) ? match : 'will ')).replace(/(["”]) shall (?=(?:mean|include)\b)/g, '$1 will ');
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
  'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion trillion milyon milyong bilyon bilyong second third fourth fifth dozen half twice once isa dalawa dalawang tatlo tatlong apat limang lima anim pito walo siyam sampu sampung'.split(' ');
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

const CARDINALS = new Map<string, number>();
'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ').forEach((name, index) => CARDINALS.set(name, index + 1));
'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').forEach((name, index) => CARDINALS.set(name, (index + 2) * 10));
'isang dalawang tatlong apat-na limang anim-na pitong walong siyam-na sampung'.split(' ').forEach((name, index) => CARDINALS.set(name, index + 1));
'dalawampung tatlumpung apatnapung limampung animnapung pitumpung walumpung siyamnapung'.split(' ').forEach((name, index) => CARDINALS.set(name, (index + 2) * 10));
CARDINALS.set('labinlimang', 15);

/** "One hundred twenty" is 120. Returns null when a word is not a plain counting number. */
function spelledValue(words: readonly string[]): number | null {
  let total = 0;
  let part = 0;
  for (const word of words) {
    const value = CARDINALS.get(word);
    if (word === 'and') continue;
    if (word === 'hundred' && part) part *= 100;
    else if (word === 'thousand' && part) { total += part * 1000; part = 0; }
    else if (value && (part % 100 === 0 || (part % 10 === 0 && part % 100 >= 20 && value < 10))) part += value;
    else return null;
  }
  return total + part || null;
}

/**
 * "Thirty (30) days" says one number twice. Returns the places where the words can go, and only when
 * both numbers are equal. "Thirty (60) days" is a mistake the reader has to see.
 */
export function doubledNumbers(text: string): { from: number; to: number; digits: string }[] {
  const found: { from: number; to: number; digits: string }[] = [];
  for (const match of text.matchAll(/((?:\p{L}+(?:-\p{L}+)*\s+)+)\((\d[\d,]*)(\s?%)?\)(?=[\s.,;%-]|$)(?!\s*[\d½¼¾⅓⅔⅛])/giu)) {
    const run = [...match[1]!.matchAll(/\p{L}+(?:-\p{L}+)*/gu)];
    const percent = /^(?:percent|porsiyento|porsiyentong)$/i.test(run.at(-1)![0]);
    if (percent) run.pop();
    let first = run.length;
    const known = (word: string) => CARDINALS.has(word) || /^(?:hundred|thousand|and)$/.test(word) || (word.includes('-') && word.split('-').every((part) => CARDINALS.has(part)));
    while (first > 0 && known(run[first - 1]![0].toLowerCase())) first -= 1;
    while (first < run.length && run[first]![0].toLowerCase() === 'and') first += 1;
    const words = run.slice(first).flatMap((word) => (CARDINALS.has(word[0].toLowerCase()) ? [word[0].toLowerCase()] : word[0].toLowerCase().split('-')));
    // "Ten and twenty (20)" is two numbers. "And" belongs to a number only after hundred or thousand.
    if (words.some((word, index) => word === 'and' && !/^(?:hundred|thousand)$/.test(words[index - 1] ?? ''))) continue;
    if (!words.length || /^(?:an?|hundred|thousand|no|number|million)$/i.test(run[first - 1]?.[0] ?? '') && !/^an$/i.test(run[first - 1]?.[0] ?? '')) continue;
    if (percent !== Boolean(match[3]) || spelledValue(words) !== Number(match[2]!.replace(/,/g, ''))) continue;
    // "One (1) 1/2 inch pipe" must not become "1 1/2 inch pipe". The same goes for a number just before.
    if (/\d\s*$/.test(text.slice(0, match.index + run[first]!.index))) continue;
    found.push({ from: match.index + run[first]!.index, to: match.index + match[0].length, digits: `${match[2]}${match[3] ? '%' : ''}` });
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

/** Damaged files can hold one "word" of many thousands of letters. Searching it takes longer and longer, and freezes the page. */
const LONGEST_WORD = 1000;
/** The text with the middle of each such word left out, for rules that only look for something. */
export const clipWords = (text: string) =>
  text.replace(/(?<!\S)\S+/g, (word) => (word.length > LONGEST_WORD ? `${word.slice(0, 500)} ${word.slice(-500)}` : word));
/** No sentence that a person wrote. It is shown as it is, without easier words or hints. */
export const unreadable = (text: string) => text.length > 10_000 || clipWords(text) !== text;
const ADDRESS = /[^\s<>()"“”]*(?:@|:\/\/|\bwww\.)[^\s<>()"“”]*|\b[\w-]+(?:\.[\w-]+)*\.(?:com|org|net|gov|edu|ph|info|io|example)\b[^\s<>()"“”]*|\b[\w-]+\.(?:pdf|docx?|xlsx?|jpe?g|png|txt|zip)\b/gi;
/** Where email addresses, web addresses and file names are. One changed letter could send private papers to a stranger. */
export const addressRanges = (text: string): [from: number, to: number][] =>
  // No address holds a space, so each word is searched alone. A longer one than any real word is left alone as a whole.
  [...text.matchAll(/\S+/g)].flatMap(({ 0: word, index }): [number, number][] =>
    word.length > LONGEST_WORD
      ? [[index, index + word.length]]
      : [...word.matchAll(ADDRESS)].map((match) => [index + match.index, index + match.index + match[0].length]));
const addresses = (text: string) => (text.match(ADDRESS) ?? []).map((value) => value.replace(/[.,;:!?]+$/, '').toLowerCase()).sort().join(' ');

/** Numbers in reading order, so two amounts cannot trade places unnoticed. */
const sequence = (text: string) =>
  (text.toLowerCase().match(new RegExp(`\\d[\\d,.:/-]*|${NUMBER_WORD.source}`, 'g')) ?? []).map(cleanNumber).join(' ');

/**
 * Number words in both languages, so "limang araw" and "ten days" can be compared. "One" and "first"
 * are left out: "isang" also means "a".
 */
const WORD_VALUES = new Map<string, number>();
{
  const add = (value: number, names: string) => { for (const name of names.split(' ')) WORD_VALUES.set(name, value); };
  const units = ['', 'isa', 'dalawa', 'tatlo', 'apat', 'lima', 'anim', 'pito', 'walo', 'siyam'];
  const english = ' two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
  english.forEach((name, index) => { if (name) add(index + 1, name); });
  'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').forEach((name, index) => add((index + 2) * 10, name));
  'second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split(' ').forEach((name, index) => add(index + 2, name));
  const linked = (name: string) => (/[aeiou]$/.test(name) ? `${name} ${name}ng` : name);
  units.forEach((name, value) => {
    if (value > 1) add(value, linked(name));
    if (value > 1) add(value, `ika${name} ika-${name} ika${name}ng ikalawang ikalawa`.split(' ').filter((word) => value === 2 || !word.startsWith('ikalawa')).join(' '));
    if (value) add(10 + value, linked(`labing-${name}`) + ' ' + linked(`labing${name}`) + ' ' + linked(`labin${name}`));
  });
  add(12, 'labindalawa labindalawang'); add(13, 'labintatlo labintatlong');
  add(2, 'pangalawa pangalawang twice'); add(3, 'pangatlo pangatlong ikatlo ikatlong thrice'); add(4, 'pang-apat ikaapat');
  add(10, 'sampu sampung diyes'); add(20, 'dalawampu dalawampung'); add(30, 'tatlumpu tatlumpung'); add(40, 'apatnapu apatnapung'); add(50, 'limampu limampung');
  add(60, 'animnapu animnapung'); add(70, 'pitumpu pitumpung'); add(80, 'walumpu walumpung'); add(90, 'siyamnapu siyamnapung');
  'dos tres kuwatro singko sais siyete otso nuwebe'.split(' ').forEach((name, index) => add(index + 2, name)); add(4, 'kwatro');
  'onse dose trese katorse kinse disisais disisiyete disiotso disinuwebe'.split(' ').forEach((name, index) => add(index + 11, name));
  'bente treynta kuwarenta singkuwenta sisenta sitenta otsenta nobenta'.split(' ').forEach((name, index) => add((index + 2) * 10, name));
  add(20, 'beinte'); add(30, 'trenta'); add(40, 'kwarenta'); add(50, 'singkwenta');
  add(0.5, 'half kalahati kalahating'); add(12.5, 'dozen dosena dosenang');
  add(100, 'hundred daan daang sandaan sandaang'); add(1e3, 'thousand libo libong sanlibo sanlibong');
  add(1e6, 'million milyon milyong'); add(1e9, 'billion bilyon bilyong'); add(1e12, 'trillion trilyon trilyong');
}
/** Every number in order. "Five (5) days" counts once, and "twenty-five" is one number. */
function anyLanguageNumbers(text: string): string {
  const found: string[] = [];
  let tens = 0;
  for (const word of text.toLowerCase().replace(/['’]t\s+/g, '-').match(/\d[\d,.:/-]*|\p{L}+(?:-\p{L}+)*/gu) ?? []) {
    const whole = WORD_VALUES.get(word);
    const values = /\d/.test(word) ? [cleanNumber(word)] : whole !== undefined ? [whole] : word.split('-').map((part) => (part === 'one' || part === 'isa' || part === 'isang' ? 1 : WORD_VALUES.get(part))).filter((value) => value !== undefined);
    // "One" and "one-time" say nothing here. "Twenty-one" and "twenty one" do.
    if (!values.length || (values.length === 1 && values[0] === 1 && !tens)) { tens = 0; continue; }
    for (const value of values) {
      if (tens && typeof value === 'number' && value > 0 && value < 10) { found[found.length - 1] = String(tens + value); tens = 0; continue; }
      tens = typeof value === 'number' && value >= 20 && value < 100 ? value : 0;
      if (found.at(-1) !== String(value)) found.push(String(value));
    }
    if (word.includes('-')) tens = 0;
  }
  return found.join(' ');
}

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
