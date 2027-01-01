import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyFixes, checkWriting, isSlip, sentencesOf } from '../../src/domain/writing';

const fixed = (text: string) => applyFixes(text, checkWriting(text).filter(isSlip));
const kinds = (text: string) => checkWriting(text).map((finding) => finding.kind);

describe('small slips', () => {
  it.each([
    ['Please send the the form.', 'Please send the form.'],
    ['Pumunta sa sa opisina.', 'Pumunta sa opisina.'],
    ['I will recieve it tommorow.', 'I will receive it tomorrow.'],
    ['Goverment offices are closed.', 'Government offices are closed.'],
    ['Please bring  your ID , thank you.', 'Please bring your ID, thank you.'],
    ['Bring pens,paper and ID.', 'Bring pens, paper and ID.'],
    ['Yes, i will come and i’m happy.', 'Yes, I will come and I’m happy.'],
    ['The office is closed. please come back.', 'The office is closed. Please come back.'],
    ['This is a easy form. It is an useful one.', 'This is an easy form. It is a useful one.'],
    ['Wait a hour for an reply.', 'Wait an hour for a reply.'],
    ['You should of called.', 'You should have called.'],
    ['the the the form', 'the form'], ['It WOULD OF BEEN nice.', 'It WOULD HAVE BEEN nice.'], ['The the office is closed.', 'The office is closed.'], ['It is an university.', 'It is a university.'],
    ['One word,, two words.', 'One word, two words.'], ['So i left, and maybe i’ll return.', 'So I left, and maybe I’ll return.'], ['He sent an letter.', 'He sent a letter.'], ['She is an  teacher.', 'She is a teacher.'], ['i think so.', 'I think so.'], ['Is it you ?', 'Is it you?'],
  ])('%s', (text, expected) => expect(fixed(text)).toBe(expected));

  it.each([
    'He said that that rule had had its day.', 'It is a one-time fee for a university user.', 'An heir may file a European claim.', 'It is an historic house and a historic day.',
    'Write to juan.cruz@example.com or see www.example.com/a,b today.', 'Pay PHP 1,500.50 by 5 p.m. on June 5.', 'Bring: ID, pen, etc. and a form.', '(i) the form and (ii) the fee',
    'Vitamin A is good. Plan A applies.', 'Name:      Juan Cruz', 'Wait... then call.', 'You must of course reply.', 'See Sec. 5 and Art. 3.', 'The No. 5 bus stops at Brgy. San Juan.', 'Ito ang a at ang b.',
    'She is an MBA student with a UN job.', 'Is it a yes? No.', 'The company (ABC Inc.) agreed.', 'He got an A in class.', 'Kumain na na ba siya?', 'a) the first item', 'Version 2.0 is out.', 'We met Dr. Santos and J. Cruz.',
  ])('says nothing about: %s', (text) => expect(checkWriting(text).filter(isSlip)).toEqual([]));
});

describe('ordinary correct writing', () => {
  // Written by an independent reviewer to sit on the weak spots of these checks.
  const lines = readFileSync('tests/fixtures/correct-writing.txt', 'utf8').split(/\r?\n/).filter(Boolean);
  it('has enough lines to mean something', () => expect(lines.length).toBeGreaterThan(200));
  it.each(lines)('says nothing about: %s', (line) => expect(checkWriting(line).filter(isSlip).map((finding) => [finding.kind, line.slice(finding.from, finding.to), finding.fix])).toEqual([]));
});

describe('hard cases from the second review', () => {
  it.each([
    'Juan  Manila', 'Prepared by  Noted by', 'Name of child  Age', 'Date: 5 May  Time: 3 p.m.', 'Coffee  free', 'My mother an father are here.', 'Bring a pen an paper to class.', 'I will go an visit her.',
    'Si Mr. Ang ang nagbayad ng renta.', 'Si Gng. Ang ang guro.', 'Ang ang pangalan niya.', 'My my, how you have grown!', 'Oh my my.', 'A a, B b, C c', 'It is what I was thinking of of course.',
    '"I recieve it\nevery day."', '“I recieve it every day.\nIt is a easy job.', 'The sched. this week is full.', 'Was it the money? the job? the house?', 'Mr. Thier called.', 'Ms. Wich teaches.', 'Use gate a entrance.', 'Press the key marked ?', 'Sige.. See you',
  ])('says nothing about: %s', (text) => expect(checkWriting(text).filter(isSlip)).toEqual([]));
  it('checks again after a quote ends', () => expect(fixed('“I recieve it.” It is a easy job.\n\nI recieve it.')).toBe('“I recieve it.” It is an easy job.\n\nI receive it.'));
});

describe('easier to read', () => {
  const long = `Please ${'note the date and '.repeat(7)}call us.`;
  it('points at long sentences, also when the lines were cut to fit a page', () => {
    expect(kinds(long)).toEqual(['long']);
    expect(kinds(long.replace('the date and note the date and note the date and note the date', 'the date and note the date and note the date and note\nthe date'))).toContain('long');
    expect(kinds('This one is short. So is this one.')).toEqual([]);
  });
  it('offers the same safe swaps as the reader, and short meanings', () => {
    const findings = checkWriting('Applicants must obtain written consent prior to filing.');
    expect(findings.map((finding) => [finding.kind, finding.fix ?? finding.note])).toEqual([['simpler', 'get'], ['explain', 'permission'], ['simpler', 'before']]);
  });
  it('changes the article together with the word', () => {
    const text = 'Please correct an erroneous entry.';
    expect(applyFixes(text, checkWriting(text))).toBe('Please correct a wrong entry.');
  });
});

describe('odd input', () => {
  it.each(['the the\u0301 cup', 'Recieve\u0301 it', 'Juan,,Cruz,Manila', 'Item\t\tQty', 'He wrote “I recieve it tommorow” here.', 'We open adress.csv today.', 'Let i be a number.'])('leaves alone: %s', (text) => expect(fixed(text)).toBe(text));
  it.each([['one long line', 'the office will be closed on monday and we reply '], ['no spaces', 'a'], ['dots', 'a.b-c.'], ['slips', 'It is a easy the the form , ok. ']])('stays quick on %s', (_, part) => {
    const text = part.repeat(Math.ceil(50_000 / part.length)).slice(0, 50_000);
    const start = performance.now();
    checkWriting(text);
    // Far above the usual time, so that a busy computer does not fail this.
    expect(performance.now() - start).toBeLessThan(5000);
  }, 30_000);
});

describe('positions', () => {
  it('always point at the right words', () => {
    const text = 'One line.\n\nApplicants must obtain the the form prior to filing. It is a easy form.\n- Please bring your  own ID';
    for (const { text: sentence, from } of sentencesOf(text)) expect(text.slice(from, from + sentence.length)).toBe(sentence);
    expect(checkWriting(text).map((finding) => text.slice(finding.from, finding.to))).toEqual(['obtain', 'the the', 'prior to', 'a easy', '  ']);
    expect(applyFixes(text, checkWriting(text))).toBe('One line.\n\nApplicants must get the form before filing. It is an easy form.\n- Please bring your own ID');
  });
  it('has nothing left to fix after fixing', () => {
    for (const text of ['the the the form', 'a  a easy  easy form ,, and i recieve  it .. ok', 'Yes , i  will of  course.']) {
      let now = text;
      for (let round = 0; round < 5; round += 1) now = fixed(now);
      expect(fixed(now)).toBe(now);
    }
  });
});
