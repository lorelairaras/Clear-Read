# Privacy and threat model

Version 1.1.0 | 2027-01-01 | Owner: Lorelai Raras

## What happens to a document

| Question | Answer |
|---|---|
| Where is it stored? | In this browser, on this device |
| Is it uploaded? | No |
| Who can see it? | Anyone who can use this browser profile |
| How long is it kept? | Until you delete it, or browser data is cleared |
| What does deleting remove? | The file, every text version, notes, marks, reading place, reports and model output |
| What stays? | Backups you saved yourself, and test bench runs, which hold no documents |
| Is use tracked? | No. There are no accounts, analytics or cookies |
| What does the website host see? | GitHub sees that a device loaded the site, including its internet address. It does not see documents |

## What the page is allowed to do

The security policy in `index.html` allows connections only to the site itself and to `http://localhost:11434`, the usual address of a local model. A browser test tries to send text to another address and checks that it is blocked.

The policy is set inside the page, because GitHub Pages cannot send custom headers. It therefore cannot stop another site from showing ClearRead in a frame.

## Threats

| # | Threat | Protection | What remains |
|---|---|---|---|
| 1 | A document contains code | Text is shown as text. No HTML from a document is used. Inline scripts are blocked. Tested | Low |
| 2 | A file pretends to be another type | The first bytes are checked, not only the name. Tested | Low |
| 3 | A small file expands to a huge one | Word files are unpacked once and counted, not trusted, before opening. 50 MB limit | A hard PDF or picture can still slow the tab |
| 4 | A bug in a PDF, Word or picture reader | Fixed versions, checked for known problems in every build. PDF and text recognition run in workers | A new, unknown bug |
| 5 | A document tells the model what to do | The model has no tools. Its reply must match a fixed shape, point to real sentences and pass the meaning checks. Otherwise it is not shown | A fluent error can pass |
| 6 | A model in the local list really runs online | Models marked as online are hidden, the reader must choose one, and the list is checked again before each use | A program that hides this. ClearRead cannot see what the model program does with the text |
| 7 | Another program listens on the local model address | Off unless the reader turns it on | It would receive the page the reader sends |
| 8 | Someone else uses the device | Delete everything, and a warning in Help | **High on shared devices.** Stored text is not encrypted by the app |
| 9 | A harmful backup file | Shape, completeness and file check codes are tested first. It can only add. Tested | Low |
| 10 | A changed package or publish step | Lock file, install scripts off, actions fixed to exact commits, publish only after tests | A trusted package that is already harmful |
| 11 | Other sites under the same `github.io` address | None is possible in the app | **Medium.** Pages from the same owner share one browser storage area and could read it. A separate domain would fix this |

Threat 11 matters if the owner publishes other apps under the same address. Every one of them must be trusted.

## Standards readiness

| Area | Standard | State |
|---|---|---|
| Least data, clear notice, deletion | DPTM, SOC 2 privacy, Data Privacy Act of 2012 | Built in |
| Software safety | OWASP ASVS, used as a guide | Partly mapped. No outside test |
| Encryption of stored data | ISO/IEC 27001, SOC 2 | **Would need rework** for use by an organization |
| Access records | ISO/IEC 27001, SOC 2 | **Would need rework.** Not possible without accounts |
| Separate web address | OWASP origin separation | **Recommended** before private documents are used widely |
| Incident contact | ISO/IEC 27001 | A private report channel must be turned on in GitHub |

These are notes on readiness. ClearRead is not certified to any standard.

Confidence: high on where data goes, which was tested. Medium on unknown bugs in file readers.

## Changelog

| Version | Date | Change |
|---|---|---|
| 1.1.0 | 2027-01-01 | Added online models (threat 6) and stronger zip and backup checks, after independent review |
| 1.0.0 | 2027-01-01 | First version |
