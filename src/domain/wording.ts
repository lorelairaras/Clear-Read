/**
 * Plain-wording rules. Each one swaps a formal phrase for an everyday phrase with the same meaning.
 *
 * A rule is allowed only if the phrase has one meaning, or if its guard can tell the right meaning
 * from the words around it. When in doubt, leave the rule out: a hard sentence is better than a wrong
 * one. For example "permit" is not here, because a building permit is not something that allows.
 *
 * No native Filipino speaker has reviewed the Filipino rules. That is an open gate in the project status.
 */
type Guard = (before: string, after: string) => boolean;
export interface WordingRule { from: string; to: string; when?: Guard }

const NEGATIVE = /\b(?:no|not|nothing|neither|nobody|none|nor|never|without)\b/i;
/** Inside "if ...", "who ...", "that ..." a duty word may only describe, so it is left alone. */
const DESCRIBING = /\b(?:if|when|whether|until|unless|who|whom|which|that)\b[^,]*$/i;
const PEOPLE = 'applicants?|members?|students?|pupils?|learners?|employees?|workers?|staff|participants?|tenants?|lessees?|lessors?|landlords?|borrowers?|lenders?|patients?|parents?|guardians?|visitors?|guests?|users?|customers?|clients?|buyers?|sellers?|owners?|residents?|citizens?|persons?|people|individuals?|officers?|officials?|employers?|contractors?|suppliers?|drivers?|passengers?|teachers?|volunteers?|beneficiar(?:y|ies)|claimants?|part(?:y|ies)|offices?|agenc(?:y|ies)|departments?|committees?|boards?|schools?|compan(?:y|ies)|banks?|hospitals?|clinics?|librar(?:y|ies)|you|they|we|he|she';
const PERSON_BEFORE = new RegExp(`\\b(?:${PEOPLE})\\s+(?:also\\s+)?$`, 'i');
const ACTION_AFTER = /^\s+(?:also\s+)?(?:submit|provide|pay|bring|present|wear|sign|file|notify|inform|tell|send|return|complete|keep|maintain|attend|report|register|give|show|obtain|get|request|ask|apply|follow|comply|ensure|issue|review|use|fill|surrender|leave|vacate|respond|reply|make|post|prepare|conduct|enter|contact|call|visit|deliver|collect|allow|disclose|share|smoke|park|remove)\b/i;
const DONE_AFTER = /^\s+be\s+(?:submitted|paid|filed|signed|sent|returned|completed|presented|attached|posted|filled|delivered|addressed|issued|reported|registered|worn|kept|made|brought|given|provided)\b/i;

const clear: Guard = (before) => !NEGATIVE.test(before) && !DESCRIBING.test(before);
const personMust: Guard = (before, after) => clear(before, after) && PERSON_BEFORE.test(before);
const shallAct: Guard = (before, after) => clear(before, after) && ((PERSON_BEFORE.test(before) && ACTION_AFTER.test(after)) || DONE_AFTER.test(after));
const isDate: Guard = (_before, after) => /^\s+(?:(?:\d{1,2}(?::\d{2})?\s*(?:a|p)\.?m)|noon\b|(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?)?(?:january|february|march|april|may|june|july|august|september|october|november|december)\b|(?:mon|tues|wednes|thurs|fri|satur|sun)day)/i.test(after);
/** "at at least" and "of at most" read badly, and "no more than a formality" is not a limit. */
const isAmount: Guard = (before, after) => !/\bat\s+$/i.test(before) && /^\s+(?:₱|php|p?\d|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty)/i.test(after);
const afterModal: Guard = (before) => /\b(?:may|must|can|cannot|should|will|could)\s+(?:not\s+)?$/i.test(before);
const beforeThing: Guard = (_before, after) => /^\s+(?:the|any|a|an|this|these|your|their)\b/i.test(after);
const notNoun: Guard = (before) => !/\b(?:a|the)\s+$/i.test(before);

const GUARDED: Record<string, readonly [to: string, when: Guard]> = {
  'shall take effect on': ['will start on', clear], 'shall take effect': ['will start', clear], 'shall be effective on': ['will start on', clear],
  'shall commence on': ['will start on', clear], 'shall commence': ['will start', clear], 'shall mean': ['means', clear], 'shall refer to': ['means', clear],
  'shall not be permitted to': ['must not', clear], 'shall not be allowed to': ['must not', clear], 'are not permitted to': ['must not', clear], 'is not permitted to': ['must not', clear],
  'shall be required to': ['must', personMust], 'are required to': ['must', personMust], 'is required to': ['must', personMust],
  'are obligated to': ['must', personMust], 'is obligated to': ['must', personMust], 'are obliged to': ['must', personMust], 'is obliged to': ['must', personMust],
  'shall not': ['must not', shallAct], shall: ['must', shallAct],
  'not later than': ['on or before', isDate], 'no later than': ['on or before', isDate],
  'no fewer than': ['at least', isAmount], 'not less than': ['at least', isAmount], 'no less than': ['at least', isAmount],
  'not more than': ['at most', isAmount], 'no more than': ['at most', isAmount], approximately: ['about', isAmount],
  notwithstanding: ['despite', beforeThing],
  'pursuant to': ['under', (_before, after) => /^\s+(?:section|article|rule|republic act|the (?:law|act|rules|contract|agreement))\b/i.test(after)],
  'for the purpose of': ['for', (_before, after) => /^\s+\p{L}+ing\b/u.test(after)],
  purchase: ['buy', afterModal], commence: ['start', afterModal],
  retain: ['keep', (before, after) => afterModal(before, after) && /^\s+(?:(?:a|the|your|their)\s+)?(?:copy|copies|receipt|record|original)s?\b/i.test(after)],
  remit: ['send', (_before, after) => /^\s+(?:the\s+|your\s+)?(?:payment|fee|amount)s?\b/i.test(after)],
  sufficient: ['enough', notNoun],
  inquiries: ['questions', (before) => /\b(?:for|any|your|other|send)\s+$/i.test(before)],
};

const EN = `
in the event that|if
on condition that|if
prior to|before
subsequent to|after
with the exception of|except
irrespective of|regardless of
in accordance with|according to
in lieu of|instead of
with regard to|about
pertaining to|about
regarding|about
in order to|to
in addition to|as well as
in excess of|more than
by means of|using
by virtue of|because of
due to the fact that|because
at this point in time|now
adjacent to|next to
in close proximity to|near
free of charge|free
proof of residence|proof of address
date of birth|birth date
commences|starts
commenced|started
commencing|starting
utilizes|uses
utilized|used
utilizing|using
utilize|use
utilization|use
obtain|get
obtaining|getting
purchased|bought
residing|living
resides|lives
reside|live
notifies|tells
notified|told
notifying|telling
notify|tell
inform|tell
assist|help
assistance|help
additional|extra
numerous|many
subsequent|later
endeavor to|try to
endeavour to|try to
ascertain|find out
expedite|speed up
deemed|considered
initiate|start
modifies|changes
modified|changed
modify|change
modifications|changes
remuneration|pay
thereafter|after that
forthwith|right away
per annum|per year
erroneous|wrong
beverages|drinks
beverage|drink
attire|clothing
inclement weather|bad weather
nullified|cancelled
rescind|cancel
rescinded|cancelled
disburse|pay out
disbursed|paid out
expended|spent
inquire|ask
whilst|while
upon request|when asked
upon receipt of|after receiving
upon completion of|after finishing
upon|on
`;

const FIL = `
alinsunod sa|ayon sa
naaayon sa|ayon sa
hinggil sa|tungkol sa
kinakailangang|kailangang
kinakailangan|kailangan
kung sakaling|kung
sakaling|kung
sapagkat|dahil
dahilan sa|dahil sa
subalit|pero
ngunit|pero
datapwat|pero
upang|para
magsumite ng|magpasa ng
magsumite|magpasa
isumite ang|ipasa ang
isumite|ipasa
maaaring|puwedeng
maaari|puwede
ipinagbabawal ang|bawal ang
ipinagbabawal|bawal
karagdagang|dagdag na
nasabing|binanggit na
kaagad|agad
`;

const parse = (list: string): WordingRule[] => list.trim().split('\n').map((line) => { const [from, to] = line.split('|'); return { from: from!, to: to! }; });
const longestFirst = (rules: WordingRule[]) => rules.sort((a, b) => b.from.length - a.from.length);

export const ENGLISH_RULES = longestFirst([...parse(EN), ...Object.entries(GUARDED).map(([from, [to, when]]) => ({ from, to, when }))]);
export const FILIPINO_RULES = longestFirst(parse(FIL));

/** Raised whenever a rule changes, so test results say which rules made them. */
export const WORDING_VERSION = '2.0.0';
