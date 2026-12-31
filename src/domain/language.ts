import type { Language } from './types';

const ENGLISH = new Set(
  'the of and to in is are for that this with be by or not must may will should from an a on at as if you your their any all when who which before after has have it'.split(' '),
);
const FILIPINO = new Set(
  'ang ng mga sa na ay at para kung hindi ito may o si ni kay nang mula bago dapat maaari maaaring lamang po ninyo inyong iyong kailangan bawat walang wala huwag pagkatapos hanggang kapag upang nito'.split(' '),
);

export function words(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu) ?? [];
}

/** Counts common function words. Short or name-only text honestly returns "unknown". */
export function detectLanguage(text: string): Language {
  let en = 0;
  let fil = 0;
  for (const word of words(text)) {
    if (ENGLISH.has(word)) en += 1;
    if (FILIPINO.has(word)) fil += 1;
  }
  const total = en + fil;
  if (total < 2) return 'unknown';
  const share = fil / total;
  if (share >= 0.7) return 'fil';
  if (share <= 0.25) return 'en';
  return 'mixed';
}
