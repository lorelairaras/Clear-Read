# ClearRead search log

Version 1.0.0 | 2027-01-01 | Lorelai Labs

## What kind of review this is

This is a **structured narrative review**. It is **not a systematic review**.

- One searcher (an AI research agent) worked in one day.
- There was no registered protocol, no second screener and no formal quality rating.
- Total hit counts were not recorded, because the search tools show only a few top results.
- Many papers were looked up because they were already known to be relevant. This can favour well-known work.
- No library databases such as Scopus or Web of Science were searched.

The review can support design choices. It cannot prove that no other study exists.

## Rules for including a source

**Include** if it was opened or confirmed by DOI, bears on a design or study decision, and is a peer-reviewed study, a clearly marked preprint, an official statistic, a law or bill, a standard or official guidance.

**Exclude** if it could not be confirmed, repeats a stronger source, or is only a news story, blog or sales page. The register was capped at 28 sources.

## Web searches

All were run on 2027-01-01. "Web" means the general web search tool.

| No. | Engine | Query | Results used | Decision and reason |
|---|---|---|---|---|
| 1 | Web | PSA 2024 FLEMMS functional literacy rate 70.8 percent Philippines final results official | Signed PSA press release | Included as E01. News stories excluded, since the release was available |
| 2 | Web | Philippines Plain Language bill Act Senate House status 2025 2026 "plain language" government documents | HB 5033 and HB 2880 | Included as E06 and E07 |
| 3 | Web | Filipino Tagalog readability assessment formula limits language-specific features Imperial Kochmar | BasahaCorpus | Included as E09. Earlier papers by the same group left out to avoid repeating |
| 4 | Web | Data Privacy Act of 2012 Republic Act 10173 National Privacy Commission official text data minimization proportionality | Pointed to the Act | Included as E05, using a law library copy |
| 5 | Web | Lapid Senate Bill plain language 20th Congress filed 2025 "plain language" act pending committee | None | No 20th Congress Senate bill found. This does not prove that none exists |
| 6 | Web | CSC ARTA memorandum circular plain language Citizen's Charter RA 11032 Filipino or English "plain" requirement; Executive Order 335 use of Filipino in official communications | Pointed to RA 11032 | Law included as E04. Circulars and EO 335 left out because their texts were not confirmed |
| 7 | Web | Evaluating Factuality in Text Simplification Devaraj Sheffield Wallace Li ACL 2022 | Devaraj et al. | Included as E16 |
| 8 | Web | plain language summary versus standard format randomized trial comprehension results; systematic review effectiveness of plain language health materials | Sayfi et al. | Included as E14. See the exclusions below for others |
| 9 | Web | citation faithfulness LLM attributed text "correctness is not faithfulness" OR ALCE "Enabling large language models to generate text with citations" | Gao et al. | Read, then excluded. See below |
| 10 | Web | older Filipinos internet use digital divide study Philippines older adults longitudinal study ageing health survey | Conference slides by G. T. Cruz | Included as E22. Also led to E03 |
| 11 | Web | Philippines plain language act signed into law 2026 government communications House Bill approved third reading | None | No sign that a bill passed or became law |
| 12 | Web | Republic Act 11032 Section 6 Citizen's Charter "in English, Filipino, or in the local dialect" lawphil | None directly | The Act was then opened at the law library |
| 13 | Web | Sayfi "A multimethods randomized trial found that plain language versions improved adults understanding of health recommendations" abstract participants pubmed | University catalogue extracts | Supplied the second (CDC) result for E14 |
| 14 | Web | Guidroz LLM-based Text Simplification and its Effect on User Comprehension and Cognitive Load arXiv 2025 randomized 4563 participants | arXiv page | Included as E15, marked as a preprint |
| 15 | Web | Wallace "Towards Individuated Reading Experiences" different fonts increase reading speed 352 participants comprehension age abstract | Publisher and lab pages | Included as E24. The count of 352 was confirmed in the paper itself |
| 16 | Web | Longitudinal Study of Ageing and Health in the Philippines older persons internet access percent information technology use cellphone computer ERIA Cruz | Wave 2, chapter 3 | Included as E03 |
| 17 | Web | Pagtakhan Ballesteros-Lintao "Readability, comprehensibility, linguistic features, and document design of Philippine government loan forms" | None directly | Paper found through its DOI. Included as E02 |
| 18 | Web | Peffers Tuunanen Rothenberger Chatterjee design science research methodology six activities problem identification objectives design demonstration evaluation communication abstract | Journal page | Included as E28 |
| 19 | Web, limited to nist.gov | NIST AI 600-1 confabulation definition human-AI configuration automation bias over-reliance "review and verify sources and citations" | Final NIST PDF | Included as E27, after reading passages in the PDF |
| 20 | Web | Microsoft Immersive Reader official features read aloud translate line focus picture dictionary free Edge support.microsoft.com | Microsoft support pages | Used in the related systems file |
| 21 | Web | Adobe Acrobat AI Assistant official help citations attribution summary documents supported languages file limits data processed cloud helpx | None directly | Help pages refused automated requests. An Adobe product page was opened instead |
| 22 | Web | NotebookLM help citations sources upload Google Docs PDF supported languages Filipino privacy support.google.com | Google help pages | Used in the related systems file |
| 23 | Web | NotebookLM OR "Gemini Notebook" supported output languages list Filipino support.google.com notebooklm change language | Google language page | Used in the related systems file |
| 24 | Web | Microsoft "Languages supported by Learning Tools" Immersive Reader Filipino read aloud translate | Microsoft language table | Used in the related systems file |
| 25 | Web | Firefox Reader View official support text size font spacing narrate read aloud; Safari Reader Apple support; Chrome reading mode Google help | None directly | The Mozilla page did not load. The Chrome help page was opened instead |
| 26 | Web | Rewordify official help how it works simplifies difficult English free original text highlighted words | Leads only | The Rewordify site gave an error, so its cells say "Not confirmed" |
| 27 | Web | NaturalReader official help center supported file formats languages Filipino free plan AI text to speech OCR | NaturalReader help page | Used in the related systems file |

## Crossref searches

Engine: Crossref public service (api.crossref.org), text search, top 4 to 5 results.

| No. | Query | Results used | Decision and reason |
|---|---|---|---|
| 28 | plain language summary randomized controlled trial comprehension | None | Not relevant |
| 29 | plain language systematic review health communication comprehension | None | Not relevant |
| 30 | Filipino readability formula text | Macahilig (2015) | Included as E08 |
| 31 | older adults digital inclusion Philippines | None | No Philippine study in the top results |
| 32 | digital exclusion older adults systematic review | Wu et al. (2026) | Abstract read, then excluded. See below |
| 33 | line spacing letter spacing reading comprehension dyslexia | Galliussi et al. (2020) | Included as E23 |
| 34 | Poor writing, not specialized concepts, drives processing difficulty in legal language | Martínez et al. (2022) | Included as E12 |
| 35 | Evaluating verifiability in generative search engines | Liu et al. (2023) | Included as E18 |
| 36 | automation bias systematic review Goddard | Goddard et al. (2012) | Included as E21 |
| 37 | inclusive digital reading typography readability individual differences Wallace | None | Not relevant |
| 38 | Santesso new format plain language summaries Cochrane improved understanding randomized trial | None | Newer trials seen but not opened |
| 39 | Sayfi Charide plain language recommendations understanding randomized trial adults | Sayfi et al. (2024) | Included as E14 |
| 40 | Stoll plain language summaries systematic review of theory guidelines empirical research | Stoll et al. (2022) | Included as E13 |
| 41 | Correctness is not Faithfulness in RAG attributions | Wallat et al. (2025) | Included as E19 |
| 42 | Wallace Towards individuated reading experiences different fonts increase reading speed | Wallace et al. (2022) | Included as E24 |
| 43 | LLM-based text simplification effect on user comprehension cognitive load | None | The service returned a "too many requests" error. Found by web search instead |
| 44 | BasahaCorpus: An Expanded Linguistic Resource for Readability Assessment in Central Philippine Languages | Imperial and Kochmar (2023) | Included as E09 |
| 45 | readability Philippine government documents plain language Filipino comprehension | Pagtakhan and Ballesteros-Lintao (2025) | Included as E02 |
| 46 | Citizen's Charter plain language Philippines readability | None | Not relevant |
| 47 | Filipino text simplification Tagalog large language model | None | "Too many requests" error. This topic is therefore under-searched |
| 48 | Ballesteros-Lintao plain language contracts Philippines comprehensibility | None new | A study of Malaysian contracts was seen but not opened |
| 49 | Tagalog hallucination summarization evaluation low-resource | None | No Tagalog study in the top results |
| 50 | Tagalog text simplification dataset | None | No Tagalog dataset in the top results |
| 51 | Filipino language large language model benchmark evaluation | None | One bias benchmark seen, not relevant enough |
| 52 | FilBench: Can LLMs Understand and Generate Filipino | Miranda et al. (2025) | Included as E10 |
| 53 | KatotohananQA: Evaluating Truthfulness of Large Language Models in Filipino | Nery et al. (2026) | Included as E11 |

DOIs were also looked up directly at Crossref for E02, E08, E09, E12, E14, E16 to E21, E23, E24, E27 and E28. Abstracts for E12, E13, E14 and E21 were read through Europe PMC.

## arXiv searches

Engine: arXiv public service (export.arxiv.org).

| No. | Query | Results used | Decision and reason |
|---|---|---|---|
| 54 | all:Filipino AND all:simplification | None returned | May mean little work exists, or that the search terms were too narrow |
| 55 | all:Filipino AND all:benchmark AND all:LLM | FilBench, KatotohananQA | Included as E10 and E11. Batayan, SEA-HELM and others seen by title only |

## Sources read but left out

| Source | Why it was left out |
|---|---|
| Santesso et al. (2015), trial of a new plain language summary, https://doi.org/10.1016/j.jclinepi.2014.04.009 | Abstract read. Left out to stay within 28 sources, and because E14 is larger and newer |
| Gao et al. (2023), test of generated text with citations, https://doi.org/10.18653/v1/2023.emnlp-main.398 | Abstract read. Overlaps with E18 |
| Parasuraman and Manzey (2010), review of automation bias, https://doi.org/10.1177/0018720810376055 | Abstract read. Overlaps with E21 |
| Wu et al. (2026), review of digital exclusion and health, https://doi.org/10.1038/s41746-026-03091-6 | Abstract read. Replaced by E22, which is about the Philippines |

## What could not be verified

1. **Current status of plain-language bills.** The two House bills are confirmed as filed in 2025. Whether they moved after that is unknown. The Senate records site refused automated requests. Check both chambers' records by hand before citing a status.
2. **The regulator's and the PSA's own web pages.** The National Privacy Commission site and a PSA regional site refused automated requests. Copies on other sites were used.
3. **A separate plain-language rule for government.** Search extracts suggest that Citizen's Charter guidance asks for clear and simple wording. The circular itself was not read, so no claim is made.
4. **Executive Order 335** on the use of Filipino. The text was not found.
5. **How personal internet access was measured for older Filipinos.** The 6% figure comes from slides (E22) that do not give the question or the base. The household figure is 50% (E03).
6. **ISO 24495-1, the plain language standard.** The ISO page refused the request. It should be reviewed, but it is not cited.
7. **Line spacing on its own.** No study of line spacing and comprehension was confirmed. E23 covers letter and word spacing, and E25 gives a web standard.
8. **Studies that test Filipino plain-wording of official documents by software.** None was found. Two searches on this failed or were narrow, so this is not proof of a gap.
9. **Rewordify.** Its website gave an error on every try.

## Changelog

- **v1.0.0 (2027-01-01):** First version.

**Confidence:** High that the searches listed were run as shown, and low that the coverage is complete, because only top results were seen and no library database was used.
