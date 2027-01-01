import { NEAR, PHRASES, SAME } from './askwords';
import { detectLanguage, words } from './language';
import type { Segment } from './types';

/**
 * Finds passages for a question. It never writes an answer: it shows the document's own words,
 * or says that nothing clearly related was found.
 */
export interface Passage {
  segment: Segment;
  score: number;
  matched: string[];
}
export interface AskResult {
  /** unsure: some words match, but not enough to suggest this is an answer. The reader is told so. */
  status: 'found' | 'unsure' | 'not-found' | 'too-short';
  passages: Passage[];
}

const STOP = new Set(
  `a an the of to in on at is are was were be been do does did i you we they he she it my your our their me us them mine ours this that these those and or for with from by as if can could will would may might must should shall what which who whom whose when where why how much many long there any some about have has had need get say says mention mentions mentioned document section mean means happens happen tell please not no
  want wants know go going take make let able still also just use using someone somebody anyone person people possible ever really now then so but because into out up our am im i'm me's its it's don't doesn't there's what's
  can't cannot won't isn't aren't wasn't weren't didn't doesn't don't couldn't shouldn't wouldn't haven't hasn't hadn't i've i'll i'd you're you've you'll he's she's we're we've we'll they're they've they'll who's where's when's how's that's what'll there'll let's
  did give gave given got getting put right thing things something anything nothing everything way lot lots bit too very more most much such other another else here only all one two three first last day days time times come came back around along again already yet after before during while until per each every same different like need needs wish think thought sure problem question since still off down over away
  hindi nang lang namin namin natin nila niya nya ninyo inyo amin atin kanila kanya noong kapag pag raw daw parang yung yun iyong iyan iyon ito itong nito niyan rin din naman nga kasi pala muna pang bang kaming tayong siyang akong isang isa dalawang tatlong hanggang araw oras bago mga kay kina sana naku ulit bigla biglang gusto nais gawin gagawin mangyayari puwede pwede puwedeng pwedeng maaari maaaring dapat wala walang may mayroong marami pero ngunit dahil
  ang ng mga sa na ay at para kung ito iyon ba po ako ko ikaw ka mo kami tayo sila ni kay si o may ano anong sino saan kailan bakit paano gaano ilan magkano nasa ang-mga dito dokumento sinasabi mayroon meron`.split(/\s+/),
);

/** Words that only look as if they have an ending. */
const WHOLE = new Set('early evening department during building bus buses gas gases news always series address business process access'.split(' '));
/** In Filipino text a final "s" belongs to the word: "batas" is law and "bata" is child. */
function stem(word: string, filipino = false): string {
  if (/\d/.test(word) || word.length < 4 || WHOLE.has(word) || (filipino && /[^e]s$/.test(word))) return word;
  if (word.length === 4) return word.replace(/([^siu])s$/, '$1');
  // "Fines" and "rated" go back to "fine" and "rate", which are too short to be cut themselves.
  const short = word.match(/^([^aeiou]*[aeiou][^aeiouwxy])(?:es|ed|ing)$/);
  if (short && short[1]!.length === 3) return `${short[1]}e`;
  return word.replace(/(?:ies)$/, 'y').replace(/(?:ations?|ments?|ings?|edly|ed|es|s|ly)$/, (end, offset: number) => (offset >= 3 ? '' : end)).replace(/(?<=..)e$/, '').replace(/([bdgmnprt])\1$/, '$1');
}

/**
 * The root of a Filipino word. Parts are added before, inside and after a root (bayad, magbayad,
 * binabayaran), and the first syllable can be doubled. This is rough, and only used to compare words.
 */
const NO_ROOT = new Set('tanggapan lalaki kasama masama pahina bahay malaki mahina'.split(' '));
function root(word: string): string {
  if (NO_ROOT.has(word)) return word;
  let rest = word.replace(/-/g, '').replace(/['’]t$|ng$/, '');
  for (const prefix of ['nagpapa', 'magpapa', 'ipinag', 'pinag', 'ipag', 'ipina', 'nakaka', 'makaka', 'nangag', 'mag', 'nag', 'pag', 'ipa', 'naka', 'maka', 'na', 'ma', 'pa', 'ka', 'i']) {
    if (rest.startsWith(prefix) && rest.length - prefix.length >= 4) { rest = rest.slice(prefix.length); break; }
  }
  const infix = rest.match(/^([^aeiou]?)(?:um|in)([aeiou].{2,})$/);
  if (infix) rest = infix[1]! + infix[2]!;
  const doubled = rest.match(/^([^aeiou]?[aeiou])(\1.{2,})$/);
  if (doubled) rest = doubled[2]!;
  rest = rest.replace(/(?:han|hin|an|in)$/, (end, offset: number) => (offset >= 4 ? '' : end));
  return rest.replace(/r$/, 'd').replace(/o/g, 'u').replace(/e/g, 'i');
}

interface Term { word: string; stem: string; root: string; same: ReadonlySet<number>; near: ReadonlySet<number> }
const index = (groups: readonly string[]) => {
  const map = new Map<string, Set<number>>();
  groups.forEach((group, id) => group.split(' ').forEach((word) => {
    for (const key of new Set([word, stem(word)])) map.set(key, (map.get(key) ?? new Set()).add(id));
  }));
  return map;
};
const SAME_INDEX = index(SAME);
const NEAR_INDEX = index(NEAR);
const NONE: ReadonlySet<number> = new Set();

/** Filipino, English, or too short to tell. Then both ways of comparing are used. */
const languageOf = (text: string) => { const language = detectLanguage(text); return language === 'mixed' ? 'fil' : language; };

function terms(text: string, language: ReturnType<typeof languageOf>): Term[] {
  const filipino = language !== 'en';
  let plain = text.replace(/[’‘]/g, "'");
  for (const [pattern, to] of PHRASES) plain = plain.replace(pattern, to);
  return words(plain).filter((word) => !STOP.has(word) && (word.length > 1 || /\d/.test(word))).map((word) => {
    const short = stem(word, language === 'fil');
    return { word, stem: short, root: filipino && word.length >= 5 ? root(word) : '', same: SAME_INDEX.get(word) ?? SAME_INDEX.get(short) ?? NONE, near: NEAR_INDEX.get(word) ?? NEAR_INDEX.get(short) ?? NONE };
  });
}

const meets = (a: ReadonlySet<number>, b: ReadonlySet<number>) => { for (const value of a) if (b.has(value)) return true; return false; };
/** How close two words are: the same word, the same meaning, or often found together. */
function closeness(a: Term, b: Term): number {
  if (a.stem === b.stem) return 1;
  if (meets(a.same, b.same)) return 0.9;
  if (a.root.length >= 4 && a.root === b.root) return 0.9;
  const [short, long] = a.stem.length <= b.stem.length ? [a.stem, b.stem] : [b.stem, a.stem];
  if (short.length >= (a.root || b.root ? 5 : 4) && !/\d/.test(short) && long.length - short.length <= 6 && !NO_ROOT.has(long) && !WHOLE.has(long) && (a.root && b.root ? long.includes(short) : long.startsWith(short))) return 0.9;
  return meets(a.near, b.near) ? 0.5 : 0;
}

const NUMBER = '(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fourteen|fifteen|eighteen|twenty|thirty|sixty|ninety|isang|dalawang|tatlong|apat na|limang|anim na|pitong|walong|siyam na|sampung|labinlimang|tatlumpung)';
const UNIT = '(?:minutes?|hours?|days?|weeks?|months?|years?|minuto|oras|araw|linggo|buwan|taon)';
const MONEY = /₱|\$|\bphp\b|\bpesos?\b|\bpiso(?:ng)?\b|\bP\d|\bfree\b|\blibre(?:ng)?\b|\bno (?:fee|charge)|without charge|walang bayad|\bpercent\b|%|\bhalf\b/i;
const TIME = /\d|\b(?:mon|tues|wednes|thurs|fri|satur|sun)day|\bday|\bweek|\bmonth|\byear|\bhour|\baraw|\blinggo|\bbuwan|\btaon|\boras|announced|inanunsyo|\btuwing\b|\b(?:lunes|martes|miyerkules|huwebes|biyernes|sabado)\b/i;
const DURATION = new RegExp(`\\b${NUMBER}[\\s-]+(?:\\w+\\s+)?${UNIT}\\b`, 'i');
const CONTACT = /\d{3}|@|www\./i;
const RULE = /\b(?:may|must|shall|not|only|no|cannot|allowed|permitted|prohibited|free|without|unless|except|maaari|maaaring|puwede|puwedeng|hindi|bawal|ipinagbabawal|dapat|lamang|kailangan|kailangang|maliban)\b/i;
const STEP = /\b(?:must|shall|should|may|submit|bring|call|telephone|report|required|request|apply|dapat|kailangan|kailangang|maaari|maaaring|magsumite|magdala|dalhin|tumawag)\b/i;
const EFFECT = /\b(?:will|shall|charged?|penalty|fee|lose|lost|suspended|void|reduced|forfeited|cancelled|papatawan|puputulin|multa|mawawalan|pagmumultahin|dapat)\b/i;
const PERSON = /\b(?:office|officer|manager|secretary|desk|counter|superintendent|counselor|committee|department|board|staff|supervisor|landlord|lessor|teacher|nurse|tanggapan|opisina|kalihim|kapitan|lupon|guro|kompanya|customer)\b/i;

/** What an answer usually has to contain for some kinds of question. */
function answerShapes(question: string): { needs: RegExp | null; likes: RegExp[] } {
  const asks = (pattern: string) => new RegExp(`(?<![\\p{L}])(?:${pattern})(?![\\p{L}])`, 'iu').test(question);
  const likes: RegExp[] = [];
  let needs: RegExp | null = null;
  if (asks('how much(?= (?:is|are|does|do|did|will|would|for|to|it|money)(?!\\p{L}))|how much\\??$|magkano|fee|cost|price')) needs = MONEY;
  else if (asks('how long|how soon|gaano katagal|how many (?:days|weeks|months|years|hours)|ilang (?:araw|linggo|buwan|taon|oras)')) { needs = TIME; likes.push(DURATION); }
  else if (asks('when|deadline|what (?:time|date|day)|kailan|hanggang kailan|anong (?:oras|araw)')) needs = TIME;
  else if (asks('phone number|telephone number|email address|contact number')) needs = CONTACT;
  else if (asks('how many|ilan|ilang')) needs = new RegExp(`\\b${NUMBER}\\b`, 'i');
  if (asks('can (?:i|we|my|he|she|they|you)|may i|am i allowed|are we allowed|is it ok(?:ay)?|ok(?:ay)? to|pwede(?:ng)?|puwede(?:ng)?|maaari|is that ok(?:ay)?')) likes.push(RULE);
  if (asks('what (?:should|do|must) (?:i|we)|how do (?:i|we)|how does|how can (?:i|we)|ano (?:po )?ang (?:gagawin|kailangan)|paano|what now|need to')) likes.push(STEP);
  if (asks('what happens|what if|do i lose|will i be|ano(?:ng)? mangyayari')) likes.push(EFFECT);
  if (asks('who|whom|kanino|sino|saan ako')) likes.push(PERSON);
  return { needs, likes };
}

/** Share of the question's meaningful words, by weight, that a passage must contain to be shown as a match. */
const STRONG = 0.5;
/** How much a word counts when the document never uses it. High enough that "Is there Wi-Fi on the bus?" finds no clear answer. */
const UNKNOWN = 1.05;
const LOOSE = 0.12;
/** "Is smoking allowed?" is about smoking, and "how much a month?" is not about months. */
const GENERAL = new Set('allow permit payagan pinapayagan month week year buwan linggo taon'.split(' '));

export function ask(question: string, segments: readonly Segment[], limit = 3): AskResult {
  const wanted = [...new Map(terms(question, languageOf(question)).map((entry) => [entry.stem, entry])).values()];
  if (!wanted.length) return { status: 'too-short', passages: [] };
  const sections = new Map<string, Term[]>();
  const indexed = segments.filter((segment) => segment.kind !== 'heading').map((segment) => {
    const own = terms(segment.text, languageOf(segment.text));
    if (!sections.has(segment.section)) sections.set(segment.section, terms(segment.section, languageOf(segment.section)));
    // The best match for each word of the question, and how often it appears.
    const match = wanted.map((word) => {
      let best = 0;
      let count = 0;
      for (const value of own) { const close = closeness(word, value); if (close > best) best = close; if (close) count += 1; }
      return { best, count };
    });
    return { segment, length: own.length, match, heading: sections.get(segment.section)! };
  });
  const average = indexed.reduce((sum, entry) => sum + entry.length, 0) / (indexed.length || 1) || 1;
  const rarity = (count: number) => Math.log(1 + (indexed.length - count + 0.5) / (count + 0.5));
  const weight = wanted.map((_word, at) => {
    const seen = indexed.reduce((sum, entry) => sum + entry.match[at]!.best, 0);
    // A word the document never uses says little: people ask in their own words.
    const value = seen ? Math.max(rarity(Math.min(seen, indexed.length)), 0.05) : rarity(1) * UNKNOWN;
    return GENERAL.has(wanted[at]!.stem) ? value * 0.4 : value;
  });
  const totalWeight = weight.reduce((sum, value) => sum + value, 0);
  const { needs, likes } = answerShapes(question);
  const passages = indexed
    .map(({ segment, length, match, heading }, place) => {
      let score = 0;
      let covered = 0;
      const matched: string[] = [];
      // A sentence is read with the ones around it: "Bring the booklet" answers a question about the line before it.
      const around = [place - 1, place + 1].map((other) => indexed[other]).filter((other) => other && other.segment.page === segment.page && other.segment.block === segment.block && segment.kind === 'text');
      wanted.forEach((word, at) => {
        const value = weight[at]!;
        const { best, count } = match[at]!;
        if (best) {
          score += (value * best * count * 2.2) / (count + 1.2 * (0.25 + (0.75 * length) / average));
          covered += value * best;
          matched.push(word.word);
          return;
        }
        const nearby = Math.max(0, ...around.map((other) => other!.match[at]!.best));
        const above = heading.some((other) => closeness(word, other) >= 0.9) ? 1 : 0;
        const help = Math.max(nearby * 0.45, above * 0.4);
        score += value * help;
        covered += value * help;
      });
      let fit = 1;
      if (needs && !needs.test(segment.text)) fit *= 0.6;
      for (const like of likes) if (like.test(segment.text)) fit *= 1.15;
      // Words that only often go together are a guess. They can order passages, but never claim an answer.
      const sure = match.some((word) => word.best >= 0.9) && !(needs && !needs.test(segment.text));
      return { segment, matched, sure, score: score * fit, share: totalWeight ? (covered / totalWeight) * Math.min(fit, 1) : 0 };
    })
    .filter((entry) => entry.matched.length > 0)
    .sort((a, b) => b.share * b.score - a.share * a.score)
    .slice(0, limit);
  // Loose links alone must cover a fair part of the question. Otherwise it is better to say that nothing was found.
  const firm = indexed.some((entry) => entry.match.some((word) => word.best >= 0.9));
  if (!firm && !(passages[0] && passages[0].share >= LOOSE)) return { status: 'not-found', passages: [] };
  const status = passages[0]!.sure && passages[0]!.share >= STRONG ? 'found' : 'unsure';
  return { status, passages: passages.map(({ segment, score, matched }) => ({ segment, score, matched })) };
}

/** Plain text search over a whole document. Ignores case and accents. */
export const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export function findText(query: string, segments: readonly Segment[]): Segment[] {
  const wanted = fold(query.trim());
  return wanted ? segments.filter((segment) => fold(segment.text).includes(wanted)) : [];
}
