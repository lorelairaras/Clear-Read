import { describe, expect, it } from 'vitest';
import { compareMeaning } from '../../src/domain/meaning';

describe('compareMeaning catches lost or changed facts', () => {
  const cases: [string, string, string, string][] = [
    ['lost "not"', 'You must not enter.', 'You must enter.', 'negation'],
    ['lost exception', 'Bring an ID unless you are a member.', 'Bring an ID.', 'exception'],
    ['may became must', 'Payment may be requested.', 'Payment must be requested.', 'obligation'],
    ['should became must', 'You should call first.', 'You must call first.', 'advice'],
    ['amount changed', 'The fee is PHP 250.', 'The fee is PHP 520.', 'number'],
    ['decimal moved', 'Take 1.5 ml.', 'Take 15 ml.', 'number'],
    ['unit changed', 'Return it within 30 days.', 'Return it within 30 weeks.', 'unit'],
    ['working days dropped', 'Wait 5 working days.', 'Wait 5 days.', 'unit'],
    ['per item dropped', 'PHP 5 per page.', 'PHP 5.', 'unit'],
    ['limit dropped', 'Send it not later than June 3.', 'Send it June 3.', 'limit'],
    ['at least became at most', 'Bring at least 2 photos.', 'Bring at most 2 photos.', 'limit'],
    ['before became after', 'Pay before the event.', 'Pay after the event.', 'time'],
    ['only dropped', 'Only members may enter.', 'Members may enter.', 'exception'],
    ['pending dropped', 'The date is not yet set.', 'The date is set.', 'uncertainty'],
    ['name dropped', 'Send it to the Records Office.', 'Send it to the office.', 'name'],
    ['invented date', 'The deadline will be posted.', 'The deadline is June 5.', 'number'],
    ['allowed became forbidden', 'Parking is allowed here.', 'Parking is not allowed here.', 'negation'],
    ['forbidden became allowed', 'Pets are not permitted to enter.', 'Pets are permitted to enter.', 'negation'],
    ['no duty became ban', 'You are not required to pay.', 'You must not pay.', 'negation'],
    ['no duty became duty', 'You do not need to pay.', 'You need to pay.', 'negation'],
    ['Filipino ban became duty', 'Bawal pumasok.', 'Dapat pumasok.', 'negation'],
    ['Filipino "hindi" lost', 'Hindi kailangan ang ID.', 'Kailangan ang ID.', 'negation'],
    ['Filipino exception lost', 'Magdala ng ID maliban kung kasapi.', 'Magdala ng ID.', 'exception'],
  ];
  it.each(cases)('%s', (_name, source, output, problem) => {
    expect(compareMeaning(source, output)).toContain(problem);
  });

  it.each([
    ['You shall submit it prior to June 5.', 'You must submit it before June 5.'],
    ['Submit it not later than 5 May 2027.', 'Submit it on or before 5 May 2027.'],
    ['In the event that it rains, call us.', 'If it rains, call us.'],
    ['Kinakailangang magsumite ng ID.', 'Kailangang magpasa ng ID.'],
  ])('accepts the same meaning: %s', (source, output) => {
    expect(compareMeaning(source, output)).toEqual([]);
  });

  it('reads the month May as a date, not a permission', () => {
    expect(compareMeaning('Classes start in May 2027.', 'Classes start in May 2027.')).toEqual([]);
    expect(compareMeaning('Pay by 5 May.', 'Pay by 5 June.')).toContain('number');
  });
});
