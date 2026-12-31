/**
 * Plain-wording rules. Each one swaps a formal phrase for an everyday phrase with the same meaning.
 * Rules never remove a condition. meaning.ts checks each result, and a sentence that fails keeps its
 * original wording.
 *
 * Filipino rules have not been reviewed by a native-speaker reviewer. That is recorded as an open
 * gate in the project status.
 */
export type WordingRule = readonly [from: string, to: string];

const EN = `
shall take effect on|starts on
shall take effect|starts
shall be effective on|starts on
shall commence on|starts on
shall mean|means
shall refer to|means
shall not be permitted to|must not
shall not be allowed to|must not
are not permitted to|must not
is not permitted to|must not
shall be required to|must
are required to|must
is required to|must
are obligated to|must
is obligated to|must
are obliged to|must
is obliged to|must
shall|must
not later than|on or before
no later than|on or before
no fewer than|at least
not less than|at least
no less than|at least
not more than|at most
no more than|at most
in the event that|if
on condition that|if
provided that|if
prior to|before
subsequent to|after
with the exception of|except
irrespective of|regardless of
notwithstanding|despite
in accordance with|following
in compliance with|following
in conformity with|following
pursuant to|under
in lieu of|instead of
in respect of|about
with respect to|about
with regard to|about
in relation to|about
pertaining to|about
for the purpose of|for
for the duration of|during
in order to|to
in addition to|besides
in excess of|more than
by means of|by
by virtue of|because of
due to the fact that|because
on account of|because of
at this point in time|now
a majority of|most
a number of|several
adjacent to|next to
in close proximity to|near
in possession of|having
free of charge|free
proof of residence|proof of address
place of residence|home address
date of birth|birth date
commences|starts
commenced|started
commencing|starting
commence|start
commencement|start
terminates|ends
terminated|ended
terminating|ending
terminate|end
termination|ending
utilizes|uses
utilized|used
utilizing|using
utilize|use
utilization|use
obtains|gets
obtained|received
obtaining|getting
obtain|get
purchases|buys
purchased|bought
purchasing|buying
purchase|buy
residing|living
resides|lives
reside|live
residents of|people who live in
notifies|tells
notified|told
notifying|telling
notify|tell
assists|helps
assisted|helped
assisting|helping
assist|help
assistance|help
accompanied by|together with
additional|extra
sufficient|enough
numerous|many
subsequent|later
endeavor to|try to
endeavour to|try to
ascertain|find out
demonstrate|show
demonstrates|shows
retain|keep
retains|keeps
retained|kept
retaining|keeping
forfeited|lost
forfeits|loses
forfeit|lose
expedite|speed up
facilitate|help with
deemed|considered
initiates|starts
initiated|started
initiate|start
modifies|changes
modified|changed
modify|change
modification|change
modifications|changes
remuneration|pay
regarding|about
concerning|about
thereafter|after that
therein|in it
thereof|of it
herein|in this document
hereby|now
forthwith|right away
immediately|right away
promptly|quickly
per annum|per year
approximately|about
personnel|staff
premises|property
erroneous|wrong
inform|tell
informs|tells
informed|told
permits|allows
exhibits|shows
exhibit|show
beverages|drinks
beverage|drink
conveyance|transport
attire|clothing
inclement weather|bad weather
complimentary|free
nullified|cancelled
rescind|cancel
rescinded|cancelled
remit|send
remitted|sent
remitting|sending
disburse|pay out
disbursed|paid out
expend|spend
expended|spent
inquire|ask
inquiries|questions
inquiry|question
enquiries|questions
encounter|have
encounters|has
submission of|sending in
aforementioned|mentioned
whilst|while
upon request|when asked
upon receipt of|after receiving
upon completion of|after finishing
upon arrival|when you arrive
upon|on
`;

const FIL = `
alinsunod sa|ayon sa
naaayon sa|ayon sa
batay sa|ayon sa
hinggil sa|tungkol sa
ukol sa|tungkol sa
kaugnay ng|tungkol sa
sa pamamagitan ng|gamit ang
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
nang sa gayon ay|para
gayundin|pati na rin
gayunpaman|pero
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
kasalukuyang|ngayong
paunang bayad|unang bayad
kaagad|agad
`;

const parse = (list: string): WordingRule[] =>
  list
    .trim()
    .split('\n')
    .map((line) => line.split('|') as [string, string])
    .filter(([from, to]) => from !== to)
    .sort((a, b) => b[0].length - a[0].length);

export const ENGLISH_RULES = parse(EN);
export const FILIPINO_RULES = parse(FIL);

/** Raised whenever a rule changes, so test results say which rules made them. */
export const WORDING_VERSION = '1.0.0';
