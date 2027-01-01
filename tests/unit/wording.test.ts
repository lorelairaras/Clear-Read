import { readFileSync } from 'node:fs';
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
    'The tax is subsequent to the lien of the bank.',
    'In accordance with the court order, the tenant has left.',
    'Alinsunod sa batas, may karapatan kang umapela.',
    // Fourth independent review, 2027-01-01.
    "It is not permitted to smoke in the hall.",
    "Members shall pay no fee.",
    "Bayaran ang upang itinakda sa kontrata.",
    "The bank has a lien prior to ours.",
    // Third independent review, 2027-01-01.
    'The tenant shall not make changes.',
    'The supplier shall not make any promise about delivery.',
    "You must report the leak in order to end the lease.",
    "The plan pays 80% of hospital costs in excess of PHP 10,000.",
    "You will get a card upon receipt of your payment.",
    "The tenant may move in upon completion of repairs.",
    "The age must be not less than 18 or more than 60.",
    "Owners, no less than tenants, must follow the fire rules.",
    "The employee shall return to the same position after maternity leave.",
    "The supplier shall not take responsibility for delays.",
    "Dapat isumite ang pagsusulit bago ang Lunes.",
    "Open the file named additional_fees.pdf first.",
    "Open the file named additional-fees.pdf first.",
    "Ask whether or not later than June 5 is allowed.",
    "Pay not later than may be needed.",
    "For inquiries into misconduct, a panel is formed.",
    "If you are not permitted to work, call the office.",
    "The mortgage is prior to all other claims.",
    // Second independent review, 2027-01-01.
    'He was arrested by virtue of a warrant.',
    'The landlord is named as an additional insured on the policy.',
    "The consent of the parents is required to travel abroad.",
    "A guardian is required to open an account.",
    "At least three members are required to form a quorum.",
    "Members shall get a free copy.",
    "The seller shall keep the deposit if the buyer cancels.",
    "The company shall not pay for lost items.",
    "The doctor shall refer to the patient’s chart.",
    "The rule applies whether or not more than 10 people attend.",
    "State your place and date of birth.",
    "The land is free of charge or encumbrance.",
    "Your documents must be in order to avoid delays.",
    "The court may remit the fee if you cannot pay.",
    "Nurses must ascertain that the bed rails are locked.",
    "It is illegal to initiate a student by force.",
    "The results will inform the policy.",
    "Authority resides with the board.",
    "Rent for the subsequent month is due today.",
    "The rights pertaining to the land are listed below.",
    "Acts in excess of the authority are void.",
    "The insurer may rescind the policy from its first day.",
    "Time runs upon receipt of the decision by the lawyer.",
    "Any inquiries into the accident must stop.",
    "Show proof of residence for at least one year.",
    "Deaths must be notified.",
    "The allowance is in addition to your salary.",
    "The penalty is not less than 10 nor more than 50 pesos.",
    "Isulat ang dahilan sa pagliban.",
    "Kung ikaw ay sakaling maaksidente, tumawag agad.",
    "Hindi ko nasabing may utang ako.",
    "Maaaring mamatay ang pasyente.",
    "Ipinagbabawal ng batas ang pagsusugal.",
  ])('%s', (text) => expect(plain(text)).toBe(text));
});

describe('sentences that become simpler and keep their meaning', () => {
  it.each([
    ['Applicants shall submit the form prior to June 5.', 'Applicants must submit the form before June 5.'],
    ['Applications shall be submitted not later than 4 p.m.', 'Applications must be submitted on or before 4 p.m.'],
    ['Employees are required to wear an ID.', 'Employees must wear an ID.'],
    ['Pets are not permitted to enter.', 'Pets must not enter.'],
    ['Interest is charged at not more than 3% per annum.', 'Interest is charged at not more than 3% per year.'],
    ['A request must be made in accordance with the rules.', 'A request must be made according to the rules.'],
    ['Submit Form A not later than June 5.', 'Submit Form A on or before June 5.'],
    ['Take Vitamin A prior to meals.', 'Take Vitamin A before meals.'],
    ['In order to end the lease, call us.', 'To end the lease, call us.'],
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

/** These once came out with a wrong duty ("the contract must expire"). Now "shall" becomes "will" where nobody has to act. */
describe('what will happen is not a duty', () => {
  it.each([
    ["This contract shall expire on 5 June 2027.", "This contract will expire on 5 June 2027."],
    ["The lessor shall not be liable for any loss.", "The lessor will not be liable for any loss."],
    ["Interest shall accrue each month.", "Interest will accrue each month."],
    ["The repeal of the ordinance shall take effect on January 1.", "The repeal of the ordinance will take effect on January 1."],
    ["The contractor shall commence work within five days.", "The contractor must start work within five days."],
    ["The cancellation of your insurance shall take effect on June 30.", "The cancellation of your insurance will take effect on June 30."],
    ["Entry is not permitted to persons under 18.", "Entry is not permitted to people under 18."],
    ['The deposit shall be forfeited.', 'The deposit will be forfeited.'],
    ['If the fee shall be charged, tell us.', 'If the fee shall be charged, tell us.'],
    ['"Premises" shall mean the building.', '"Premises" means the building.'],
  ])('%s', (source, output) => expect(plain(source)).toBe(output));
});

describe('numbers written twice', () => {
  it.each([
    ['Return it within thirty (30) days.', 'Return it within 30 days.'],
    ['Pay one hundred twenty (120) pesos.', 'Pay 120 pesos.'],
    ['About forty percent (40%) agreed.', 'About 40% agreed.'],
    ['Magbayad sa loob ng tatlumpung (30) araw.', 'Magbayad sa loob ng 30 araw.'],
    // The two numbers are different, so the reader has to see both.
    ['Return it within thirty (60) days.', 'Return it within thirty (60) days.'],
    ['Pay one hundred twenty (20) pesos.', 'Pay one hundred twenty (20) pesos.'],
    ['Choose between ten and twenty (20) units.', 'Choose between ten and twenty (20) units.'],
    ['Come on the fifth (5) day.', 'Come on the fifth (5) day.'],
    ['Read chapter two (2%) first.', 'Read chapter two (2%) first.'],
    ['The form says “thirty (30) days”.', 'The form says “thirty (30) days”.'],
  ])('%s', (source, output) => expect(plain(source)).toBe(output));
});

describe('everyday words for formal ones', () => {
  it.each([
    ['Should you require assistance, call us.', 'If you need help, call us.'],
    ['Employees are entitled to five days of leave.', 'Employees have a right to five days of leave.'],
    ['The lease is hereby cancelled.', 'The lease is cancelled.'],
    ['You may file an appeal as per the rules.', 'You may file an appeal according to the rules.'],
    ['We reserve the right to close accounts.', 'We may close accounts.'],
    ['Kindly submit the duly accomplished form.', 'Please submit the completed form.'],
    ['The stub does not constitute approval.', 'The stub does not count as approval.'],
  ])('%s', (source, output) => expect(plain(source)).toBe(output));
});

/** Sentences from the review of 2027-01-01, each followed by the output that was read and accepted. */
describe('review sentences', () => {
  const lines = readFileSync('tests/fixtures/wording-review.txt', 'utf8').trim().split(/\r?\n/);
  const pairs = lines.flatMap((line, index) => (index % 2 ? [] : [[line, lines[index + 1]!.slice(2)] as const]));
  it.each(pairs)('%s', (source, output) => expect(plainSentence({ id: 'x', text: source, kind: 'text' }, detectLanguage(source)).text).toBe(output));
  it.each([
    'The Tenant is solely responsible for any damage caused by guests.',
    'Take two (2) 500 mg tablets.',
    'The Contractor shall apply two coats of paint.',
    'Employees shall keep their seniority.',
  ])('stays as it is: %s', (text) => expect(plain(text)).toBe(text));
});
