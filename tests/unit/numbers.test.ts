import { describe, expect, it } from 'vitest';
import { compareMeaning } from '../../src/domain/meaning';

const wrong = (source: string, claim: string) => compareMeaning(source, claim, { translated: true }).includes('number');

describe('numbers across English and Filipino', () => {
  it.each([
    ['Pay within seventy days.', 'Magbayad sa loob ng walumpung araw.'], ['Bring thirteen forms.', 'Magdala ng labing-apat na form.'],
    ['Magbayad sa loob ng pitumpung araw.', 'Pay within eighty days.'], ['Kinse ang kailangan.', 'Sixteen are needed.'], ['Come on the second day.', 'Pumunta sa ikatlong araw.'],
    ['The fund has PHP 5 million.', 'Ang pondo ay may PHP 5.'], ['The fund has PHP 5 million.', 'Ang pondo ay may PHP 5 bilyon.'], ['Take it twice a day.', 'Inumin ito araw-araw.'],
    ['Pay within twenty-five days.', 'Magbayad sa loob ng ilang araw.'], ['Pay within twenty-one days.', 'Magbayad sa loob ng dalawampung araw.'],
  ])('%s is not %s', (source, claim) => expect(wrong(source, claim)).toBe(true));
  it.each([
    ['Pay within seventy days.', 'Magbayad sa loob ng pitumpung araw.'], ['Bring thirteen forms.', 'Magdala ng labintatlong form.'], ['Pay within twenty-five days.', "Magbayad sa loob ng dalawampu't limang araw."],
    ['Pay within twenty-one days.', "Magbayad sa loob ng dalawampu't isang araw."], ['Come on the second day.', 'Pumunta sa ikalawang araw.'], ['The fund has PHP 5 million.', 'Ang pondo ay may PHP 5 milyon.'], ['Bring one form.', 'Magdala ng isang form.'],
  ])('%s matches %s', (source, claim) => expect(wrong(source, claim)).toBe(false));
  it('sees a lost "billion" in one language', () => expect(compareMeaning('The fund has PHP 5 billion.', 'The fund has PHP 5.')).toContain('number'));
});
