/**
 * Plain-wording rules. Each one swaps a formal phrase for an everyday phrase with the same meaning.
 *
 * A rule is allowed only if the phrase has one meaning, or if its guard names exactly where it is
 * safe. When in doubt, leave the rule out: a hard sentence is better than a wrong one. Two reviews
 * showed how ordinary words go wrong. A building permit does not allow, "remit the fee" can mean
 * cancel it, and "members shall get a copy" is a right and not a duty.
 *
 * No native Filipino speaker has reviewed the Filipino rules. That is an open gate in the project status.
 */
type Guard = (before: string, after: string) => boolean;
export interface WordingRule { from: string; to: string; when?: Guard }

const PEOPLE = 'applicants|members|students|pupils|learners|employees|workers|participants|tenants|lessees|borrowers|patients|parents|guardians|visitors|guests|users|customers|clients|residents|citizens|contractors|suppliers|drivers|passengers|teachers|volunteers|beneficiaries|claimants';
const PERSON = `${PEOPLE}|applicant|member|student|pupil|learner|employee|worker|participant|tenant|lessee|borrower|patient|parent|guardian|visitor|guest|user|customer|client|resident|citizen|contractor|supplier|driver|passenger|teacher|volunteer|beneficiary|claimant`;
/**
 * The person must be the whole subject, from the start of the sentence. "The consent of the parents
 * is required to travel" is not about what parents do, and "a guardian is required" asks for one.
 */
const SUBJECT = new RegExp(`^(?:[\\d.)(]+\\s+)?(?:you|(?:(?:all|the)\\s+)?(?:(?:new|current|qualified|registered|interested)\\s+)?(?:${PEOPLE})|(?:the|each|every)\\s+(?:${PERSON}))\\s+$`, 'i');
const DUTY = 'submit|present|wear|sign|file|notify|inform|return|complete|attend|report|register|follow|comply|surrender|vacate|respond|prepare|bring|provide|pay';
const ACTION = 'enter|smoke|park|bring|leave|use|disclose|share|remove|sell|copy|eat|drink|carry|touch|play|drive|swim|run|work|stay|vote|sit|wear|take|make';
const starts = (words: string): Guard => { const pattern = new RegExp(`^\\s+(?:${words})\\b`, 'iu'); return (_before, after) => pattern.test(after); };
const dutyNext = starts(DUTY);
const actionNext = starts(ACTION);
/** Papers and payments are handed over by someone, so "shall be submitted" is always a duty. */
const PAPERS = /^(?:[\d.)(]+\s+)?(?:(?:all|the|these)\s+)?(?:completed\s+)?(?:applications?|forms?|requests?|documents?|requirements|reports?|payments?|fees?)\s+$/i;
const handedOver = starts('be\\s+(?:submitted|paid|filed|signed|sent|completed|presented|attached)');

const shall: Guard = (before, after) => (SUBJECT.test(before) && dutyNext(before, after) && !/^\s+(?:return|pay (?:no|nothing))\b/i.test(after)) || (PAPERS.test(before) && handedOver(before, after));
/** "Shall not take responsibility" limits what someone owes. It does not ban anything. */
const shallNot: Guard = (before, after) => SUBJECT.test(before) && actionNext(before, after) && !/^\s+(?:take|make)\b/i.test(after);
const required: Guard = (before, after) => SUBJECT.test(before) && (dutyNext(before, after) || actionNext(before, after));
const isDate: Guard = (before, after) => !/\b(?:or|whether)\s+$/i.test(before) && /^\s+(?:(?:\d{1,2}(?::\d{2})?\s*(?:a|p)\.?m)|noon\b|(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?)?(?:january|february|march|april|may(?=\s*(?:\d|[.,;]|$))|june|july|august|september|october|november|december)\b|(?:mon|tues|wednes|thurs|fri|satur|sun)day)/i.test(after);
/** Not "whether or not more than", "at not more than", "not less than X nor more than Y", or "no more than a formality". */
const isAmount: Guard = (before, after) => !/\b(?:at|or|nor|whether)\s+$/i.test(before) && !/\bn?or\s+(?:more|less|fewer|greater)\b/i.test(after) && /^\s+(?:₱|php\b|p?\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty)(?![a-z])/i.test(after);
const afterModal: Guard = (before) => /\b(?:may|must|can|cannot|should|will|could)\s+(?:not\s+)?$/i.test(before);
const aboutPapers: Guard = (before) => /\b(?:information|questions?|records?|rules|details|complaints?)\s+$/i.test(before);
const atStart: Guard = (before) => /^[\s\d.)(]*$/.test(before);
/** A debt can be "prior to" another by rank, not by time. */
const notBe: Guard = (before) => !/\b(?:is|are|be|was|were|liens?|mortgages?|claims?|debts?|rights?|interests?|charges?)\s+$/i.test(before);
/** "If you are not permitted to work" describes a person. It does not tell anyone what to do. */
const banned: Guard = (before, after) => (SUBJECT.test(before) || /^(?:[\d.)(]+\s+)?(?:minors|children|pets|a (?:minor|child|visitor|tenant|student))\s+$/i.test(before)) && actionNext(before, after) && !/\bor to\b/i.test(after);
const both = (...guards: Guard[]): Guard => (before, after) => guards.every((guard) => guard(before, after));

const EN: Record<string, readonly [to: string, when?: Guard]> = {
  shall: ['must', shall], 'shall not': ['must not', shallNot],
  'are required to': ['must', required], 'is required to': ['must', required], 'shall be required to': ['must', required],
  'are not permitted to': ['must not', banned], 'is not permitted to': ['must not', banned],

  'not later than': ['on or before', isDate], 'no later than': ['on or before', isDate],
  'no fewer than': ['at least', isAmount], 'not less than': ['at least', isAmount], 'no less than': ['at least', isAmount],
  'not more than': ['at most', isAmount], 'no more than': ['at most', isAmount], approximately: ['about', isAmount],

  'in the event that': ['if'], 'prior to': ['before', notBe], 'subsequent to': ['after', notBe], 'with the exception of': ['except'], 'irrespective of': ['regardless of'],
  notwithstanding: ['despite', starts('the|any|this|these')],
  'pursuant to': ['under', starts('section|article|rule|republic act|the (?:law|act|rules|contract|agreement)')],
  // At the start, "according to the court order" sounds like a report of what the order says.
  'in accordance with': ['according to', (before, after) => notBe(before, after) && !atStart(before, after)],
  'in lieu of': ['instead of'], 'due to the fact that': ['because'], 'at this point in time': ['now'],
  'in order to': ['to', atStart],
  'in addition to': ['as well as', atStart],
  'adjacent to': ['next to'], 'in close proximity to': ['near'],
  'free of charge': ['free', (_before, after) => /^\s*(?:[.;]|$|(?:to|for)\s)/.test(after)],
  regarding: ['about', aboutPapers], 'pertaining to': ['about', aboutPapers],
  'per annum': ['per year'], thereafter: ['after that', (before) => !/\b(?:may|must|shall|will|can|should)\s+$/i.test(before)], forthwith: ['right away'], whilst: ['while'],

  purchase: ['buy', afterModal], purchased: ['bought'], commence: ['start', afterModal], commences: ['starts'], commenced: ['started'],
  retain: ['keep', both(afterModal, starts('(?:(?:a|the|your|their) )?(?:copy|copies|receipts?|records?|originals?)'))],
  utilize: ['use', afterModal], utilizes: ['uses'], utilizing: ['using'],
  obtain: ['get', both(afterModal, starts('a|an|the|your|their|written'))],
  notify: ['tell', both(afterModal, starts('the|your|us'))],
  assist: ['help', afterModal], additional: ['extra', (_before, after) => !/^\s+(?:to|insured)\b/i.test(after)], numerous: ['many', (before) => !/\b(?:more|too|as)\s+$/i.test(before)],
  expedite: ['speed up'], deemed: ['considered', (before) => !/\bas\s+$/i.test(before)], modify: ['change', afterModal], modifies: ['changes'],
  disburse: ['pay out'], disbursed: ['paid out'], erroneous: ['wrong'], beverages: ['drinks'], beverage: ['drink'], 'inclement weather': ['bad weather'],
  inquiries: ['questions', (before, after) => /^(?:[\d.)(]+\s+)?for\s+$/i.test(before) && /^\s*(?:,|about\b|regarding\b)/i.test(after)],
};

const papel = starts('(?:ng|ang)\\s+(?:mga\\s+)?(?:(?:\\p{L}+|\\d+)\\s+(?:na\\s+)?)?(?:form|dokumento|aplikasyon|id|kopya|papeles|sertipiko|resibo)');
const FIL: Record<string, readonly [to: string, when?: Guard]> = {
  'alinsunod sa': ['ayon sa', (before, after) => !atStart(before, after)], 'naaayon sa': ['ayon sa'], 'hinggil sa': ['tungkol sa'],
  kinakailangang: ['kailangang'], kinakailangan: ['kailangan'],
  'kung sakaling': ['kung'], sapagkat: ['dahil'], subalit: ['pero'], ngunit: ['pero'], // "Ang upang itinakda" is about rent.
  upang: ['para', (before) => !/\b(?:ang|ng|sa|mga|na|at)\s+$/i.test(before)],
  // "Ipasa" can also mean to pass an exam or a law, so the paper being handed in must be named.
  magsumite: ['magpasa', papel], isumite: ['ipasa', papel],
  // On its own, "maaaring" can also mean "might", so only the clear ban is changed.
  'hindi maaaring': ['hindi puwedeng'],
  'ipinagbabawal ang': ['bawal ang'], karagdagang: ['dagdag na'], kaagad: ['agad'],
  nasabing: ['binanggit na', (before) => /\b(?:ang|ng|sa|mga)\s+$/i.test(before)],
};

const toRules = (list: typeof EN): WordingRule[] => Object.entries(list).map(([from, [to, when]]) => ({ from, to, when })).sort((a, b) => b.from.length - a.from.length);
export const ENGLISH_RULES = toRules(EN);
export const FILIPINO_RULES = toRules(FIL);

/** Raised whenever a rule changes, so test results say which rules made them. */
export const WORDING_VERSION = '5.0.0';
