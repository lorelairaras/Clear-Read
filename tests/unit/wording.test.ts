import { describe, expect, it } from 'vitest';
import { detectLanguage } from '../../src/domain/language';
import { compareMeaning } from '../../src/domain/meaning';
import { plainSentence } from '../../src/domain/plain';

const plain = (text: string) => {
  const language = detectLanguage(text);
  return plainSentence({ id: 'p1.1', text, kind: 'text' }, language === 'unknown' ? 'en' : language).text;
};

/** Found by an independent review, 2027-01-01. Each of these once came out with a different meaning. */
describe('sentences that must stay exactly as written', () => {
  it.each([
    'Students must not: leave the room without permission; use a phone during class; bring food into the lab.',
    'You must do one of these: bring your passport to the office; send a certified copy by post; ask a lawyer to confirm your identity.',
    'Huwag gawin ito: lumabas ng silid nang walang paalam; gumamit ng telepono sa klase; magdala ng pagkain sa silid.',
    'Doors open at eight in the morning; seats are given in order of arrival.',
    'No employee shall be required to work on a rest day.',
    'No applicant is required to submit an original copy.',
    'Neither parent is required to attend the hearing.',
    'Nobody is obliged to sign the form.',
    'No fee shall be required to be paid by senior citizens.',
    'You are not, in any case, required to attend.',
    'A permit is required to build a fence.',
    'Nothing in this section shall prevent a member from appealing.',
    'Email your form to assistance@dswd.example.',
    'Go to www.example.gov/assistance for the form.',
    'Write to permits@city.example for the form.',
    'Ipadala ang form sa kaagad@tanggapan.example at hintayin ang sagot.',
    'Building permits must be posted at the site.',
    'Patients must give informed consent before surgery.',
    'Bring your proof of purchase to the store.',
    'Pay at the counter prior to purchase of a ticket.'.replace('prior to', 'before'),
    'A majority of the votes cast is needed to pass the proposal.',
    'Wages continue for a number of days equal to the delay.',
    'The law provided that fees are free for children.',
    'The deed of conveyance must be registered.',
    'Exhibits A and B must be attached to the complaint.',
    'Take the tablet immediately before meals.',
    'Members shall have the right to appeal.',
    'This contract shall expire on 5 June 2027.',
    'The lessor shall not be liable for any loss.',
    'Interest shall accrue each month.',
    'If the tenant shall pay late, a fee applies.',
    'The employee was terminated for cause.',
    'The commencement exercises will be held on 5 June 2027.',
    'The school retains the right to refuse entry.',
    'You may retain a lawyer.',
    'Kasalukuyang sinusuri ang iyong aplikasyon.',
    'Magbigay ng paunang bayad na PHP 500.',
    '‘The tenant shall pay rent prior to entry.’',
    "The form says 'prior to' in the title.",
    'The rate is not more than expected.',
    'Payment is no more than a formality.',
  ])('%s', (text) => expect(plain(text)).toBe(text));
});

describe('sentences that become simpler and keep their meaning', () => {
  it.each([
    ['Applicants shall submit the form prior to June 5.', 'Applicants must submit the form before June 5.'],
    ['The tenant shall not make changes.', 'The tenant shall not make changes.'.replace('shall', 'must')],
    ['Applications shall be submitted not later than 4 p.m.', 'Applications must be submitted on or before 4 p.m.'],
    ['Employees are required to wear an ID.', 'Employees must wear an ID.'],
    ['Pets are not permitted to enter.', 'Pets must not enter.'],
    ['The rules shall take effect on July 1.', 'The rules will start on July 1.'],
    ['Interest is charged at not more than 3% per annum.', 'Interest is charged at not more than 3% per year.'],
    ['A request must be made in accordance with the rules.', 'A request must be made according to the rules.'],
    ['Employees may purchase meals in excess of two per day.', 'Employees may buy meals more than two per day.'],
    ['For inquiries, call the office.', 'For questions, call the office.'],
    ['In the event that it rains, call us.', 'If it rains, call us.'],
    ['Hindi ipinagbabawal ang pagkuha ng litrato.', 'Hindi bawal ang pagkuha ng litrato.'],
    ['Walang sinuman ang kinakailangang magbayad.', 'Walang sinuman ang kailangang magbayad.'],
    ['Hindi maaaring magsumite ng aplikasyon maliban kung may ID.', 'Hindi puwedeng magpasa ng aplikasyon maliban kung may ID.'],
  ])('%s', (source, output) => expect(plain(source)).toBe(output));
});

describe('meaning checks added after the review', () => {
  it.each([
    ['no duty turned into a ban', 'No employee is required to work on a rest day.', 'No employee must work on a rest day.', 'negation'],
    ['amounts swapped', 'It costs PHP 50 for adults and PHP 20 for children.', 'It costs PHP 20 for adults and PHP 50 for children.', 'number'],
    ['email changed', 'Write to assistance@dswd.example.', 'Write to help@dswd.example.', 'address'],
    ['web address added', 'Bring your papers.', 'Send your papers to www.evil.example.', 'address'],
  ])('%s', (_name, source, output, problem) => expect(compareMeaning(source, output)).toContain(problem));
});
