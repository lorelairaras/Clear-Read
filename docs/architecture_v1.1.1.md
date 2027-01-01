# Architecture and decisions

Version 1.1.1 | 2027-01-01 | Owner: Lorelai Raras

## In one minute

ClearRead is a website with no server of its own. The files come from GitHub Pages. Everything else happens in the reader's browser: reading files, recognizing text in pictures, choosing simpler words, checking them, and saving.

```mermaid
flowchart LR
  file[File or pasted text] --> check[Check type and size]
  check --> save[(Save the original)]
  save --> read[Read text, or recognize it in pictures]
  read --> version[(Save as text version 1)]
  version --> parts[Split into linked sentences]
  parts --> rules[Fixed wording rules]
  rules --> compare{Same meaning signals?}
  compare -- yes --> simpler[Show simpler sentence]
  compare -- no --> original[Show original sentence]
  parts --> details[Key details and passage search]
```

## Parts

| Folder | Job | May use |
|---|---|---|
| `src/domain` | Sentences, wording, meaning checks, details, search. No browser or screen code | Nothing else |
| `src/import` | Checks and reads files, runs text recognition, controls runs | domain, storage |
| `src/storage` | Saves to IndexedDB, backup and restore | domain types |
| `src/ai` | Optional local model: request, reply shape and checks | domain |
| `src/research` | Test bench and scoring | domain |
| `src/ui` | Screens, settings, languages | All of the above |

## Stack

React 19, TypeScript in strict mode, Vite, IndexedDB through `idb`, PDF.js, Mammoth for Word files, Tesseract for text in pictures, Zod for checking data from outside. Tests use Vitest, Playwright and axe. All are free, with MIT, ISC, BSD, Apache 2.0 or OFL licenses.

## One look for every page

Every page is built from the same parts in `src/ui/components.tsx`, so a change is made once.

| Part | Use it for |
|---|---|
| `Page` | The frame of a page: title, one line about it, and space |
| `Section` | A white card with a heading |
| `Field`, `Check`, `Choice` | Anything a reader fills in or picks |
| `Fold` | Details most readers can skip |
| `Notice`, `Empty` | A message, or a page with nothing in it yet |
| `Dialog`, `Pager` | A window, and moving between parts |

Rules for the look, in `src/styles.css`:

- Each color has one job. Pink is for pressing and for what is chosen. Blue marks ClearRead's own wording. Green means done. Yellow marks what the reader marked.
- What is chosen also has a strong border and a bar below it, so color is never the only sign.
- With the reader's own colors, every color comes from the two they picked. A new color must also be added to that theme, and `colors.test` fails if it is missing.
- Spaces come from six fixed sizes. Buttons are at least 44 by 44 pixels.
- Related controls share one frame, such as the writing box and its buttons.
- `colors.test` and `aaa.spec` fail if a change breaks contrast, button size, line length or the focus outline.

## Data

| Store | Key | Holds |
|---|---|---|
| `documents` | id | Title, type, state, current version, current run |
| `files` | document | The original file, byte for byte |
| `versions` | document + number | The text of every page. Only added, never changed |
| `positions` | document | Where the reader stopped |
| `marks` | id | Bookmarks, highlights and notes, tied to a version and sentence |
| `reports` | id | Problems the reader reported |
| `modelExplanations` | id | Checked output from a local model |
| `runs` | id | Test bench results |

A sentence has an id such as `p2.4`: page 2, fourth piece. It is made from the saved text, so the same version always gives the same ids. Plain wording is worked out when shown and is not stored, so a rule change never leaves old wording behind.

## States of a document

`queued → extracting → (ocr) → ready` or `needs_review`. Any working state can become `failed` or `cancelled`, and both can be tried again.

Each run has its own id and its own browser lock.

- A result is saved only if its run is still the current one. A stopped or replaced run cannot save late.
- The text, state and version number are saved in one transaction.
- If a tab closes during a run, its lock disappears. The next tab to open sees this and marks the run as interrupted.

## Decisions

| # | Decision | Why | Cost |
|---|---|---|---|
| 1 | Everything runs on the device | Documents can be private. No server to pay for, secure or run | No sync between devices |
| 2 | Fixed rules, not a language model, for simpler wording | Same result every time, works offline, every change can be shown. Models are weaker in Filipino [E10, E11] | Fewer sentences change, and long sentences are not split |
| 3 | If a check fails, show the original | A wrong rule is worse than a hard sentence | Some good wording is held back |
| 4 | Links to the source are made by code | Generated citations can be missing or wrong [E18, E19] | None found |
| 5 | Text versions are only added | A correction must never destroy what was read first | More storage |
| 6 | Local model is optional, off, and marked experimental | It has not been tried with a real model | Extra setup |
| 7 | Search shows passages and does not write an answer | It cannot invent an answer | The reader still has to read |
| 8 | Files are stored as bytes | Safari's engine refused file objects in a private window | None found |
| 9 | Hash addresses and relative links | GitHub Pages has no server rules | Addresses contain `#` |

## Standards readiness

| Point | Standard | State |
|---|---|---|
| Separate layers, reasons for decisions written down | ISO/IEC 25010 maintainability | Built in |
| Data kept on the device, least data | ISO/IEC 27001, DPTM, SOC 2 confidentiality | Built in |
| No access log or central deletion record | SOC 2, ISO/IEC 27001 | **Would need rework** if an organization has to prove who opened a document. This design cannot |
| No encryption added to stored documents | ISO/IEC 27001 | **Would need rework** for shared devices. Today it relies on the device's own lock and encryption |
| Change control and named approver | ISO 9001 | **Open:** one person owns, writes and approves |

Confidence: high. This describes code that was read and tested.

## Changelog

| Version | Date | Change |
|---|---|---|
| 1.1.1 | 2027-01-01 | Added the rule for own colors |
| 1.1.0 | 2027-01-01 | Added the shared parts and the rules for the look |
| 1.0.0 | 2027-01-01 | First version |
