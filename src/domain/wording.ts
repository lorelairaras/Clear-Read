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
import { BY_SOMEONE, OUTCOMES } from './meaning';

type Guard = (before: string, after: string) => boolean;
export interface WordingRule { from: string; to: string; when?: Guard }

const PEOPLE = 'applicants|members|students|pupils|learners|employees|workers|participants|tenants|lessees|borrowers|patients|parents|guardians|visitors|guests|users|customers|clients|residents|citizens|contractors|suppliers|drivers|passengers|teachers|volunteers|beneficiaries|claimants';
const PERSON = `${PEOPLE}|applicant|member|student|pupil|learner|employee|worker|participant|tenant|lessee|borrower|patient|parent|guardian|visitor|guest|user|customer|client|resident|citizen|contractor|supplier|driver|passenger|teacher|volunteer|beneficiary|claimant`;
/**
 * The person must be the whole subject, from the start of the sentence. "The consent of the parents
 * is required to travel" is not about what parents do, and "a guardian is required" asks for one.
 */
const SUBJECT = new RegExp(`^(?:[\\d.)(]+\\s+)?(?:you|(?:(?:all|the)\\s+)?(?:(?:new|current|qualified|registered|interested)\\s+)?(?:${PEOPLE})|(?:the|each|every)\\s+(?:${PERSON}))\\s+$`, 'i');
const DUTY = 'personally appear|appear|segregate|lodge|remit|render|abide|adhere|settle|undergo|observe|maintain|secure|obtain|accomplish|furnish|ensure|refrain|clean|repair|replace|remove|keep|shoulder|reimburse|cooperate|show|commence|submit|present|wear|sign|file|notify|inform|return|complete|attend|report|register|follow|comply|surrender|vacate|respond|prepare|bring|provide|pay';
const ACTION = 'enter|smoke|park|bring|leave|use|disclose|share|remove|sell|copy|eat|drink|carry|touch|play|drive|swim|run|stay|vote|sit|wear|take|make';
const starts = (words: string): Guard => { const pattern = new RegExp(`^\\s+(?:${words})\\b`, 'iu'); return (_before, after) => pattern.test(after); };
const dutyNext = starts(DUTY);
const actionNext = starts(ACTION);
/**
 * "The lender shall be notified" means somebody must do it, often the reader. "Must be" keeps that duty.
 * It is also right when the passive gives a right: "members must be given a copy".
 */
const PASSIVE = /^\s+be\s+(?:(?:promptly|immediately|properly|fully|duly)\s+)?(?:submitted|paid|filed|signed|sent|completed|presented|attached|returned|addressed|settled|filled out|accompanied|notified|informed|provided|given|issued|posted|treated|applied|released|refunded|reimbursed|borne|switched off|turned off|worn|kept|stored|locked|wiped|cleaned|reported|marked|labell?ed|replaced|repaired|made|supervised|accomplished|observed|shouldered)\b/i;
/** "No fee must be paid" could be read two ways. */
const passive: Guard = (before, after) => PASSIVE.test(after) && !/\bautomatically\b|\bat the [^.;]*\bexpense\b/i.test(after) && notInCondition(before, after) && !/\b(?:no|none|nothing|nobody|neither|not|only|any)\b/i.test(before);
/** A business or owner with a duty toward the reader. Only verbs that cannot be a right. */
const PARTY = /^(?:[\d.)(]+\s+)?the\s+(?:landlord|lessor|owner|company|school|bank|lender|employer|insurer|provider|clinic|hospital|library|cooperative|management|seller)\s+$/i;
const owes = starts('provide|submit|notify|inform|issue|repair|replace|maintain|ensure|return\\s+(?:the|all|any)|refund|release|furnish|pay\\s+(?!no\\b|nothing\\b)');
/** "If the fee shall be charged" is not a rule yet. */
const notInCondition: Guard = (before) => !/\b(?:if|when|whenever|until|unless|should|where|that|which|who|nor)\b[^,;]*$/i.test(before);

/** "Employees shall keep their seniority" and "may bring up to two bags" give something. They ask for nothing. */
const KEEPS = /^[^.;]*\bup to\b|^\s+(?:keep|maintain|retain|secure|obtain)\b[^.;,]*\b(?:seniority|rights?|status|benefits?|pay|position|membership|salary|ranks?|privileges?)\b/i;
const shall: Guard = (before, after) => (SUBJECT.test(before) && dutyNext(before, after) && !/^\s+(?:return|pay (?:no|nothing))\b/i.test(after) && !KEEPS.test(after)) || (PARTY.test(before) && owes(before, after)) || passive(before, after);
/** "Shall not take responsibility" limits what someone owes. It does not ban anything. */
const shallNot: Guard = (before, after) => (SUBJECT.test(before) && actionNext(before, after) && !/^\s+(?:take|make|share in)\b|^\s+carry\b[^.;]*\b(?:costs?|liabilit|risks?|responsib|burden|expenses?|loss)/i.test(after)) || (PARTY.test(before) && /^\s+(?:disclose|share(?!\s+in\b)|sell|increase)\b/i.test(after));
const required: Guard = (before, after) => SUBJECT.test(before) && (dutyNext(before, after) || actionNext(before, after));
const isDate: Guard = (before, after) => !/\b(?:or|whether)\s+$/i.test(before) && /^\s+(?:(?:\d{1,2}(?::\d{2})?\s*(?:a|p)\.?m)|noon\b|(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?)?(?:january|february|march|april|may(?=\s*(?:\d|[.,;]|$))|june|july|august|september|october|november|december)\b|(?:mon|tues|wednes|thurs|fri|satur|sun)day)/i.test(after);
/** Also not after another "not": "must not be less than 18 and not more than 60" would turn around. Not "whether or not more than", "at not more than", "not less than X nor more than Y", or "no more than a formality". */
const isAmount: Guard = (before, after) => !/(?:\b(?:not|no|never|cannot|nor|neither|without)\b|n['’]t\b)[^;]*$/i.test(before) && !/\b(?:at|or|nor|whether)\s+$/i.test(before) && !/\bn?or\s+(?:more|less|fewer|greater)\b/i.test(after) && /^\s+(?:₱|php\b|p?\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty)(?![a-z])/i.test(after);
const aboutPapers: Guard = (before) => /\b(?:information|questions?|records?|rules|details|complaints?)\s+$/i.test(before);
const atStart: Guard = (before) => /^[\s\d.)(]*$/.test(before);
/** A debt can be "prior to" another by rank, not by time. */
const notBe: Guard = (before) => !/\b(?:is|are|be|was|were|liens?|mortgages?|claims?|debts?|rights?|interests?|charges?)\s+$/i.test(before);
/** "If you are not permitted to work" describes a person. It does not tell anyone what to do. */
const banned: Guard = (before, after) => (SUBJECT.test(before) || /^(?:[\d.)(]+\s+)?(?:minors|children|pets|a (?:minor|child|visitor|tenant|student))\s+$/i.test(before)) && actionNext(before, after) && !/\bor to\b/i.test(after);
/** A place where only the plain verb fits: after "must" or "to", or as the first word of an instruction. */
const VERB_BEFORE = /\b(?:may|must|can|cannot|should|will|could|shall|please|to)\s+(?:(?:not|also|only)\s+)?$/i;
const NEXT = "(?:a|an|the|your|their|his|her|its|our|any|all|this|these|such|each|every|another|one|no|you|us)";
const verb = (next = ''): Guard => { const own = next && new RegExp(`^\\s+(?:${next})(?![\\p{L}-])`, 'iu'); const object = new RegExp(`^\\s+${NEXT}\\b`, 'i'); return (before, after) => (own ? own.test(after) : object.test(after)) && (VERB_BEFORE.test(before) || atStart(before, after)); };
const follows = (words: string): Guard => { const pattern = new RegExp(`^\\s+(?:${words})(?![\\p{L}-])`, 'iu'); return (_before, after) => pattern.test(after); };
const preceded = (words: string): Guard => { const pattern = new RegExp(`(?<![\\p{L}-])(?:${words})\\s+$`, 'iu'); return (before) => pattern.test(before); };
const endsClause: Guard = (_before, after) => /^\s*(?:$|[.,;:)])/.test(after);
/** "The law provided that" reports what a law says. Only a permission can carry a condition. */
const condition: Guard = (before, after) => /\b(?:may|can|allowed|permitted|free|reserves? the right)\b/i.test(before) && !/\b(?:law|rules?|contract|agreement|act|policy|section|has|have|had|is|are|was|were|be|as|it)\s+$/i.test(before) && !/^\s+(?:nothing|no)\b|^[^,;]*\b(?:may|shall)\b/i.test(after);
const RULE_NOUNS = '(?:(?:the|this|these|those|all|any|our|its|such|school|company|house|safety|building|following|above|said|applicable)\\s+){0,3}(?:rules|regulations|guidelines|policy|policies|instructions|procedures)';
const AGREEMENT = '(?:(?:the|this|your|a|any|either|said)\\s+)(?:\\w+\\s+)?(?:lease|contract|agreement|membership|subscription)';
const both = (...guards: Guard[]): Guard => (before, after) => guards.every((guard) => guard(before, after));

const isMoney: Guard = (_before, after) => /^\s+(?:₱|php\b|p?\d)/i.test(after);
const COSTS = (before: string) => /\b(?:costs?|expenses?|fees?|charges?|repairs|tax(?:es)?)\b/i.test(before);
const CLAIMS = (before: string) => /\b(?:claims?|appeals?|complaints?|requests?|applications?|objections?|petitions?|protests?)\b/i.test(before);
const BILLS = '(?:\\w+\\s+){0,3}(?:bills?|dues|balances?|amount|account|fees?|payments?)';
/** "Hired on a regular basis" is a kind of job in the Philippines. */
const isBe: Guard = (before, after) => /\b(?:is|are|be|not)\s+$/i.test(before) && !/^\s+\p{L}+(?:s|tion)\b/iu.test(after);
const notHired: Guard = (before) => !/\b(?:hired|employed|engaged|employees?|workers?|paid)\b/i.test(before);
/** "Persons with Disabilities Affairs Office" is a name, although its first word starts the sentence. */
const notTitle: Guard = (before, after) => !(atStart(before, after) && /^\s+(?:\p{Ll}+\s+)?\p{Lu}/u.test(after));
/** In law a "person" can also be a company. */
const human: Guard = (before, after) => !/\b(?:third|natural|juridical|legal|corporations?|entit(?:y|ies)|partnerships?|compan(?:y|ies)|associations?|includes?|means?)\b/i.test(before + after);
const OFFICES = 'landlord|lessor|owner|company|school|bank|office|lender|employer|insurer|provider|clinic|hospital|library|manager|management|supervisor|adviser|guard|police|agency|department|authorities|seller|barangay|nurse|doctor|physician|principal|registrar|administrator';
/** Three members can make up a committee. They do not "count as" one. */
const notGroup: Guard = (_before, after) => !/^\s+(?:an?|the)\s+(?:\w+\s+)?(?:quorum|committee|panel|board|majority|council|team)\b/i.test(after);
const notIt: Guard = (_before, after) => !/^\s+(?:it|them|this|that)\b/i.test(after);
const CHARGE: Guard = (_before, after) => /^\s+an?\s+(?:[\w%-]+\s+){0,2}(?:penalty|fee|charge|fine)\b/i.test(after);
/** A lease ends by itself. A contractor who "shall commence on 1 June" has a duty. */
const aboutThing: Guard = (before) => /\b(?:lease|contract|agreement|policy|term|period|classes|membership|coverage|service|program|warranty|permit|registration|enrollment)\s+$/i.test(before);
const FORMS = '(?:(?:the|this|your|all|an?)\\s+)?(?:\\w+\\s+){0,2}forms?';
/** "No one is prohibited from" frees people, and "prohibited from entering" needs another sentence shape. */
const banNoun: Guard = (before, after) => /\b(?:is|are)\s+$/i.test(before) && !/\b(?:no|not|nothing|nobody|none|neither|unless|if|what|all|any|every|each)\b/i.test(before) && (endsClause(before, after) || /^\s+(?:in|on|at|inside|within|during|unless|except|without|after|before|near|anywhere)\b/i.test(after));

const EN: Record<string, readonly [to: string, when?: Guard]> = {
  shall: ['must', shall], 'shall not': ['must not', shallNot],
  'are obliged to': ['must', required], 'is obliged to': ['must', required], 'are obligated to': ['must', required], 'is obligated to': ['must', required],
  'are advised to': ['should', (before) => SUBJECT.test(before)], 'is advised to': ['should', (before) => SUBJECT.test(before)], 'are requested to': ['are asked to', (before) => SUBJECT.test(before)], 'is requested to': ['is asked to', (before) => SUBJECT.test(before)],
  // The right stays a right. "Can get" would leave that out.
  'are entitled to': ['have a right to'], 'is entitled to': ['has a right to'], 'shall mean': ['means', (before) => /["”]\s*$/.test(before)], 'shall include': ['includes', (before) => /["”]\s*$/.test(before)],
  'shall be entitled to': ['will have a right to'],
  'are required to': ['must', required], 'is required to': ['must', required], 'shall be required to': ['must', required],
  'are not permitted to': ['must not', banned], 'is not permitted to': ['must not', banned],

  'not later than': ['on or before', isDate], 'no later than': ['on or before', isDate],
  'no fewer than': ['at least', isAmount], 'not less than': ['at least', isAmount], 'no less than': ['at least', isAmount],
  'not more than': ['at most', isAmount], 'no more than': ['at most', isAmount], approximately: ['about', isAmount],

  'in the event that': ['if'], 'prior to': ['before', notBe], 'subsequent to': ['after', notBe], 'with the exception of': ['except for'], 'irrespective of': ['regardless of'],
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
  'per annum': ['per year'], thereafter: ['after that', endsClause], forthwith: ['right away', endsClause], whilst: ['while'],

  purchase: ['buy', (before, after) => (/\b(?:may|must|can|cannot|should|will|could|shall)\s+(?:not\s+)?$/i.test(before) && !/^\s+(?:of|price|orders?)\b/i.test(after)) || verb()(before, after)], purchased: ['bought', follows('from|by|at|on|in|with|online|before|after|for|within|through')], commence: ['start', (before) => VERB_BEFORE.test(before)], commences: ['starts'], commenced: ['started'],
  retain: ['keep', both((before, after) => VERB_BEFORE.test(before) || atStart(before, after), starts('(?:(?:a|the|your|their) )?(?:copy|copies|receipts?|records?|originals?)'))],
  utilize: ['use', (before, after) => VERB_BEFORE.test(before) || verb()(before, after)], utilizes: ['uses'], utilizing: ['using'],
  obtain: ['get', verb('a|an|the|your|their|written|approval|permission|clearance')],
  notify: ['tell', verb(`(?:the|your|their|his|her|our)\\s+(?:\\w+\\s+)?(?:${OFFICES}|${PERSON})|us`)],
  assist: ['help', (before) => VERB_BEFORE.test(before)], additional: ['extra', (before, after) => notTitle(before, after) && !/^\s+(?:to|insured)\b/i.test(after)], numerous: ['many', (before) => !/\b(?:more|too|as)\s+$/i.test(before)],
  expedite: ['speed up', notIt], deemed: ['considered', (before, after) => /\b(?:is|are|be|was|were|been|not)\s+$/i.test(before) && !/^\s+sales?\b/i.test(after)], modify: ['change', verb()], modifies: ['changes'],
  disburse: ['pay out', notIt], disbursed: ['paid out'], erroneous: ['wrong'], beverages: ['drinks'], beverage: ['drink'], 'inclement weather': ['bad weather'],
  // Shorter ways to say exactly the same thing.
  'for a period of': ['for'], 'within a period of': ['within'], 'in the amount of': ['of', (before, after) => isMoney(before, after) && /\b(?:fees?|deposits?|payments?|penalt(?:y|ies)|loans?|fines?|charges?|premiums?|refunds?|grants?|benefits?|balance|allowance|stipend)\s+$/i.test(before)],
  'for the purpose of': ['for', (_before, after) => /^\s+\p{L}+ing\b/iu.test(after)], 'until such time as': ['until'], 'in the course of': ['during', follows('the|a|an|your|their|his|her|treatment|work')],
  'at your earliest convenience': ['as soon as possible'], 'as soon as practicable': ['as soon as possible'], 'at a later date': ['later', endsClause], 'in the near future': ['soon'], 'at the present time': ['now'],
  'on the grounds that': ['because'], 'for the reason that': ['because'], 'by reason of': ['because of'], 'owing to': ['because of', (before, after) => atStart(before, after) || /(?:,|\b(?:cancelled|delayed|closed|postponed|suspended|late|absent))\s*$/i.test(before)],
  'in conjunction with': ['together with'], 'in the vicinity of': ['near'], 'by means of': ['using'],
  'on a daily basis': ['daily', notHired], 'on a weekly basis': ['weekly', notHired], 'on a monthly basis': ['monthly', notHired], 'on a yearly basis': ['yearly', notHired], 'on an annual basis': ['yearly', notHired], 'on a regular basis': ['regularly', notHired],
  annual: ['yearly', follows('fees?|dues|payments?|interest|rent|reports?|income|inspections?|check-?ups?|cost')], annually: ['yearly'],
  hereby: ['', (before, after) => !/\band\s+$/i.test(before) && !/^\s+and\b/i.test(after)], 'duly signed': ['signed'], 'duly completed': ['completed'], 'duly notarized': ['notarized'], 'duly filled out': ['filled out'],
  'duly accomplished': ['completed', follows(FORMS)], accomplished: ['completed', follows(FORMS)], accomplish: ['fill out', verb(FORMS)],
  'set forth in': ['stated in'], 'stipulated in': ['stated in'], 'in such event': ['in that case'], 'in such case': ['in that case'], 'in such cases': ['in those cases'],
  'should you': ['if you', (before, after) => atStart(before, after) && /^\s+(?!be\b|not\b|also\b)\p{L}/iu.test(after) && !after.includes('?')],
  furthermore: ['also', (before, after) => atStart(before, after) && /^,/.test(after)], moreover: ['also', (before, after) => atStart(before, after) && /^,/.test(after)],
  'provided that': ['as long as', condition], 'as per': ['according to', (before, after) => !atStart(before, after)], kindly: ['please', (before, after) => atStart(before, after) && /^\s+\p{Ll}/u.test(after)],
  'provided they': ['as long as they', (before, after) => /,\s*$/.test(before) && condition(before, after)],
  'reserve the right to': ['may', (before) => /^(?:[\d.)(]+\s+)?(?:we|the \w+)\s+$/i.test(before)], 'reserves the right to': ['may', (before) => /^(?:[\d.)(]+\s+)?the \w+\s+$/i.test(before)], whereas: ['while', (before) => /,\s*$/.test(before)],
  'are advised not to': ['should not', (before) => SUBJECT.test(before)], 'is advised not to': ['should not', (before) => SUBJECT.test(before)],
  solely: ['only', follows('for|on|by|in|at|to')], exclusively: ['only', follows('to|for|by')], nonetheless: ['still', preceded('must|may|shall|should|will|can')],
  'inclusive of': ['including', (before, after) => !/\b(?:is|are|be|was|were)\s+(?:\w+ly\s+)?$/i.test(before) && /^\s+(?:the|all|any|accrued|interest|taxes|tax|vat)\b/i.test(after)], 'after the lapse of': ['after'], 'in the event of': ['in case of'], 'on account of': ['because of', (before, after) => !/\b(?:pa(?:id|y|yments?)|sums?|money|credited|amounts?|received)\b/i.test(before) && !atStart(before, after)],
  'e.g.': ['for example'], 'i.e.': ['that is'],

  // Actions.
  settle: ['pay', (before, after) => verb('(?:the|your|their|all|any)\\s+' + BILLS)(before, after) && !/\b(?:disputed?|court|claims?)\b/i.test(after)], settled: ['paid', (before) => /\b(?:bills?|dues|balances?|amount due|fees?)\s+(?:is|are|has been|have been|must be|shall be)\s+(?:not\s+)?$/i.test(before)],
  remit: ['pay', (before, after) => /\b(?:must|shall)\s+$/i.test(before) && new RegExp(`\\b(?:${PERSON})\\b`, 'i').test(before) && /^\s+(?:the|your|their)\s+(?:monthly\s+)?(?:rent|rental|dues|premiums?|amount due)\b/i.test(after)], 'monthly rental': ['monthly rent', (_before, after) => /^\s*(?:of\b|[.,;]|$|on\b|by\b)/i.test(after)],
  lodge: ['file', verb('(?:an?|the|your)\\s+(?:\\w+\\s+)?(?:claims?|appeals?|complaints?|objections?)')], lodged: ['filed', (before) => CLAIMS(before) && /\b(?:be|is|are|was|were)\s+$/i.test(before)], entertained: ['accepted', (before) => CLAIMS(before) && /\bbe\s+$/i.test(before)],
  'borne by': ['paid by', (before) => COSTS(before)], undergoing: ['having', follows('surgery|treatment|an operation|a procedure|dialysis|tests?')], exhibiting: ['showing', follows('signs|symptoms')], 'opt for': ['choose'],
  segregate: ['separate', follows('(?:\\w+\\s+){0,2}(?:waste|garbage|trash)')], levy: ['charge', verb('an?\\s+(?:\\w+\\s+){0,2}(?:fee|charge|assessment|fine)')], utilise: ['use', (before, after) => VERB_BEFORE.test(before) || verb()(before, after)], utilised: ['used'], utilized: ['used'],
  constitutes: ['counts as', follows('an?|acceptance|consent|approval|proof|agreement|fraud|abandonment|cause|grounds|misconduct')], constitute: ['count as', (before, after) => /\b(?:do|does|shall|may|will|must|can)\s+(?:not\s+)?$/i.test(before) && notGroup(before, after)],
  'comply with': ['follow', follows(RULE_NOUNS)], 'adhere to': ['follow', follows(RULE_NOUNS)], 'abide by': ['follow', follows(RULE_NOUNS)],
  terminate: ['end', verb(AGREEMENT)], 'commencement of': ['start of'], 'remit payment': ['send payment', (before, after) => VERB_BEFORE.test(before) || atStart(before, after)],
  residing: ['living', follows('in|at|within|with')], reside: ['live', (before, after) => /\b(?:who|must|may|you|they|to)\s+$/i.test(before) && /^\s+(?:in|at|within|with)\b/i.test(after)],
  furnish: ['give', (before, after) => !/^[^.;]*\bwith\b/i.test(after) && verb('an?\\s+(?:\\w+\\s+)?cop(?:y|ies)|copies|proof|the\\s+(?:landlord|lessor|office|school|bank|employer|company)')(before, after)],
  relinquish: ['give up', verb()], 'avail of': ['use', follows('(?:(?:the|this|these|any|our|such)\\s+)?(?:\\w+\\s+)?(?:discounts?|services?|benefits?|programs?|privileges?|facility|facilities|promos?)')],
  'endeavor to': ['try to'], 'endeavour to': ['try to'], 'ascertain whether': ['find out whether'], supersedes: ['replaces'], supersede: ['replace'], 'elect to': ['choose to', (_before, after) => !/^\s+(?:an?|the|this|that|any|our|your)\b/i.test(after)],
  possess: ['have', verb('an?|at\\s+least|valid|the\\s+(?:required|necessary)')], cease: ['stop', (before, after) => VERB_BEFORE.test(before) && !/^\s+(?:to|and)\b/i.test(after)],
  rectify: ['correct', verb()], substantiate: ['prove', verb()], await: ['wait for'], divulge: ['reveal'], amend: ['change', verb()], transmit: ['send', verb('(?:the|your|all|this)\\s+(?:\\w+\\s+)?(?:forms?|documents?|reports?|payments?|requests?|applications?|copies)')],
  'ensure that': ['make sure that', (before, after) => VERB_BEFORE.test(before) || atStart(before, after)], verify: ['check', verb('that|whether|your')], demonstrate: ['show', verb('that')],
  'proceed to': ['go to', (before, after) => (/\b(?:must|should|may|please|shall|and|then|will)\s+$/i.test(before) || atStart(before, after)) && /^\s+(?:(?:the|your)\s+)?(?:[\w-]+\s+){0,2}(?:office|counter|desk|gate|area|hospital|clinic|room|window|cashier|hall|entrance|exit|building|lobby|station|registrar)\b/i.test(after)],
  discontinue: ['stop', verb('use|using|taking|the\\s+(?:medicine|medication|treatment|service)')], encounter: ['have', (before, after) => /\b(?:you|they)\s+$/i.test(before) && /^\s+(?:any\s+|a\s+)?(?:\w+\s+)?(?:problems?|difficult(?:y|ies)|issues?)\b/i.test(after)],
  inquire: ['ask', (before, after) => VERB_BEFORE.test(before) && !/^\s+into\b/i.test(after)], require: ['need', (before, after) => /\byou\s+$/i.test(before) && /^\s+(?:(?:any|more|further|additional|special|medical)\s+)*(?:assistance|help|support|information)\b/i.test(after)],
  'vacate the': ['move out of the', (before, after) => VERB_BEFORE.test(before) && /^\s+(?:unit|apartment|house|leased premises|dwelling)\b/i.test(after)], conceal: ['hide', verb()], exacerbate: ['worsen'],
  elapsed: ['passed', preceded('has|have|had')], 'bear the cost of': ['pay for'], 'bear the costs of': ['pay for'],
  incur: ['be charged', (before, after) => new RegExp(`\\b(?:you|${PERSON})\\s+(?:may|will|must|can)\\s+$`, 'i').test(before) && CHARGE(before, after)],
  reimbursed: ['paid back', (before) => new RegExp(`^(?:you|(?:the\\s+)?(?:${PERSON}))\\s+(?:(?:will|must|shall|may|can)\\s+be|is|are)\\s+$`, 'i').test(before)], 'alight from': ['get off'], 'make payment to': ['pay'], 'make payment of': ['pay'],

  // Things and qualities.
  physician: ['doctor', (_before, after) => !/^(?:['’]s)?\s+assistants?\b/i.test(after)], physicians: ['doctors', (_before, after) => !/^['’]?\s+assistants?\b/i.test(after)], medication: ['medicine'], medications: ['medicines'], personnel: ['staff', (before) => !/\b(?:each|every|a)\s+$/i.test(before)], individuals: ['people', both(notTitle, human)], persons: ['people', both(notTitle, human)],
  assistance: ['help', preceded('for|need|require|further|any|immediate|request|requesting|seek|emergency')], tardiness: ['lateness'], 'potable water': ['drinking water'], hazardous: ['dangerous', (_before, after) => !/^\s+(?:waste|materials?|substances?)\b/i.test(after)], stringent: ['strict'],
  attire: ['clothing', preceded('proper|appropriate|formal|decent|suitable|casual')], 'adverse reaction': ['bad reaction'], 'adverse reactions': ['bad reactions'], 'the remainder of': ['the rest of', (before, after) => !isMoney(before, after)],
  sufficient: ['enough', (before, after) => !/\b(?:an?|the|not|no|any|as|and|or|in|good|legally)\s+$/i.test(before) && !/^\s+(?:and|or|cause|reason|grounds|quantit|consideration|evidence|proof)/i.test(after)], outstanding: ['unpaid', follows('balances?|amounts?|dues|fees|payments?|bills?|loans?|debts?|obligations?|charges?')],
  initial: ['first', follows('payment|deposit|visit|consultation|interview|installment')], mandatory: ['required', isBe], compulsory: ['required', isBe], legible: ['readable'], complimentary: ['free', follows('breakfast|parking|tickets?|copy|copies|meals?|drinks?|shuttle|service|pass')],
  prevailing: ['current', follows('prices?|rates?|fees?')], surcharge: ['extra charge', preceded('an?|the|any|this|no|\\d+%')],
  aggregate: ['total', follows('amount|value|sum|limit|cost')], 'detrimental to': ['harmful to'], 'attributable to': ['caused by', preceded('damage|loss|injury|injuries|delay|delays')], erroneously: ['wrongly'], subsequently: ['later'], expeditiously: ['quickly'],
  immediately: ['right away', (before, after) => !atStart(before, after) && (endsClause(before, after) || /^\s+(?:if|when)\b/i.test(after))], orally: ['by mouth', (before, after) => /\b(?:taken?|administer(?:ed)?|given|swallow(?:ed)?)\b/i.test(before) && /\b(?:tablets?|capsules?|medicines?|medications?|doses?|drugs?|syrup|pills?|\d+\s?m[gl])\b/i.test(before + after) && !/\b(?:report|notif|inform|warn|explain|repeat|instruct|discuss|writing|written|oath|consent|notice|testimony|exam)/i.test(before + after)],
  'strictly prohibited': ['not allowed', banNoun], prohibited: ['not allowed', banNoun], permitted: ['allowed', (before) => /\b(?:is|are|be|not)\s+$/i.test(before)],
  inquiries: ['questions', (before, after) => /^(?:[\d.)(]+\s+)?for\s+$/i.test(before) && /^\s*(?:,|about\b|regarding\b)/i.test(after)],
};

const papel = starts('(?:ng|ang)\\s+(?:mga\\s+)?(?:(?:\\p{L}+|\\d+)\\s+(?:na\\s+)?)?(?:form|dokumento|aplikasyon|id|kopya|papeles|sertipiko|resibo)');
const FIL: Record<string, readonly [to: string, when?: Guard]> = {
  'alinsunod sa': ['ayon sa', (before, after) => !atStart(before, after)], 'naaayon sa': ['ayon sa'], 'hinggil sa': ['tungkol sa'],
  kinakailangang: ['kailangang'], kinakailangan: ['kailangan'],
  'kung sakaling': ['kung'], sapagkat: ['dahil'], subalit: ['pero'], ngunit: ['pero'], // "Ang upang itinakda" is about rent.
  upang: ['para', (before) => !/(?:\b(?:ang|sa|mga|na|at)|ng)\s+$/i.test(before)],
  // "Ipasa" can also mean to pass an exam or a law, so the paper being handed in must be named.
  magsumite: ['magpasa', papel], isumite: ['ipasa', papel],
  // On its own, "maaaring" can also mean "might", so only the clear ban is changed.
  'hindi maaaring': ['hindi puwedeng'],
  'ipinagbabawal ang': ['bawal ang'], karagdagang: ['dagdag na'], kaagad: ['agad'],
  datapwat: ['pero'], lamang: ['lang', (before) => !/\b(?:may|mayroong|meron|merong|ang|ng|walang|wala|nang)\s+$/i.test(before)], 'ukol sa': ['tungkol sa', (before, after) => !/\b(?:ay|para|lamang|lang)\s+$/i.test(before) && !/\b(?:lamang|lang)\b/i.test(after)], 'bunsod ng': ['dahil sa'], 'buhat sa': ['mula sa'], 'nakasaad sa': ['nakasulat sa'],
  'nararapat na': ['dapat', (before, after) => !/\b(?:ang|ng|sa|mga)\s+$/i.test(before) && /^\s+(?:mag|ipa|isu)\p{L}+/iu.test(after)],
  sakaling: ['kung', atStart], 'magtungo sa': ['pumunta sa'], 'tumungo sa': ['pumunta sa'], 'magsadya sa': ['pumunta sa'], 'ipagbigay-alam': ['ipaalam'], ipabatid: ['ipaalam'],
  lagdaan: ['pirmahan'], nilagdaan: ['pinirmahan'], nilagdaang: ['pinirmahang'], lumagda: ['pumirma'], paglagda: ['pagpirma'], lagda: ['pirma'], nakalagda: ['nakapirma'],
  isasauli: ['ibabalik'], ipagkakaloob: ['ibibigay'], ipagkaloob: ['ibigay'], ipinagkakaloob: ['ibinibigay'], ipinamamahagi: ['ibinibigay'], 'magharap ng': ['magpakita ng', follows('(?:\\p{L}+\\s+){0,2}(?:id|sertipiko|sertipikong|resibo|dokumento|patunay|katibayan)')],
  nangungupahan: ['umuupa'], karamdaman: ['sakit'], 'kalakip ang': ['kasama ang'], paunawa: ['abiso', preceded('ng|ang|na')],
  isauli: ['ibalik'], isinauli: ['ibinalik'], naisauli: ['naibalik'], pagsasauli: ['pagbabalik'], liham: ['sulat'], katibayan: ['patunay', follows('ng')],
  kasapi: ['miyembro'], kasaping: ['miyembrong'], panauhin: ['bisita'], kawani: ['empleyado'], tanggapan: ['opisina'], salapi: ['pera'],
  // "Mag-aaral" alone can also mean "will study".
  'mag-aaral': ['estudyante', preceded('mga|bawat')],
  nasabing: ['binanggit na', (before) => /\b(?:ang|ng|sa|mga)\s+$/i.test(before)],
};

for (const outcome of OUTCOMES) {
  if (outcome === 'be entitled to') continue;
  const plain = outcome.replace('be deemed', 'be considered').replace('constitute', 'count as').replace('be construed as', 'be taken as').replace('be entertained', 'be accepted').replace('incur', 'be charged').replace('terminate', 'end').replace('commence', 'start');
  const own: Guard = outcome === 'constitute' ? both(notInCondition, notGroup) : outcome === 'incur' ? both(notInCondition, CHARGE, (before) => new RegExp(`\\b(?:you|${PERSON}|payments?)\\s+$`, 'i').test(before)) : outcome === 'be entertained' ? both(notInCondition, CLAIMS) : / on$/.test(outcome) ? both(notInCondition, aboutThing) : notInCondition;
  const when: Guard = (before, after) => own(before, after) && !BY_SOMEONE.test(after);
  EN[`shall ${outcome}`] = [`will ${plain}`, when];
  EN[`shall not ${outcome}`] = [`will not ${plain}`, when];
}
const toRules = (list: typeof EN): WordingRule[] => Object.entries(list).map(([from, [to, when]]) => ({ from, to, when })).sort((a, b) => b.from.length - a.from.length);
export const ENGLISH_RULES = toRules(EN);
export const FILIPINO_RULES = toRules(FIL);

/** Raised whenever a rule changes, so test results say which rules made them. */
export const WORDING_VERSION = '6.0.1';
