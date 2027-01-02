# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions: [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- The README lists the newer reading features and the tools the app is built with.
- A new look with lotus colors. Every page uses the same layout and the same parts.
- Visual rules now aim for WCAG 2.2 Level AAA: stronger contrast, bigger buttons, shorter lines and a clear focus outline.
- Softer standard text colors. They still pass 7 to 1, with less glare.
- A roomier writing page, with suggestions beside the text on wide screens.
- On a phone, the most used reading tools stay in view and the rest are under More.

### Added

- Your own text and background colors, with soft and pure black and white pairs, and a check that keeps the text readable.
- Read now, for a document you just added. A bar that shows how far along you are. A card at the end with what to do next.
- Ready-made questions in Ask, and an example on the writing page.
- Apache License 2.0 for everything except the `research/` folder.
- Changed words are underlined in the simpler wording.
- Short meanings in [brackets] after some hard words. Both can be turned off in Reading settings.
- A page that checks your own writing with fixed rules and no AI. Nothing changes unless you choose it.
- Many more formal phrases get simpler wording. In testing, 57 of 120 new sentences changed, up from 22.
- Numbers written twice, such as "thirty (30) days", are shown once when both are equal.
- Questions can use everyday words, in English and Filipino. The right passage came first for 44 of 80 new questions, up from 33.
- A page with the license of every package the app uses, made at each build.

### Fixed

- A damaged or odd document with a very long row of spaces, dots or letters no longer freezes the page.
- Printing with a tool open could cover the document.
- Labels could overlap or break inside a word on small phones.
- "Shall" is now shown as "will" where nobody has to act, and stays a duty where somebody does.
- Question search claimed an answer for some questions the document does not answer.
- On some servers, saved fonts and pages that load later did not open without a connection.
- Pages printed from the dark or high contrast theme could come out pale.

## [1.0.0-rc.1] - 2027-01-01

First version. The repository was empty before this, so nothing is upgraded or replaced.

### Added

- Adding PDF, Word, text, Markdown and picture files, or pasted text. Everything is read on the device.
- Text recognition for scans in English and Filipino, with a screen to check and correct the text.
- Reading in three views: original, side by side, and simplified. Every sentence links to its source.
- Key details, passage search, word meanings, notes, bookmarks, highlights and practice questions.
- Reading settings, listening, focus mode, printing, and menus in English and Filipino.
- Use without a connection after the first visit. Backup, restore and complete deletion.
- An optional, experimental link to a model on the same computer, with checks on every reply.
- A test bench with made-up test sets, and tests in Chrome, Firefox and Safari's engine.

### Fixed before release, after independent review

- Simpler wording could change the meaning of some sentences. The rules were rewritten and many were removed.
- Email and web addresses could be changed.
- A model that runs online could be picked from the local list.
- Scanned pages with a little real text were not read, and nothing said so.
- Documents could not be added in private windows in Safari's engine.
- A stopped run could hold up the next one.
- Amounts in PDF tables could appear under the wrong heading, columns could be mixed, and footnote numbers could join an amount.
- What someone typed in a PDF form was lost. Passwords in forms are never kept.
- Saving in another tab could stop a request to the local model.
