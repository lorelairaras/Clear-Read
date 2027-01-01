# Test report

Version 1.2.0 | 2027-01-01 | For `1.0.0-rc.1` | Owner: Lorelai Raras

## Result

The app does what its requirements say in automated tests. **There is no evidence yet that it helps people understand documents.** Nobody has used it in a study.

| Check | Result |
|---|---|
| Unit tests | 633 of 633 pass |
| Browser tests: Chrome, phone size, Firefox, Safari's engine | 90 pass, 1 skipped |
| Type and lint checks | No problems |
| Known problems in packages used by the app | 0 (`npm audit --omit=dev`) |

The skipped test checks the keyboard on a phone size, where it does not apply. The tests at that time also passed on GitHub (Linux) before the site was first published: [run 53043166074](https://github.com/lorelairaras/Clear-Read/actions/runs/53043166074).

The live site was then checked in Chrome. The sample guide, reading a scan, and use without a connection all work, and no request went to another site.

## Simpler wording

The test sets are made up. They hold no real documents. The held-out set was not used to write rules, but it has been scored several times, so it is **no longer fully independent**.

| Held-out set | ClearRead | Original text, unchanged |
|---|---|---|
| Facts kept (dates, amounts, duties) | 218 of 218 | 218 of 218 |
| Items that kept their meaning signals | 48 of 48 | 48 of 48 |
| Sentences made simpler | **11 of 52** | 0 of 52 |
| Key details found | 47 of 50 | 47 of 50 |
| Details added wrongly | 1 of 52 | 1 of 52 |
| Question: right passage first | **9 of 30** | same |
| Question: right passage in the first three | 16 of 30 | same |
| Question with no answer: said so | 9 of 10 | same |

What this means:

- ClearRead changes few sentences. That is a choice, see below.
- Leaving the text unchanged also keeps every fact. The gain has to come from readers finding the text easier, and that is not tested.
- Turning the meaning checks off gives the same scores. On this set the checks show no benefit that can be measured.
- Question search is weak on wording it has not seen.

## Independent reviews

Each review was done by a separate AI reviewer that had not written the code. No person has reviewed it.

| Round | What it found | What was done |
|---|---|---|
| 1 | 3 critical problems. A rule that split sentences could reverse a ban. Email and web addresses were changed | Splitting removed. Addresses locked |
| 2 | 404 sentences tried. Many ordinary words had a second meaning. "Members shall get a copy" became a duty | List cut to words with one meaning, or with a stated safe place |
| 3 | 377 sentences tried. Nine more kinds of meaning change. **PDF columns were mixed together**, and typed form entries were lost | Fixed, and tested with real PDF files |
| 4 | 102 real PDF files and 262 sentences. Fees could appear under the wrong heading, and footnote numbers joined amounts ("PHP 5001") | Page layout rewritten to use positions on the page |
| 5 | 98 layout and number cases. Rare table shapes still lost a column. Wrong number words passed the translation check | Fixed. Pages with tables now ask the reader to compare with the page picture |
| 6 | 58 cases on the last change only. The fix from round 5 could merge the rows of a short bill. Two number checks were still too loose | Fixed. The reviewer's own cases were run again and now come out right. No new review was done after this |
| 7 | 216 sentences on the new short meanings. Some misled, such as "not charged" where a reader gives up a right | Fixed. All 216 sentences were run again and every hint was read. No new review was done after this |

While fixing round 5, a test also showed that saving in another tab could stop a model request. That is fixed and has its own test.

**The test sets scored full marks while the reviews were still finding real errors.** So a perfect score here does not prove the wording is safe. Every sentence found by a review is now a permanent test. More errors may exist.

## Checking your own writing

This page uses fixed rules and no AI. A wrong correction teaches a wrong rule, so each check covers only listed words and places.

| Check | Result |
|---|---|
| Correct lines left alone | 259 of 259 |
| A text of 50,000 characters | Under 1 second on the development computer |

- The first version wrongly flagged 101 of 260 correct lines. An independent reviewer wrote those lines to sit on its weak spots, so this is not an everyday rate. It could also lose later typing when a change was undone. Both are fixed.
- The correct lines are now permanent tests. The checks were changed until those lines passed, so that set no longer measures anything new.
- Known limit: a sentence about a foreign word that looks like an English misspelling, such as the Swedish "adress", is still flagged.
- It misses many mistakes. How many it finds in real writing was not measured.

A second reviewer, who had not seen the first review, tried new lines after those fixes:

| New lines | Wrongly flagged at the review | After the fixes |
|---|---|---|
| Ordinary correct writing (104) | 0 | 0 |
| Correct lines made to trip the checks (121) | 60 | 19 |

The 19 left are mostly writing about spelling or computer code, such as "Do not spell it as seperate". Nothing changes unless the writer chooses it. No new review was done after these last fixes.

## Accessibility

Automated checks (axe, WCAG 2.2 A and AA) pass on every screen in light, dark and high contrast colors, on desktop and phone sizes. Also tested: 320 pixels wide with the largest text, keyboard only, focus after closing a window, and language marking.

Automated checks find only part of all problems. **Not done:** screen readers, voice control, real phones, and tests by people with disabilities.

## Speed

Chrome on the development computer, PDF with 200 pages and 7,200 sentences:

| Step | Time |
|---|---|
| Add and read the PDF | about 2.0 seconds |
| Open it | about 0.1 second |
| Next page | about 0.1 second |
| Show key details | about 0.2 second |
| Read the text in one scanned page | about 1.9 seconds |

A low-cost phone will be slower. It was not measured.

## Not tested

- A real local model. Only a stand-in was used. The number check can still miss some written numbers, such as "one hundred one"
- A review of the Filipino wording by a native speaker
- Real voices for listening
- A device with full storage
- Updating from one published version to the next
- Real documents from offices and agencies. The PDF files in the tests were made for testing
- PDF files made to attack the reader

## Standards readiness

The report follows the ideas of ISO/IEC/IEEE 29119 and ISO/IEC 25010. For ISO 9001 and SOC 2, results must also be kept with each release. The workflow does this for failures only, for 7 days. **Open:** keep reports of passed runs too if an audit is planned.

Confidence: high on the counts, which come from test output. Low on how well the wording works on real documents.

## Changelog

| Version | Date | Change |
|---|---|---|
| 1.2.0 | 2027-01-01 | Added the writing page and its reviews |
| 1.1.0 | 2027-01-01 | Added changed-word marks, short meanings and their review |
| 1.0.2 | 2027-01-01 | New tests for the license page, and for pages that load later without a connection. That second test found a fault, now fixed |
| 1.0.1 | 2027-01-01 | Added the GitHub run and the check of the live site |
| 1.0.0 | 2027-01-01 | First version |
