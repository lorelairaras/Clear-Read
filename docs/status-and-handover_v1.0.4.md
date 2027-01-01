# Status and handover

Version 1.0.4 | 2027-01-01 | Owner: Lorelai Raras

## Where it stands

`1.0.0-rc.1` is live at <https://lorelairaras.github.io/Clear-Read/>. The owner approved publishing on 2027-01-01. The repository on GitHub was empty before this work, so there was nothing to compare with or move over.

## Gates

| Gate | State | Who can close it |
|---|---|---|
| App works in tests | **Passed** | - |
| Independent review by AI reviewers | **Done, findings fixed** | - |
| Published on GitHub Pages | **Done** on 2027-01-01, commit `60fde63` | - |
| New look and easier steps | **Done**. The owner approved publishing it on 2027-01-01 | - |
| Filipino wording checked | **Open** | A native speaker |
| Used with a screen reader | **Open** | A person who uses one |
| Real local model tried | **Open** | Owner, or later work |
| Study with readers | **Blocked** until an ethics body approves | School and adviser |
| Thesis Chapters 4 and 5 | **Blocked** until there are results | Researcher |

## Decisions for the owner

| # | Decision | Suggestion |
|---|---|---|
| 1 | When to call it 1.0.0 | After the Filipino review and a test with real documents |
| 2 | License for the `research/` folder | The code is under Apache 2.0, chosen by the owner on 2027-01-01. Decide on the thesis files after checking the school's rules |
| 3 | Thesis title says "AI-Assisted" | Change it. The simpler wording uses fixed rules and no trained model |
| 4 | Web address | Use a separate domain before people add private documents. Sites under one `github.io` address share storage |
| 5 | Private security reports | Turn on in GitHub: Settings, Security |

## Risks

| Risk | Likely? | Harm | What helps |
|---|---|---|---|
| A rule still changes a meaning | Possible | High | Original is always one press away. A notice tells readers to check. Report button |
| A reader trusts it for a legal decision | Possible | High | Notice on each page. Help says it is not advice |
| An amount in a PDF table is shown in the wrong place | Possible | High | Notice on each page with a table. The page picture can be opened |
| Someone else on a shared device reads documents | Possible | High | Delete everything. Not encrypted |
| Browser clears stored documents | Possible | Medium | Backup |

## Known limits

- About half of formal sentences stay as written. Long sentences are not split.
- Question search matches words and listed synonyms, not ideas. A passage shown as a match can still be the wrong one.
- Word files: pictures inside are not read, and a notice says so.
- Tables in PDFs and scans are worked out from positions. A PDF does not say what its tables are, so this can be wrong. Each page with a table says so and offers the page picture.
- Two columns saved row by row in a PDF are shown as a table, so a sentence can be cut across rows.
- In very narrow tables, amounts in one row can end up in the same cell.
- If a file was added again before a backup is restored, notes for it in the backup are not added. The app says so.

## Release checklist

1. `npm ci --ignore-scripts`
2. `npm run check`, `npm run bench`, `npm run build`, `npm run e2e`
3. Update the version in `package.json` and `CHANGELOG.md`
4. Push to `main`. The workflow tests again and publishes only if everything passes
5. Open the site, add a sample, turn off the connection, and reload

**To undo a release:** revert the commit and push. Documents stay in readers' browsers and are not touched.

## Next, in order

1. Filipino review by a native speaker
2. Test with a screen reader and a low-cost phone
3. Try real public documents, above all fee tables, and fix what goes wrong
4. Build a new held-out set from real public documents, with permission, and score it once
5. Better search for questions
6. Ethics approval, then the study in the thesis plan

## Standards readiness

| Point | Standard | State |
|---|---|---|
| Risks, decisions and releases written down | ISO 9001, ISO 31000 | Built in |
| Second person approves a release | ISO 9001, SOC 2 | **Would need rework.** There is one owner |
| Plan for security incidents | ISO/IEC 27001 | **Open.** Only a contact route exists |
| Data protection contact | DPTM, Data Privacy Act of 2012 | **Open** before any study with people |

Confidence: high on the state of the software, medium on how likely each risk is.

## Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.4 | 2027-01-01 | Added the new look |
| 1.0.3 | 2027-01-01 | Updated the limits of simpler wording and question search |
| 1.0.2 | 2027-01-01 | The owner chose Apache 2.0 |
| 1.0.1 | 2027-01-01 | The site is published |
| 1.0.0 | 2027-01-01 | First version |
