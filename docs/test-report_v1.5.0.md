# Test report

Version 1.5.0 | 2027-01-01 | For `1.0.0-rc.1` | Owner: Lorelai Raras

## Result

The app does what its requirements say in automated tests. **There is no evidence yet that it helps people understand documents.** Nobody has used it in a study.

| Check | Result |
|---|---|
| Unit tests | 1,605 of 1,605 pass |
| Browser tests: Chrome, phone size, Firefox, Safari's engine | 136 pass, 5 skipped |
| Type and lint checks | No problems |
| Known problems in packages used by the app | 0 (`npm audit --omit=dev`) |

The skipped tests check things that do not apply at that screen size, such as the keyboard on a phone. The tests at that time also passed on GitHub (Linux) before the site was first published: [run 53043166074](https://github.com/lorelairaras/Clear-Read/actions/runs/53043166074).

The live site was then checked in Chrome. The sample guide, reading a scan, and use without a connection all work, and no request went to another site.

## Simpler wording and questions

The test sets are made up. They hold no real documents. For this version, a separate AI agent wrote a new held-out set (3.0.0). The developer did not open it before the first score, and scored the old and the new version on it at the same time.

| Held-out set 3.0.0, first score | Before | This version | Original text, unchanged |
|---|---|---|---|
| Sentences changed to simpler wording | 22 of 120 | **57 of 120** | 0 of 120 |
| Facts kept (dates, amounts, duties) | 570 of 570 | 569 of 570 | 570 of 570 |
| Question: right passage first | 33 of 80 | **44 of 80** | same |
| Question: right passage in the first three | 47 of 80 | **61 of 80** | same |
| Question with no answer: did not claim one | 18 of 20 | **20 of 20** | same |

- **The one missed fact is a scoring error.** The text says "pinirmahan" (signed). The list accepted only "pirma" and "lagda". The score was left as it came out.
- An independent AI reviewer read all 57 changed sentences and found none wrong.
- After that review, some wording rules were made stricter and one search phrase ("rent out" means sublet) was added. Scoring again gave the same numbers. The set has now been scored more than once, so it is slightly less independent.
- About half of the sentences stay as written. That is a choice: a hard sentence is better than a wrong one.
- "Changed" does not mean "easy". Some changes are small, such as "shall" to "must". Whether readers find the text easier is not tested.
- Turning the meaning checks off gives the same scores. The limits inside each rule do the work, not the checks.
- Key details were not changed in this version: 47 of 50 found, and 1 of 52 added wrongly, on the older set.

The older held-out sentences and questions had been scored several times. They are now part of the development set, which was used to write the rules. Scores on that set are higher and say little about new documents.

### Questions on whole documents

A reviewer wrote six documents and 60 questions. In the app, a question is matched with single sentences, which is harder than with passages.

| | At the review | After the fixes |
|---|---|---|
| Right sentence first | 27 of 48 | 29 of 48 |
| Right sentence in the first three | 36 of 48 | 37 of 48 |
| Shown as a match, but the first sentence was wrong | 10 | 8 |
| No answer exists, but shown as a match | 0 of 12 | 0 of 12 |
| Harder questions with no answer, shown as a match | 12 of 25 | 8 of 25 |

**A passage shown as a match can still be the wrong one.** The fixes were made with these questions in view, so the last column is not independent. A question took 0.2 to 0.5 seconds in a text of 7,000 sentences on the development computer.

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
| 8 | 521 sentences on the longer word list. Ordinary sentences came out right. In sentences made to trip the rules, many were wrong: "solely responsible" became "only responsible", and "two (2) 500 mg" became "2 500 mg" | Fixed. Rules that could not be made safe were removed |
| 9 | The question search. One shared word was enough to claim an answer, and some Filipino words were mixed up | Fixed where the cause was general. See the table above |
| 10 | 231 new sentences on the corrected rules, and the 57 held-out changes. 1 of 54 changed ordinary sentences was wrong, and it was a grammar fault. Sentences made to trip the rules still found about 50 more faults | Fixed. All sentences were run again and the changed ones were read. No new review was done after this |
| 11 | The new look. Focus outlines were cut off, Filipino labels overlapped on small phones, and "selected" was shown almost only by color | Fixed, and each now has a permanent test |
| 12 | The look again, by another reviewer. Printing with a tool open covered the document, and the writing box was too wide on some screens. Four smaller faults | Fixed. No new review was done after this |
| 13 | Own colors. No way to unreadable text was found. But the marked word in a writing suggestion lost its mark, empty boxes were faint on some backgrounds, and a bright page flashed while loading. Three smaller faults | Fixed, and the main ones have tests. No new review was done after this |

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

### Visual rules at Level AAA

The app aims for these visual rules of WCAG 2.2 at Level AAA. It does **not** claim Level AAA as a whole.

| Rule | State | How it was checked |
|---|---|---|
| 1.4.6 Text contrast of at least 7 to 1 | Met | Measured on every screen, in three color sets, on phone and desktop sizes |
| 1.4.8 Lines of 80 characters or less, open spacing, not justified, and colors the reader can pick | Met | Measured on every screen. Own colors are tested in Chrome, Firefox and Safari's engine |
| 2.4.12 and 2.4.13 Focus is never covered and is easy to see | Met | Tested with the Tab key on the main screens |
| 2.5.5 Buttons of at least 44 by 44 pixels | Met | Measured on every screen |

At desktop size, in three color sets together, the same checks found 1,506 faults before the redesign: 1,017 small buttons, 231 weak contrasts, 186 long lines and 72 tight spacings. They now find none.

With own colors, every screen is drawn from the two picked colors. If they are closer than 4.5 to 1, the app shows black or white text instead. This was tested with 15,625 pairs, and none ended up unreadable.

Level AAA sets a minimum of 7 to 1 and no upper limit. Pure black on white is 21 to 1, which some readers find harsh. So own colors start with a softer pair of about 10 to 1, and the app points to the soft pairs above 15 to 1.

A reader may choose colors between 4.5 and 7 to 1. That is allowed, because some people read better with softer contrast. The app says so and offers stronger text.

While testing, one new style rule was found to freeze typing for 5 to 15 seconds in Safari's engine. It was removed before release.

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
| 1.5.0 | 2027-01-01 | Own colors, so rule 1.4.8 is now met, with their tests and review |
| 1.4.0 | 2027-01-01 | Added the visual rules at Level AAA, two reviews of the new look, and new counts |
| 1.3.0 | 2027-01-01 | More simpler wording, a better question search, a new held-out set and three reviews |
| 1.2.0 | 2027-01-01 | Added the writing page and its reviews |
| 1.1.0 | 2027-01-01 | Added changed-word marks, short meanings and their review |
| 1.0.2 | 2027-01-01 | New tests for the license page, and for pages that load later without a connection. That second test found a fault, now fixed |
| 1.0.1 | 2027-01-01 | Added the GitHub run and the check of the live site |
| 1.0.0 | 2027-01-01 | First version |
