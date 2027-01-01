import { placeHints } from './hints';
import { detectLanguage } from './language';
import { compareMeaning } from './meaning';
import { reword } from './plain';
import { splitSentences } from './segment';

/**
 * Checks for a person's own writing. Fixed rules only, no AI.
 * Each check must be right nearly every time it speaks: a wrong correction teaches a wrong rule.
 * Anything that needs a sense of grammar or meaning is left out, and the page says so.
 */
export const SLIPS = ['spelling', 'repeat', 'space', 'punctuation', 'capital', 'article', 'phrase'] as const;
export const EASIER = ['long', 'simpler', 'explain'] as const;
export type WritingKind = (typeof SLIPS)[number] | (typeof EASIER)[number];

export interface Finding {
  kind: WritingKind;
  from: number;
  to: number;
  /** What to put there instead. Missing when only the writer can decide. */
  fix?: string;
  /** A number of words, or a short meaning. */
  note?: string;
}

/** Sentences above this many words are hard to follow. Common plain-language guidance says 25. */
export const LONG_SENTENCE = 25;

/** Only misspellings that are not words in themselves, in British or American English or in Filipino. */
const SPELLING: Record<string, string> = Object.fromEntries(`
accomodate accommodate|accomodation accommodation|acheive achieve|adress address|agressive aggressive|alot a lot|arguement argument|begining beginning|beleive believe|benificial beneficial
commitee committee|comittee committee|completly completely|concious conscious|definately definitely|dissapear disappear|dissapointed disappointed|embarass embarrass|enviroment environment
existance existence|experiance experience|familar familiar|finaly finally|foriegn foreign|goverment government|grammer grammar|garantee guarantee|garanteed guaranteed|happend happened|immediatly immediately
independant independent|intrest interest|irregardless regardless|knowlege knowledge|liason liaison|lisence license|maintainance maintenance|managment management|neccessary necessary|necesary necessary
noticable noticeable|occassion occasion|occured occurred|occurence occurrence|oppurtunity opportunity|payement payment|perminent permanent|persue pursue|posession possession|prefered preferred
priviledge privilege|probaly probably|publically publicly|questionaire questionnaire|reciept receipt|recieve receive|recieved received|reccomend recommend|recomend recommend|refered referred
relevent relevant|responsability responsibility|seperate separate|seperately separately|sincerly sincerely|succesful successful|successfull successful|suprise surprise|thier their
tommorow tomorrow|tommorrow tomorrow|tomorow tomorrow|transfered transferred|truely truly|unfortunatly unfortunately|untill until|usefull useful|wich which|wierd weird|writting writing
`.trim().split(/[\n|]/).map((pair) => [pair.slice(0, pair.indexOf(' ')), pair.slice(pair.indexOf(' ') + 1)]));
/** An accent can be its own character after the letter, so it counts as part of the word. */
const START = String.raw`(?<![\p{L}\p{M}\p{N}@_'’-])`;
const END = String.raw`(?![\p{L}\p{M}\p{N}@_-])`;
const words = (list: string) => list.trim().split(/\s+/).join('|');
const SPELLING_PATTERN = new RegExp(`${START}(?:${Object.keys(SPELLING).join('|')})${END}`, 'giu');

/** Doubles of other words can be right: "that that", "what it was was", "looked at at noon", "the OR or the ICU". */
const REPEATED = new RegExp(`${START}(the|a|an|and|of|your|our|their|ng|mga|sa|ang)((?: {1,3})\\1)+${END}(?! course)`, 'gu');

/**
 * A or an depends on the sound, which spelling does not show. So only these words are checked,
 * and initials, names and words from other languages are left alone.
 */
const TAKES_AN = words(`
accident account active actual additional address adult advance advantage agreement airport alternative amount animal announcement answer apartment apology apple applicant application appointment argument arrangement article
assignment assistant association attempt attorney author automatic available average early easier easy effect effective effort egg elderly electric electronic email emergency employee employer empty engineer english entire entrance entry envelope
equal error essay estimate evening event exact exam example excellent exciting expensive experience expert explanation extra hour honest honor honour heir idea identity illness immediate important impossible improvement incident income incomplete
incorrect increase independent individual initial injury insurance interest interesting internal international internet interview investment invitation invoice island issue item office officer official old online only open opening operation
opinion opportunity option orange order ordinary organization organisation original outdoor outside oven overdue owner ugly umbrella uncle unable understanding unexpected unfair unhappy unknown unpaid unsafe unusual update upper urgent
`);
const TAKES_A = words(`
unicorn uniform union unique unit united universal university usable used useful user usual european one bad bank bed better big bill birthday book box boy break brother building bus business call car card case cat certain chair chance change chat check child city class clean
clear client clinic close clinic code college common community company complete computer copy couple course customer date daughter day deadline decision deposit detailed difference different difficult discount doctor document dog door driver family farm
father few file final fine first form formal free friend full fun game gift girl good government great group guide happy hard holiday home hospital house husband job key kind large late lawyer leader lease letter library license licence list little local
long lot loud man manager map medical medicine meeting member message minor minute mistake month mother nation national new nice normal note notice number nurse page paper parent park part party passport patient payment pen pencil permit person phone
photo picture place plan police policy poor possible present previous price print private problem process product program project public purchase question quick quiet quote reason receipt recent record refund regular reminder rent reply report
request resident response room rule safe sample schedule school second seller separate serious service short sick simple single sister site small special staff standard statement store story strong student supervisor table taxi teacher team temporary
tenant test ticket town train trip valid vehicle very visit visitor wallet warning water website week wife witness woman worker written wrong year yellow young
`);
/** "An" is often a slip for "and", as in "a pen an paper". So "an" becomes "a" only after words that cannot end a list. */
const LEADS_IN = /(?:^|[^\p{L}])(?:is|was|be|been|being|for|from|have|has|had|having|need|needs|needed|want|wants|buy|with|without|as|in|at|on|to|of|by|into|not|such|like|get|got|find|found|write|wrote|send|sent|see|saw|give|gave|make|made|am|are|were|there's|it's|that's|he's|she's)\s+$/iu;
/** "Mr. Ang": the full stop after a title does not start a sentence. */
const TITLE = /(?:^|[^\p{L}])(?:mrs?|ms|dra?|gng?|g|bb|atty|engr|arch|prof|hon|rev|fr|sr|jr|sta?|sto|sen|gov|gen|capt|col|sgt|lt|brgy|kap|kag|rep|sec|no)\. {0,2}$/iu;
/** "Plan a", "Vitamin a": here the letter is a name. */
const LABEL = /(?:^|[^\p{L}])(?:annex|appendix|article|blood|building|category|choose|class|column|exhibit|figure|gate|terminal|wing|shift|batch|zone|block|lane|form|grade|group|hepatitis|influenza|item|letter|level|line|option|page|paragraph|part|plan|point|room|row|section|series|set|side|step|table|team|type|unit|variable|vitamin|ward)\s+$/iu;
const ARTICLE = new RegExp(`${START}(?:([Aa])( {1,3})(${TAKES_AN})|([Aa]n)( {1,3})(${TAKES_A}))${END}`, 'gu');

/** The words that clearly begin a new sentence. After any other word the stop may belong to a short form, as in "Ave. and". */
const NEW_SENTENCE = new RegExp(`(?<=(?<![\\p{L}\\p{M}\\p{N}'’.@/-])(\\p{Ll}{5,})[.] {1,2})(?:please|the|we|you|they|it|this|there|he|she|thank|if|my|our|your)${END}(?= )`, 'gu');
const SHORT_FORM = /^(?:approx|assoc|assn|incl|excl|admin|contd|engrs?|messrs|govt|natl|intl|hosp|subdv?|subd|phils?|depts?|bldgs?|tbsps?|univ|extn|mktg|acctg|scheds?|appts?|accts?|recpts?|secty|brgys?)$/;

const LONE_I = new RegExp(`(?<=(?:^|\\n|[.!?] |, |(?<![\\p{L}\\p{M}\\p{N}'’-])(?:[Aa]nd|[Bb]ut|[Bb]ecause|that|[Ii]f|[Ww]hen|[Ww]hat|[Ss]o|[Aa]s|which|who|[Tt]hen|[Ss]ince|[Uu]ntil|[Bb]efore|[Aa]fter|[Ww]hile|[Ww]here|[Hh]ow|[Ww]hy|[Mm]aybe|[Yy]es|[Hh]i|[Hh]ello|[Ss]orry|think|hope|know|believe) ))i(?=['’](?:m|ll|ve|d)${END}| (?:am|have|had|will|would|was|think|need|want|can|cannot|could|should|hope|know|did|do|got|went|live|love|like|feel|believe|work|received|sent|paid|asked|called|left|saw)${END})`, 'gu');

const SHOULD_OF = new RegExp(`${START}(could|should|would|must)(n['’]t)?( {1,3})(of)(?= (?:been|gone|done|known|had|called|told|taken|made|come|seen|said|asked|sent|given|paid|gotten|thought|waited|checked|left|brought|helped|tried|happened|written|read|stayed|finished)${END})`, 'giu');

/** Someone's exact words, and anything that looks like an address, a file name or code. */
function lockedRanges(text: string): (readonly [number, number])[] {
  const ranges: (readonly [number, number])[] = [...text.matchAll(/"(?:[^"\n]|\n(?!\s*\n)){1,500}"|“(?:[^”\n]|\n(?!\s*\n)){1,1000}|(?<![\p{L}\p{N}])‘[^’\n]{1,200}’(?!\p{L})|`[^`\n]{1,500}`/gu)].map((match) => [match.index, match.index + match[0].length]);
  for (const match of text.matchAll(/\S+/g)) if (/[@\\_<>{}=]|:\/\/|[\p{L}\p{N}][./][\p{L}\p{N}]/u.test(match[0])) ranges.push([match.index, match.index + match[0].length]);
  for (const match of text.matchAll(/(?:\S{1,60} )?\[sic\]/g)) ranges.push([match.index, match.index + match[0].length]);
  return ranges;
}

/** How a word is written when it replaces another: keeps a capital first letter or all capitals. */
const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
const like = (model: string, word: string) => (model.length > 1 && model === model.toUpperCase() ? word.toUpperCase() : /^\p{Lu}/u.test(model) ? capitalize(word) : word);

/** Joins a line that was only cut to fit the page. The text keeps its length, so positions stay true. */
function unwrap(text: string): string[] {
  const out: string[] = [];
  let previous = '';
  for (const line of text.split('\n')) {
    if (previous.length >= 60 && /[^\s.!?:;]$/.test(previous) && /^\p{Ll}/u.test(line)) out[out.length - 1] += ` ${line}`;
    else out.push(line);
    previous = line;
  }
  return out;
}

export interface PlacedSentence { text: string; from: number }
export function sentencesOf(text: string): PlacedSentence[] {
  const out: PlacedSentence[] = [];
  let lineStart = 0;
  for (const line of unwrap(text)) {
    let cursor = 0;
    for (const sentence of splitSentences(line)) {
      const at = line.indexOf(sentence, cursor);
      cursor = at + sentence.length;
      out.push({ text: sentence, from: lineStart + at });
    }
    lineStart += line.length + 1;
  }
  return out;
}
export const wordCount = (text: string) => text.match(/[\p{L}\p{M}\p{N}]+(?:['’.,-][\p{L}\p{M}\p{N}]+)*/gu)?.length ?? 0;

/** These swaps are right in official documents, but have other senses in ordinary writing. */
const UNSURE_SWAP = /^(?:modif|notif|beverage|purchased)/i;
/** No word is this long. It is pasted data, and the wording rules are slow on it. */
const UNBROKEN = /\S{200}/;

export function checkWriting(text: string, hintLanguage: 'en' | 'fil' = 'en'): Finding[] {
  const found: Finding[] = [];
  const locked = lockedRanges(text);
  const closed = new Uint8Array(text.length + 1);
  for (const [from, to] of locked) closed.fill(1, from, to);
  const add = (finding: Finding) => { if (!closed.subarray(finding.from, finding.to).includes(1)) found.push(finding); };
  const each = (pattern: RegExp, judge: (match: RegExpExecArray) => Pick<Finding, 'kind' | 'fix'> | null) => {
    for (const match of text.matchAll(pattern)) {
      const result = judge(match);
      if (result) add({ from: match.index, to: match.index + match[0].length, ...result });
    }
  };
  const before = (match: RegExpExecArray) => text.slice(Math.max(0, match.index - 60), match.index);
  const after = (match: RegExpExecArray) => text.slice(match.index + match[0].length, match.index + match[0].length + 60);
  const opens = (match: RegExpExecArray) => !TITLE.test(before(match)) && /(?:^|\n|[.!?]["”’)]? {1,2})[ \t]*(?:[-*•] )?$/.test(before(match));

  each(SPELLING_PATTERN, (match) => {
    const word = match[0];
    // One capital letter inside a sentence, or before another capital, may be a name such as a company.
    const capital = /^\p{Lu}[^\p{Lu}]*$/u.test(word);
    return capital && (!opens(match) || /^ \p{Lu}/u.test(after(match))) ? null : { kind: 'spelling', fix: like(word, SPELLING[word.toLowerCase()]!) };
  });
  each(REPEATED, (match) => ({ kind: 'repeat', fix: match[1]! }));
  each(new RegExp(`(?<=(?:^|\\n|[.!?] {1,2}))(The|An|And|Your|Our|Their|Mga|Sa) (the|an|and|your|our|their|mga|sa)${END}`, 'gu'), (match) => (match[1]!.toLowerCase() === match[2] && opens(match) ? { kind: 'repeat', fix: match[1]! } : null));
  each(ARTICLE, (match) => {
    const article = match[1] ?? match[4]!;
    if ((/^A/.test(article) && !opens(match)) || LABEL.test(before(match))) return null;
    if (match[4] && !opens(match) && !LEADS_IN.test(before(match))) return null;
    return { kind: 'article', fix: match[1] ? `${match[1]}n ${match[3]}` : `${match[4]![0]} ${match[6]}` };
  });
  each(NEW_SENTENCE, (match) => (SHORT_FORM.test(match[1]!) ? null : { kind: 'capital', fix: capitalize(match[0]) }));
  each(LONE_I, () => ({ kind: 'capital', fix: 'I' }));
  each(SHOULD_OF, (match) => ({ kind: 'phrase', fix: `${match[1]}${match[2] ?? ''} ${match[4] === 'OF' ? 'HAVE' : 'have'}` }));

  // Spaces and commas carry meaning in lists, tables and code, so only lines that read as a sentence are checked.
  let start = 0;
  for (const line of text.split('\n')) {
    const gaps = line.match(/(?<=\S) {2,}(?=\S)/g) ?? [];
    const tight = line.match(/,(?=[^\s,])(?!\d)/g) ?? [];
    if (!/[\t|]/.test(line) && line.trim().split(/\s+/).length >= 3) {
      const inLine = (pattern: RegExp, kind: WritingKind, fix: string) => { for (const match of line.matchAll(pattern)) add({ kind, from: start + match.index, to: start + match.index + match[0].length, fix }); };
      if (gaps.length === 1 && line.trim().split(/\s+/).length >= 5) inLine(/(?<=[\p{L}\p{M},;]) {2,3}(?=\p{Ll})/gu, 'space', ' ');
      inLine(/(?<=\p{L}[\p{L}\p{M}]+)(?<! (?:marked|key|sign|symbol|press|type|called|letter)) +(?=,(?: |$)|[!?](?:$| \p{Lu}))/giu, 'space', '');
      if (tight.length === 1) inLine(/(?<= \p{Ll}{3,}),(?=\p{Ll}{2,}(?: |$))/gu, 'space', ', ');
      if (!tight.length) inLine(/(?<=\p{L}[\p{L}\p{M}]),,(?= |$)/gu, 'punctuation', ',');
    }
    start += line.length + 1;
  }

  const sentences = sentencesOf(text);
  for (const { text: sentence, from } of sentences) {
    const words = wordCount(sentence);
    if (words > LONG_SENTENCE) found.push({ kind: 'long', from, to: from + sentence.length, note: String(words) });
    if (UNBROKEN.test(sentence)) continue;
    const own = detectLanguage(sentence);
    const language = own === 'fil' ? 'fil' : 'en';
    const swapped = reword(sentence, language);
    if (!swapped.swaps.length || compareMeaning(sentence, swapped.text).length) continue;
    for (const swap of swapped.swaps) {
      if (!swap.to || UNSURE_SWAP.test(swap.from)) continue;
      // "An erroneous entry" becomes "a wrong entry", so the article may have to change with the word.
      const article = sentence.slice(0, swap.at).match(/(?<![\p{L}\p{M}\p{N}'’-])(an?)(\s+)$/iu);
      const needed = /^(?:[aeio]|u(?!s|ni))/i.test(swap.to) ? 'an' : 'a';
      if (article && /^deemed/i.test(swap.from)) continue;
      const change = article && article[1]!.toLowerCase() !== needed;
      const lead = change ? article[0].length : 0;
      add({ kind: 'simpler', from: from + swap.at - lead, to: from + swap.at + swap.from.length, fix: change ? `${like(article[1]!.slice(0, 1), needed)}${article[2]}${swap.to}` : swap.to });
    }
  }
  const hints = placeHints(sentences.flatMap((sentence, index) => (UNBROKEN.test(sentence.text) ? [] : [{ id: String(index), text: sentence.text, kind: 'text' as const }])), hintLanguage);
  for (const [id, list] of hints) for (const hint of list) { const end = sentences[Number(id)]!.from + hint.at; found.push({ kind: 'explain', from: end - hint.word.length, to: end, note: hint.text }); }

  // Two slips in the same place would fight over it, so the first one listed wins.
  const slips = found.filter((finding) => finding.kind !== 'long');
  const taken = new Uint8Array(text.length + 1);
  const kept = slips.filter((finding) => {
    if (taken.subarray(finding.from, finding.to).includes(1)) return false;
    taken.fill(1, finding.from, finding.to);
    return true;
  });
  return [...kept, ...found.filter((finding) => finding.kind === 'long')].sort((a, b) => a.from - b.from || a.to - b.to);
}

export const isSlip = (finding: Finding) => (SLIPS as readonly string[]).includes(finding.kind);

/** Puts fixes into the text, from the end backwards so that earlier positions stay true. */
export function applyFixes(text: string, findings: readonly Finding[]): string {
  return [...findings].filter((finding) => finding.fix !== undefined).sort((a, b) => b.from - a.from).reduce((result, finding) => result.slice(0, finding.from) + finding.fix + result.slice(finding.to), text);
}
