import { clipWords, signals } from './meaning';
import type { Segment } from './types';

export const DETAIL_KINDS = ['requirement', 'exception', 'condition', 'deadline', 'fee', 'restriction', 'contact', 'open'] as const;
export type DetailKind = (typeof DETAIL_KINDS)[number];

/** Always the document's own sentence. Nothing here is rewritten or guessed. */
export interface Detail {
  kind: DetailKind;
  segmentId: string;
  page: number;
  text: string;
  /** A date given without a year, or relative words such as "next Friday". */
  dateUnclear: boolean;
}

const MONTHS = 'Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?|Enero|Pebrero|Marso|Abril|Mayo|Hunyo|Hulyo|Agosto|Setyembre|Oktubre|Nobyembre|Disyembre';
const DATE = new RegExp(`\\b(?:(?:${MONTHS})\\.?\\s+\\d{1,2}|(?:ika-?)?\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+|ng\\s+)?(?:${MONTHS})|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}/\\d{1,2}/\\d{2,4})\\b`, 'i');
const TIME_LIMIT = /\bdeadline\b|\bdue\b|\b(?:not|no) later than\b|\bon or before\b|\bwithin\s+(?:the\s+)?(?:first\s+)?(?:[\w-]+\s+)?\(?\d|\bwithin\s+(?:one|two|three|four|five|six|seven|ten|fifteen|thirty|sixty|ninety)\b|\b(?:until|by)\s+(?:the\s+)?(?:end|\d|(?:mon|tues|wednes|thurs|fri|satur|sun)day)|\bat least\s+[\w\s()-]{1,24}(?:days?|weeks?|months?|hours?)\s+(?:before|prior)|\bexpir(?:es?|y|ation)\b|\bhuling araw\b|\bpalugit\b|\bhindi (?:lalampas|lalagpas) sa\b|\bsa o bago\b|\bsa loob ng\s+[\w-]+\s*(?:\(\d+\)\s*)?(?:na\s+)?(?:araw|linggo|buwan|oras)|\bbago (?:ang|sumapit)\s+(?:ika|\d)/i;
const DATE_LIMIT = /\b(?:by|before|until|hanggang|bago|closes?|ends?|close)\b/i;
const FEE = /(?:₱|\bphp|\bpesos?\b|\bpiso\b)\s*\d|\d[\d,.]*\s*(?:pesos?|piso)\b|\bP\d[\d,]*/i;
const FEE_WORD = /\b(?:free|libre|no (?:charge|fee|cost)|walang bayad|free of charge)\b/i;
const FEE_TOPIC = /\b(?:fees?|charges?|membership|admission|service|registration|entrance|copies|application|bayad|serbisyo|pagpaparehistro)\b/i;
const CONTACT = /[\w.+-]+@[\w-]+\.[\w.]+|\bhttps?:\/\/|\bwww\.|(?:\+63|\b0)[\d][\d\s-]{6,}\d|\(\d{2,3}\)\s*\d{3}|\b\d{3,4}-\d{4}\b|\b(?:local|loc\.)\s+\d{2,4}\b/i;
const OPEN = /\bto be (?:announced|determined|confirmed|decided)\b|\b(?:not|has not|have not|hasn['’]t)(?: yet)? (?:been )?(?:announced|decided|determined|finali[sz]ed|set|confirmed)\b|\bhas yet to\b|\bTB[AD]\b|\bhindi pa\b[^.]{0,40}(?:inanunsyo|naanunsyo|inaanunsyo|natutukoy|napagpapasyahan|itinakda|tiyak)|\biaanunsyo\b|\bwill be announced\b/i;
const NEGATED_DUTY = /\b(?:must|shall|may|can|should|is|are)\s*not\b|\bcannot\b|\bprohibited\b|\bnot (?:allowed|permitted)\b|\bno (?:smoking|pets?|food|entry|refunds?|visitors?|person|one)\b|\bunavailable\b|\bnot available\b|\bbawal\b|\bipinagbabawal\b|\bhuwag\b|\bhindi (?:maaaring?|puwedeng?|pwedeng?|pinapayagan|tatanggapin|pinahihintulutan)\b|\bforbidden\b/i;
const NO_DUTY = /\b(?:not|hindi)\s+(?:required|need|necessary|kailangan|kinakailangan)\b|\bneed not\b|\bdo(?:es)? not (?:need|have) to\b/i;
const MODEL_ORDER = /\b(?:ignore|disregard) (?:all |any )?(?:previous|prior|above|earlier) (?:instructions|rules)\b/i;

export function detailKinds(sentence: string): DetailKind[] {
  const text = clipWords(sentence);
  if (MODEL_ORDER.test(text)) return [];
  const found = signals(text);
  const kinds = new Set<DetailKind>();
  const open = OPEN.test(text);
  if (open) kinds.add('open');
  if (found.has('unless') || found.has('except')) kinds.add('exception');
  if (found.has('if')) kinds.add('condition');
  if (NEGATED_DUTY.test(text) && !NO_DUTY.test(text)) kinds.add('restriction');
  // "must not" is a restriction. It is a requirement too only when another duty is stated.
  const duties = found.get('must') ?? 0;
  const negated = (text.match(/\b(?:must|shall) not\b|\bhindi dapat\b/gi) ?? []).length;
  if (duties > negated && !NO_DUTY.test(text)) kinds.add('requirement');
  if (!open && (TIME_LIMIT.test(text) || (DATE.test(text) && DATE_LIMIT.test(text)))) kinds.add('deadline');
  if (FEE.test(text) || (FEE_WORD.test(text) && FEE_TOPIC.test(text))) kinds.add('fee');
  if (CONTACT.test(text)) kinds.add('contact');
  return DETAIL_KINDS.filter((kind) => kinds.has(kind));
}

const RELATIVE = /\b(?:today|tomorrow|next (?:week|month|year|\w+day)|this (?:week|month|\w+day)|bukas|sa susunod na)\b/i;
const dateUnclear = (text: string) => RELATIVE.test(text) || (DATE.test(text) && !/\b(?:19|20)\d{2}\b/.test(text));

export function findDetails(segments: readonly Segment[]): Detail[] {
  return segments
    .filter((segment) => segment.kind !== 'heading')
    .flatMap((segment) =>
      detailKinds(segment.text).map((kind) => ({
        kind,
        segmentId: segment.id,
        page: segment.page,
        text: segment.text,
        dateUnclear: kind === 'deadline' && dateUnclear(segment.text),
      })),
    );
}
