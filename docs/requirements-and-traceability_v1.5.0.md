# Requirements and where they are proven

Version 1.5.0 | 2027-01-01 | Owner: Lorelai Raras

"Tested" means an automated test checks it. "Seen" means it was looked at in a browser. "Open" means it needs a person or has not been done.

## For readers

| ID | Requirement | Proof |
|---|---|---|
| R1 | Add PDF, Word, text, Markdown and picture files, or paste text | Tested: `files.spec`, `reading.spec` |
| R2 | Refuse wrong, broken, locked or unsafe files, and say why | Tested: `files.spec`, `zip.test` |
| R3 | Read text in scans and mark unsure words | Tested: `files.spec`, `ocr.test` |
| R3b | Keep table cells, columns, form entries and footnote numbers apart, and tell the reader to check tables | Tested: `pdf.test`, `files.spec`. **Open:** real documents |
| R4 | Correct the text without losing the older text | Tested: `recovery.spec`, `storage.test` |
| R5 | Show original and simpler wording side by side, or one at a time | Tested: `reading.spec` |
| R6 | Every simpler sentence shows its exact source and each changed word | Tested: `reading.spec` |
| R6b | Mark each changed word without relying on color, and let the reader turn it off | Tested: `hints.test`, `reading.spec` |
| R6c | Add a short meaning after a hard word only where its meaning is certain, never in the original, a quote, a title or a word the document defines | Tested on listed sentences: `hints.test`. **Open:** review by people, and by a native Filipino speaker |
| R7 | Simpler wording never changes the meaning | Tested on listed sentences: `wording.test`, including every sentence from the reviews. **Open:** review by people, and by a native Filipino speaker |
| R7b | A number written twice, such as "thirty (30)", is shown once only when both are equal | Tested: `wording.test` |
| R8 | List requirements, limits, exceptions, dates, amounts and contacts | Tested: `domain.test`, `reading.spec` |
| R9 | Find passages for a question asked in everyday words, and say when none match or when it is not sure | Tested: `domain.test`, `reading.spec`. Right passage first for 44 of 80 unseen questions, see the test report |
| R10 | Bookmark, highlight, note, report a problem | Tested: `reading.spec` |
| R11 | Come back to where reading stopped | Tested: `reading.spec` |
| R12 | Change text size, spacing, line length, letters and colors | Tested: `reading.spec` |
| R13 | Read aloud with a voice stored on the device | **Open:** not tested with real voices |
| R14 | Work without a connection after the first visit | Tested in Chrome: `recovery.spec` |
| R15 | Menus in English and Filipino | Tested for language marking. **Open:** Filipino review |
| R16 | Delete one document or everything, and mean it | Tested: `reading.spec`, `recovery.spec` |
| R18 | Open a new document at once, start from ready-made questions, see how far along you are, and know what to do at the end | Tested: `flow.spec`. **Open:** use by people |
| R19 | On a phone, show the most used tools and keep the rest one press away | Tested: `flow.spec` |
| R20 | Pick any text and background color, and never end up with text that cannot be read | Tested: `own-colors.spec`, `colors.test`. **Open:** use by people with low vision |
| R17 | Point at common slips and hard wording in a person's own text, say why, and change only what the person chooses | Tested on listed sentences: `writing.test`, `writing.spec`. **Open:** review by people, and by a native Filipino speaker |

## Safety and privacy

| ID | Requirement | Proof |
|---|---|---|
| S1 | Documents never leave the device by themselves | Tested: `privacy.spec` |
| S1b | Text typed on the writing page is not stored and not sent | Tested: `writing.spec` |
| S2 | Code inside a document never runs | Tested: `files.spec` |
| S3 | A stopped, replaced or deleted run cannot save | Tested: `storage.test`, `recovery.spec` |
| S4 | Two tabs cannot overwrite each other | Tested: `recovery.spec` |
| S5 | Restoring a backup never replaces existing work | Tested: `storage.test` |
| S6 | Model wording is checked before it is shown | Tested with a stand-in: `privacy.spec`. **Open:** real model |
| S7 | Models that run online are hidden | Tested with a stand-in. **Open:** real Ollama |

## Quality

| ID | Requirement | Proof |
|---|---|---|
| Q1 | WCAG 2.2 Level AA | Automated checks pass in three color sets, on desktop and phone sizes. **Open:** checks by people |
| Q1b | Visual rules 1.4.6, 1.4.8, 2.4.12, 2.4.13 and 2.5.5 at Level AAA | Tested: `aaa.spec`, `colors.test`. Also `own-colors.spec` for 1.4.8 |
| Q1c | Every page uses the same layout and the same parts | Seen. The shared parts are in `src/ui/components.tsx` |
| Q2 | Usable at 320 pixels wide with the largest text | Tested: `access.spec` |
| Q3 | Usable with the keyboard only | Tested: `access.spec` |
| Q4 | Chrome, Firefox and Safari's engine | Tested: reading and file tests in all three |
| Q5 | Test bench compares only comparable runs | Tested: `research.spec` |

## Left out on purpose

Scores for writing, guesses about whether AI wrote a text, and rewriting made to avoid such guesses. Accounts, sync, sharing, ads, usage tracking, scores for readers, translation without a local model, and writing answers to questions.

## Standards readiness

Requirement IDs and links to proof support ISO 9001 (documented information) and SOC 2 (change control). **Open:** ISO 9001 needs a named approver other than the author, or a written reason why there is only one.

Confidence: high for "Tested" rows. Rows marked Open are not claims.

## Changelog

| Version | Date | Change |
|---|---|---|
| 1.5.0 | 2027-01-01 | Added R20. Rule 1.4.8 is now met |
| 1.4.0 | 2027-01-01 | Added Q1b, Q1c, R18 and R19 |
| 1.3.0 | 2027-01-01 | Added R7b. Updated R7 and R9 |
| 1.2.0 | 2027-01-01 | Added R17 and S1b |
| 1.1.0 | 2027-01-01 | Added R6b and R6c |
| 1.0.0 | 2027-01-01 | First version |
