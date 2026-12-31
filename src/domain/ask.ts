import { words } from './language';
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
  ang ng mga sa na ay at para kung ito iyon ba po ako ko ikaw ka mo kami tayo sila ni kay si o may ano anong sino saan kailan bakit paano gaano ilan magkano nasa ang-mga dito dokumento sinasabi mayroon meron`.split(/\s+/),
);

/** Groups of words people use for the same thing, across both languages. */
const GROUPS = [
  'fee fees cost costs price pay payment charge charges bayad babayaran halaga presyo singil',
  'free libre',
  'deadline due deadlines palugit takdang huling',
  'require required requirement requirements requires kailangan kailangang kinakailangan needed',
  'open opens opening hours bukas magbubukas oras',
  'close closes closed closing sarado magsasara',
  'phone telephone call number telepono tawagan numero contact contacts',
  'email e-mail',
  'address location located lugar tirahan matatagpuan',
  'residence address live lives resident residents residente nakatira',
  'submit submission submitted send magsumite isumite magpasa ipasa pagsusumite',
  'apply application applications applicant applicants applying mag-apply aplikasyon aplikante',
  'child children minor minors bata menor anak',
  'member members membership kasapi miyembro',
  'penalty penalties fine fines late multa',
  'borrow borrowing borrowed loan humiram hiram paghiram',
  'return returns returned ibalik isauli pagsasauli',
  'cancel cancelled cancellation kanselahin pagkansela',
  'refund refunds refundable refunded reimbursed',
  'renew renewal renewed mag-renew',
  'id identification',
  'lose lost replace replaced replacement nawala mawala nawalang kapalit',
  'pet pets dog dogs cat cats animal animals alagang hayop aso pusa',
  'parking park car cars vehicle vehicles motorcycle paradahan sasakyan motorsiklo',
  'rent rental lease upa renta',
  'move moving moved vacate lumipat paglipat umalis',
  'broken damage damaged damages break sira nasira pinsala',
  'food eat eating meal meals drink drinks pagkain kumain kain',
  'sick illness ill medical sakit maysakit',
  'job work employment trabaho',
  'money cash pera salapi',
  'kid kids student students pupil pupils estudyante mag-aaral',
  'bring dalhin magdala',
  'visitor visitors guest guests bisita',
  'leave absence absent lumiban pagliban',
];
const SYNONYM = new Map<string, string>();
GROUPS.forEach((group, index) => group.split(' ').forEach((word) => { if (!SYNONYM.has(word)) SYNONYM.set(word, `~${index}`); }));

function stem(word: string): string {
  if (/\d/.test(word) || word.length < 5) return word;
  return word.replace(/(?:ies)$/, 'y').replace(/(?:ations?|ments?|ings?|edly|ed|es|s|ly)$/, (end, offset: number) => (offset >= 4 ? '' : end)).replace(/e$/, '');
}
const term = (word: string) => SYNONYM.get(word) ?? SYNONYM.get(word.replace(/s$/, '')) ?? stem(word);
/**
 * Same word, or one built around the other. Filipino adds parts before, inside and after a root
 * (bayad, magbayad, babayaran), which removing English endings cannot handle.
 */
const related = (a: string, b: string) => {
  if (a === b) return true;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return short.length >= 4 && !short.startsWith('~') && !/\d/.test(short) && long.length - short.length <= 6 && long.includes(short);
};
const terms = (text: string) => words(text).filter((word) => !STOP.has(word) && (word.length > 1 || /\d/.test(word))).map(term);

const MONEY = /₱|\bphp\b|\bpesos?\b|\bpiso\b|\bP\d|\bfree\b|\blibre\b|\bno (?:fee|charge)|walang bayad/i;
const TIME = /\d|\b(?:mon|tues|wednes|thurs|fri|satur|sun)day|\bday|\bweek|\bmonth|\byear|\bhour|\baraw|\blinggo|\bbuwan|\btaon|\boras|announced|inanunsyo/i;
const CONTACT = /\d{3}|@|www\./i;

/** What an answer has to contain for some kinds of question. */
function answerShape(question: string): RegExp | null {
  if (/\bhow much\b|\bmagkano\b|\b(?:fee|cost|price)\b/i.test(question)) return MONEY;
  if (/\bwhen\b|\bdeadline\b|\bwhat (?:time|date|day)\b|\bhow long\b|\bkailan\b|\bgaano katagal\b|\banong (?:oras|araw)\b/i.test(question)) return TIME;
  if (/\b(?:phone|telephone|email|e-mail|contact number|telepono)\b/i.test(question)) return CONTACT;
  if (/\bhow many\b|\bilan\b|\bilang\b/i.test(question)) return /\d|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|twelve|isa|dalawa|tatlo|apat|lima|anim)/i;
  return null;
}

/** Share of the question's meaningful words, by weight, that a passage must contain to be shown as a match. */
const STRONG = 0.5;

export function ask(question: string, segments: readonly Segment[], limit = 3): AskResult {
  const wanted = [...new Set(terms(question))];
  if (!wanted.length) return { status: 'too-short', passages: [] };
  const pool = segments.filter((segment) => segment.kind !== 'heading');
  const indexed = pool.map((segment) => ({ segment, own: terms(segment.text), heading: terms(segment.section) }));
  const average = indexed.reduce((sum, entry) => sum + entry.own.length, 0) / (indexed.length || 1) || 1;
  const weight = new Map(
    wanted.map((word) => {
      const seen = indexed.filter((entry) => entry.own.some((value) => related(value, word))).length;
      const rarity = (count: number) => Math.log(1 + (indexed.length - count + 0.5) / (count + 0.5));
      // A word the document never uses says little: people ask in their own words.
      return [word, seen ? rarity(seen) : rarity(1) * 0.55] as const;
    }),
  );
  const totalWeight = [...weight.values()].reduce((sum, value) => sum + value, 0);
  const shape = answerShape(question);
  const passages = indexed
    .map(({ segment, own, heading }) => {
      let score = 0;
      let covered = 0;
      const matched: string[] = [];
      for (const word of wanted) {
        const count = own.filter((value) => related(value, word)).length;
        const value = weight.get(word)!;
        if (count) {
          score += (value * count * 2.2) / (count + 1.2 * (0.25 + (0.75 * own.length) / average));
          covered += value;
          matched.push(word);
        } else if (heading.some((value) => related(value, word))) {
          score += value * 0.4;
          covered += value * 0.5;
        }
      }
      if (shape && !shape.test(segment.text)) covered *= 0.6;
      return { segment, score, matched, share: totalWeight ? covered / totalWeight : 0 };
    })
    .filter((entry) => entry.matched.length > 0)
    .sort((a, b) => b.share * b.score - a.share * a.score)
    .slice(0, limit);
  const status = !passages.length ? 'not-found' : passages[0]!.share >= STRONG ? 'found' : 'unsure';
  return { status, passages: passages.map(({ segment, score, matched }) => ({ segment, score, matched })) };
}

/** Plain text search over a whole document. Ignores case and accents. */
export const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export function findText(query: string, segments: readonly Segment[]): Segment[] {
  const wanted = fold(query.trim());
  return wanted ? segments.filter((segment) => fold(segment.text).includes(wanted)) : [];
}
