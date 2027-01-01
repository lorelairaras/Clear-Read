import { describe, expect, it } from 'vitest';
import { changedRanges, definedWords, placeHints, sentenceParts } from '../../src/domain/hints';
import { plainSentence } from '../../src/domain/plain';

const show = (text: string, language: 'en' | 'fil' = 'en', kind = 'text') => sentenceParts(text, [], placeHints([{ id: 'a', text, kind }], language).get('a') ?? []).map((part) => (part.kind === 'hint' ? ` [${part.text}]` : part.text)).join('');
const marked = (source: string, shown: string) => changedRanges(source, shown).map(([from, to]) => shown.slice(from, to));

describe('short meanings', () => {
  it.each([
    ['A parent must give written consent first.', 'A parent must give written consent [permission] first.'],
    ['The Lessee shall pay the rent.', 'The Lessee [renter] shall pay the rent.'],
    ['A late fee of PHP 5 per day shall accrue.', 'A late fee of PHP 5 per day shall accrue [build up].'],
    ['The fee is waived for senior citizens.', 'The fee is waived [not charged] for senior citizens.'],
    ['The tenant is liable for damage.', 'The tenant is liable [legally responsible] for damage.'],
    ['(a) Affidavit of loss', '(a) Affidavit [sworn written statement] of loss'],
  ])('%s', (text, expected) => expect(show(text)).toBe(expected));
  it.each([
    'Any claim for refund of fees is waived.', 'The right to contest the fees is waived.', 'Your right to recover the filing fee is waived if you do not appeal.',
    'Beneficiary shall mean the cooperative named in Annex A.', 'The term lessee as used here means a government agency.', 'The beneficiary barangay must open a bank account.', 'Fill out the Beneficiary Designation Form.',
    'Defendant Corporation failed to answer.', 'The defendant/s shall pay the costs.', 'The child tax credit is non-refundable.', 'The court set a probationary period of two years for the accused.', 'All interest and fees accrue to the lender.',
    'Benefits that do not earn interest accrue to the heirs.', 'The third-party plaintiff must answer.', 'Portal venous hypertension was seen.', 'Intra-abdominal hypertension was seen.', 'Hypertension of the portal vein was seen.',
    'Baptism is an ordinance of the church.', 'The court approved the consent decree.', 'Insert [name of lessee] here.', 'The [Lessee] shall pay.', '“The lessee shall pay rent.', 'The lessee must leave at once.”', "The sign says 'the lessee must pay' in red.",
    'The lessee i.e. the renter pays.', 'AFFIDAVIT OF LOSS',
    'Income from this source is liable for tax.', 'Goods are liable for customs duties.',
    'You consent to the terms.', 'The age of consent is sixteen.', 'Premium seats cost more.', 'The path is liable to flood.',
    'The cause of action accrues on filing.', 'The right to interest does not accrue.', 'Salaries are paid in arrears.', 'The Grievance Committee meets on Monday.',
    'City Ordinance No. 5 applies.', 'The lessee (the person renting) pays.', 'The lessee means the person renting.', 'A lessee is a person who rents.',
    'The sign says “no refund without consent” in red.', 'He waived his rights.', 'Rights may be waived.', 'Write to consent@example.com today.', 'NON-REFUNDABLE',
  ])('adds nothing to: %s', (text) => expect(show(text)).toBe(text));
  it('explains a word once on a page, and leaves headings and table rows alone', () => {
    const text = 'The lessee pays. ';
    expect([...placeHints([{ id: 'a', text, kind: 'text' }, { id: 'b', text, kind: 'text' }], 'en').keys()]).toEqual(['a']);
    expect(show(text, 'en', 'heading')).toBe(text);
    expect(show(text, 'en', 'row')).toBe(text);
  });
  it('leaves a word alone on every page when the document defines it', () => {
    const defined = definedWords(['“Beneficiary” means a registered cooperative.', 'hereinafter called the “LESSEE”.']);
    expect(placeHints([{ id: 'a', text: 'The Beneficiary shall report to the lessee.', kind: 'text' }], 'en', defined).get('a')?.map((hint) => hint.word)).toEqual(['lessee']);
  });
  it('adds nothing in the middle of a quote that runs over several sentences', () => {
    const page = ['He wrote: “Leave now.', 'The lessee must pay.', 'Thank you.” The lessor must reply.'].map((text, index) => ({ id: String(index), text, kind: 'text', block: 1 }));
    expect([...placeHints(page, 'en').keys()]).toEqual(['2']);
  });
  it('uses the language of the menus', () => expect(show('The lessee pays.', 'fil')).toBe('The lessee [umuupa] pays.'));
});

describe('marks on changed words', () => {
  it('marks only what differs', () => {
    expect(marked('Applicants shall obtain written consent prior to filing.', 'Applicants must get written consent before filing.')).toEqual(['must get', 'before']);
    expect(marked('Pay no later than June 15.', 'Pay on or before June 15.')).toEqual(['on or before']);
    expect(marked('Entry is free of charge to members.', 'Entry is free to members.')).toEqual(['free']);
    expect(marked('Kung sakaling umulan, huwag pumunta.', 'Kung umulan, huwag pumunta.')).toEqual(['Kung']);
    expect(marked('Nothing here.', 'Nothing here.')).toEqual([]);
  });
  it('never changes the text, whatever is marked or explained', () => {
    for (const text of ['Applicants shall obtain written consent prior to filing the affidavit.', 'The lessee, prior to leaving, must obtain a certified true copy.', 'Ang aplikante ay kinakailangang magsumite ng form.']) {
      const shown = plainSentence({ id: 'a', text, kind: 'text' }, 'en').text;
      const parts = sentenceParts(shown, changedRanges(text, shown), placeHints([{ id: 'a', text: shown, kind: 'text' }], 'en').get('a') ?? []);
      expect(parts.filter((part) => part.kind !== 'hint').map((part) => part.text).join('')).toBe(shown);
    }
  });
});
