# Related systems

Version 1.0.0 | 2027-01-01 | Lorelai Labs

## How to read this

- A cell is filled only if the maker's own page said so on 2027-01-01. The link is given.
- **"Not confirmed" does not mean the feature is missing.** It means that the pages opened did not settle it.
- No product was installed or tested. These are the makers' own claims.
- Google's help pages now call NotebookLM "Gemini Notebook". Both names are used here.
- "Browser reading mode" means Chrome reading mode. The Firefox page did not load, and Safari was not checked.

## Matrix

### Reading and understanding

| Feature | Microsoft Immersive Reader | Adobe Acrobat AI Assistant | Google NotebookLM (Gemini Notebook) | Rewordify | Goblin Tools (Formalizer) | NaturalReader | Browser reading mode (Chrome) |
|---|---|---|---|---|---|---|---|
| Rewrites text in easier words | Not confirmed | Not confirmed | Not confirmed | Not confirmed | Yes. "Easier to read" and "more accessible" are options ([page][gf]) | Not confirmed. It explains key terms in chat ([page][nr]) | Not confirmed |
| Summary of a document | Not confirmed | Yes ([page][ad]) | Yes. Turns sources into briefings and study guides ([page][g1]) | Not confirmed | Not confirmed | Yes, called AI Recap ([page][nr]) | Not confirmed |
| Links back to the source | Not confirmed | Yes. Points to pages and links to the source ([page][ad]) | Yes. A citation opens the quoted text in place ([page][g2]) | Not confirmed | Not confirmed | Not confirmed | Not confirmed |
| Ask questions about a document | Not confirmed | Yes ([page][ad]) | Yes ([page][g2]) | Not confirmed | Not confirmed | Yes ([page][nr]) | Not confirmed |
| Fixed list of requirements, exceptions, deadlines and fees | Not confirmed | Not confirmed. The summary includes action items ([page][ad]) | Not confirmed | Not confirmed | Not confirmed | Not confirmed | Not confirmed |

### Display and sound

| Feature | Microsoft Immersive Reader | Adobe Acrobat AI Assistant | Google NotebookLM (Gemini Notebook) | Rewordify | Goblin Tools (Formalizer) | NaturalReader | Browser reading mode (Chrome) |
|---|---|---|---|---|---|---|---|
| Reads aloud | Yes ([page][mw]) | Not confirmed. Offers audio overviews ([page][ad]) | Not confirmed. Offers audio overviews ([page][g1]) | Not confirmed | Not confirmed | Yes ([page][nr]) | Yes, on desktop ([page][ch]) |
| Text spacing control | Yes ([page][mw]) | Not confirmed | Not confirmed | Not confirmed | Not confirmed | Not confirmed | Yes. Line height and letter spacing ([page][ch]) |
| Line focus | Yes. One, three or five lines ([page][me]) | Not confirmed | Not confirmed | Not confirmed | Not confirmed | Not confirmed | Yes ([page][ch]) |

### Language, privacy and access

| Feature | Microsoft Immersive Reader | Adobe Acrobat AI Assistant | Google NotebookLM (Gemini Notebook) | Rewordify | Goblin Tools (Formalizer) | NaturalReader | Browser reading mode (Chrome) |
|---|---|---|---|---|---|---|---|
| Filipino | Partly, and it depends on the product. In Edge, translation and line focus are listed, but read aloud, syllables and picture dictionary are not ([page][ml]) | Filipino is not on the list of supported languages. Adobe advises against relying on other languages ([page][ad]) | Yes, as an output language in the browser. Support may vary by feature ([page][g3]) | Not confirmed | Not confirmed | Not confirmed. Claims voices in over 90 languages ([page][nr]) | Not confirmed |
| Where text is processed | Not confirmed | On Adobe's systems. Adobe says it does not train its models on it ([page][ad]) | Not confirmed. Files are uploaded as sources ([page][g4]) | Not confirmed | Text for some tools is sent to OpenAI ([page][gp]) | Not confirmed | Not confirmed |
| Account needed | Not confirmed | Not confirmed | Yes, a Google Account ([page][g1]) | Not confirmed | Not confirmed. An account exists for Pro ([page][gp]) | Not confirmed | Not confirmed |
| Cost | Not confirmed | Paid plans, with a free trial ([page][ad]) | Not confirmed | Not confirmed | Free website, with a paid Pro level ([page][ga]) | Free plan and paid plans ([page][nr]). Reading scans needs a subscription ([page][nh]) | Not confirmed |
| Maker's own warning on accuracy | Not confirmed | Yes. Advises checking summaries against the source ([page][ad]) | Not confirmed | Not confirmed | Yes. Results are to be treated as guesses, not truth ([page][ga]) | Not confirmed | Not applicable to layout changes |

## What this shows

1. **Links to the source are not new.** Adobe and Google both confirm them. ClearRead should not claim to be the first.
2. **Reading comfort tools are common.** Spacing, line focus and read aloud are already offered by Microsoft and Google.
3. **Filipino support is uneven.** One product lists it, one leaves it off its list, and one supports it only for some features.
4. **Several AI tools send text to a company's systems.** Adobe and Goblin Tools say so for the cases above.
5. **The mix may be useful.** No page opened confirmed all of these together: a plain version matched sentence by sentence to the original, a fixed list of key details, Filipino, and processing only on the device. This is a statement about the pages opened. It is not proof that no such product exists.

## Leads not used

- **Rewordify:** Its website returned an error on every try. Search extracts from its pages suggest that it swaps hard English words for easier ones and lets readers see the original word. This was not confirmed.
- **Firefox Reader View:** The Mozilla page did not load.

## Next step

A person should try each product with the same public document and record what happens. That would turn makers' claims into observed facts.

[mw]: https://support.microsoft.com/en-us/office/use-immersive-reader-in-word-a857949f-c91e-4c97-977c-a4efcaf9b3c1
[me]: https://support.microsoft.com/en-us/education/use-immersive-reader-in-microsoft-edge-1
[ml]: https://support.microsoft.com/en-us/education/languages-and-products-supported-by-immersive-reader
[ad]: https://www.adobe.com/acrobat/generative-ai-pdf.html
[g1]: https://support.google.com/notebooklm/answer/16164461?hl=en
[g2]: https://support.google.com/notebooklm/answer/16179559?hl=en
[g3]: https://support.google.com/notebooklm/answer/16261963
[g4]: https://support.google.com/notebooklm/answer/16269187?hl=en
[gf]: https://goblin.tools/Formalizer
[ga]: https://goblin.tools/About
[gp]: https://goblin.tools/Privacy
[nr]: https://www.naturalreaders.com/
[nh]: https://help.naturalreaders.com/en/articles/8584530-introduction
[ch]: https://support.google.com/chrome/answer/14218344?hl=en

## Changelog

- **v1.0.0 (2027-01-01):** First version.

**Confidence:** Moderate. Filled cells come from the makers' own pages, read through a page-reading tool, but no product was tested and many cells are not confirmed.
