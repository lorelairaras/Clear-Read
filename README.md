# ClearRead

Read complicated documents in simpler words, beside the original.

ClearRead opens notices, forms, guides and scans, and shows each sentence next to simpler wording. You can always see the exact source and which words were changed. It runs in the browser. **Your documents are not uploaded.**

**Open it: <https://lorelairaras.github.io/Clear-Read/>**

Status: `1.0.0-rc.1`, a release candidate. It is a reading aid. It does not give legal, medical or financial advice.

## What it does

- Opens PDF, Word, text, Markdown, and photos or scans of a page
- Shows the original and simpler wording side by side, or one at a time
- Underlines the words it changed, and adds short meanings after some hard words
- Lists requirements, limits, exceptions, dates, amounts and contacts, each linked to its place
- Finds passages that match a question, and says so when it finds nothing. Ready-made questions help you start
- Checks your own writing for common slips and hard wording, with fixed rules and no AI
- Explains hard words, keeps notes, bookmarks and highlights, and shows how far along you are
- Lets you correct text that was read wrongly from a scan, and keeps the older text
- Works without a connection after the first visit
- Has menus in English and Filipino, large text, high contrast, your own text and background colors, listening and a focus mode
- Is tested against key visual rules of WCAG 2.2 Level AAA, such as contrast of at least 7 to 1. No outside expert has audited it

## What to know before you rely on it

- Simpler wording comes from fixed rules, not from an AI model. About half of formal sentences stay as written, because a wrong change is worse than a hard sentence.
- Software checks the result. No person has. Check the original before you act.
- Tables in PDFs and scans can be read wrongly. Compare amounts with the page picture.
- No native Filipino speaker has reviewed the Filipino wording yet.
- Question search matches words and common synonyms. In testing it put the right passage first for 44 of 80 new questions, and in the first three for 61 of 80.
- No study with readers has been done, so there is no proof yet that it improves understanding.

Full results: [test report](docs/test-report_v1.5.0.md).

## Built with

| Part | Tools |
|---|---|
| App | React 19, TypeScript, Vite |
| Reading files | PDF.js for PDF, Mammoth for Word, Tesseract for text in pictures |
| Saving | IndexedDB, in your own browser |
| Checking data | Zod |
| Tests | Vitest, Playwright and axe, in Chrome, Firefox and Safari's engine |
| Hosting | GitHub Pages, published by GitHub Actions |

ClearRead has no server of its own and needs no account. How the parts fit together: [architecture](docs/architecture_v1.1.1.md).

## Run it

Needs Node 22 or newer.

```bash
npm ci --ignore-scripts
npm run dev
```

| Command | What it does |
|---|---|
| `npm run check` | Lint, types and unit tests |
| `npm run bench` | Runs the test sets and prints scores |
| `npm run build` | Builds the site into `dist` |
| `npm run e2e` | Browser tests. Run `npx playwright install` once first |

Every push to `main` runs all checks. If they pass, the site is published to GitHub Pages.

## Documents

[User guide](docs/user-guide_v1.5.0.md) · [Architecture](docs/architecture_v1.1.1.md) · [Privacy and threats](docs/privacy-and-threat-model_v1.1.0.md) · [Requirements](docs/requirements-and-traceability_v1.5.0.md) · [Test report](docs/test-report_v1.5.0.md) · [Status and handover](docs/status-and-handover_v1.0.4.md) · [Document register](docs/document-register_v1.0.2.md) · [Research](research/) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

## License

Copyright 2027 Lorelai Raras. Licensed under the [Apache License 2.0](LICENSE).

The `research/` folder (thesis drafts and study forms) is not covered by it. All rights to that folder are reserved by the author. Packages used here keep their own licenses. Their texts are in the app: [Software licenses](https://lorelairaras.github.io/Clear-Read/#/licenses).
