# Design, Development and Evaluation of an Explainable AI-Assisted Information Comprehension Platform for Improving the Accessibility and Understanding of Complex Documents

**Chapters 1 and 2 (proposal draft)**

Lorelai Raras | Lorelai Labs | Version 1.0.0 | 2027-01-01

> **This is a proposal.** No participants have been recruited. No data have been collected. There are no results. No ethics approval has been given or applied for. Statements about what ClearRead does describe the intended design, unless a test result is shown.

Codes such as [E01] point to `evidence-register_v1.0.0.md`, which records how each source was checked. Eleven of the 28 sources were read only as abstracts. Read them in full before submission.

---

# Chapter 1. The problem and its background

## 1.1 Background of the study

People must often act on documents that are hard to read. A loan form, a benefit notice or a permit guide may state who qualifies, what to bring, how much to pay and when to file. Missing one condition can lead to delay, cost or loss of a benefit.

In the Philippines, many people can read words but have trouble with meaning. In 2024, 93.1% of people aged 10 to 64 had basic literacy, but only 70.8% had functional literacy (Philippine Statistics Authority, 2025) [E01]. The official definition of functional literacy includes joining pieces of information and drawing conclusions. These are the skills that a complex document demands. The rate was lowest among people aged 60 to 64, at 57.8%.

The documents add to the problem. In a study of two government loan forms, 40 government employees scored an average of 51.75% and 53.75% on comprehension questions, even though they rated the layout as good (Pagtakhan & Ballesteros-Lintao, 2025) [E02]. The sample was small, but it suggests that a neat page does not fix hard wording.

Software can now rewrite text in simpler words. This may help, but it brings a new risk. A simpler sentence can drop a condition, add a claim or change a number. Errors of all three kinds have been found in simplified text (Devaraj et al., 2022) [E16]. A reader who needs help with the original may be the least able to notice.

ClearRead is proposed as a response. It is a free website that is designed to run wholly in the browser, so that documents stay on the device. It shows the original, a plain version in which each sentence links to its source sentence, a list of key details, and passage search. Its main rule is that a document should become easier to read without becoming less accurate.

## 1.2 Statement of the problem

People who need to act on complex documents may not fully understand them. Tools that simplify text may help, but they can also change the meaning without the reader knowing. It is not yet known whether a plain version linked sentence by sentence to its source can improve understanding while keeping accuracy, for readers of English and Filipino in the Philippines.

## 1.3 Research questions

**Main question:** How can an explainable platform be designed, built and evaluated so that complex documents become easier to understand without becoming less accurate?

1. What needs and problems do Filipino readers report when they use complex documents?
2. What design features follow from the evidence and from those needs?
3. How accurate are the plain sentences, source links and key details, in English and in Filipino?
4. Compared with the original document alone, does ClearRead change comprehension, task time and perceived effort?
5. Do readers use the source links, and can they spot a plain sentence that does not match its source?
6. How usable and accessible is the platform, including for older adults and people who use assistive technology?

## 1.4 Objectives

**General objective:** To design, develop and evaluate a platform that helps people understand complex documents while keeping the meaning of the source.

**Specific objectives:**

1. To identify reader needs through the literature and a user study.
2. To turn those needs into clear, testable requirements.
3. To build a working website that processes documents on the device.
4. To measure accuracy with a set of public documents checked by people, reported by language and by type of error.
5. To compare comprehension with and without the platform.
6. To check usability and accessibility against WCAG 2.2 Level AA and with real users.

## 1.5 Hypotheses for later testing

These are not findings. They should be fixed in writing before data are collected.

- **H1:** Readers who use ClearRead will answer more comprehension questions correctly than readers who use the original alone.
- **H2:** Readers who use ClearRead will report less effort.
- **H3:** Readers who are shown source links will detect more planted errors than readers who see the plain version without links.

The gain may be small. In one large trial, simplified legal texts raised scores by 3.5 percentage points (Guidroz et al., 2025) [E15]. The sample size must be planned for this.

## 1.6 Significance of the study

- **Readers and families** may gain a free way to work through hard documents.
- **Older adults** may benefit, mostly through a helper or print, since few have their own internet access.
- **Public offices** may see which parts of their documents cause trouble.
- **Developers** may gain tested patterns for showing the source behind generated text.
- **Researchers** may gain a method and test set for checking plain wording in English and Filipino.

These are hoped-for benefits. The study must show whether they happen.

## 1.7 Scope and delimitations

**Included**

- Public or sample documents, such as notices, forms, guides and simple agreements
- Text in English and Filipino
- Plain wording, source links, key details and passage search
- Use in a current web browser on a phone or computer

**Not included**

- Legal, medical or financial advice
- A decision on whether a person qualifies for a benefit or service
- Certified translation
- Other Philippine languages in this version
- A claim of compliance or certification under any standard
- Handwritten text, unless a later version is tested for it

## 1.8 Limitations

1. The literature review is a structured narrative review, not a systematic one.
2. Eleven of the 28 sources were read as abstracts only.
3. Much of the evidence comes from other countries, from English text or from health topics.
4. A browser on a low-cost phone may not be able to run a large language model. This could limit quality.
5. Language tools perform less well in Filipino, so results in English cannot stand in for Filipino.
6. A website cannot reach people who have no device, connection or help.
7. A study with volunteers may attract people with better digital skills.
8. The developer is also the researcher. Independent raters and a plan written in advance are needed to reduce bias.

## 1.9 Conceptual framework

The study assumes that understanding depends on the document, the reader and the support given. ClearRead changes only the support.

```text
INPUTS                     SUPPORT (ClearRead)              OUTCOMES
Document                   Plain version                    Correct understanding
  length, nested clauses,  Source link per sentence   -->   Correct actions
  terms, conditions   -->  Key details                      Time and effort
Reader                     Passage search                   Checking the source
  language, literacy,      Reading settings                 Suitable trust
  age, digital access
                                  |
                           SAFEGUARDS
                           Checks for added, deleted and changed content
                           Original text always available
                           Clear notice when a check fails
                           Processing on the device
```

The safeguards sit between the support and the outcomes. If the plain version is wrong, better readability could make understanding worse. Accuracy is therefore measured first, and the comprehension study should start only after accuracy meets a level set in advance.

The study will follow the six activities of design science research (Peffers et al., 2007) [E28].

| Activity | In this study | Status |
|---|---|---|
| Identify the problem | Literature and reader needs | Literature drafted, reader study not started |
| Define objectives | Section 1.4 | Drafted |
| Design and develop | Build the website | See project records |
| Demonstrate | Use it on public documents | Not reported here |
| Evaluate | Accuracy, then comprehension and usability | Not started |
| Communicate | Thesis, code and test set | Not started |

## 1.10 Definition of terms

| Term | Meaning in this study |
|---|---|
| Accuracy | The plain version adds, deletes or changes nothing that matters |
| Automation bias | Relying too much on what a system says |
| Comprehension | Answering questions correctly or choosing the right action after reading |
| Complex document | A document with long or nested sentences, special terms or linked conditions |
| Confabulation | Confident but false output from a generative system |
| Explainable | The reader can see which source sentence each plain sentence came from |
| Functional literacy | Reading, writing, computing and comprehending, as defined by the PSA for 2024 |
| Key details | Requirements, exceptions, deadlines, fees and similar items needed to act |
| Plain version | A simpler wording of the document, for reading help only |
| Source link | A link from a plain sentence to the original sentence it was made from |

"Explainable" is used here in a narrow sense. A source link shows where a sentence came from. It does not explain how a language model works inside.

---

# Chapter 2. Review of related literature and systems

## 2.1 How the review was done

Searches used general web search, Crossref, arXiv and Europe PMC on 2027-01-01. The review is a structured narrative review. All searches, exclusions and failures are in `search-log_v1.0.0.md`.

## 2.2 Local literature and context

### 2.2.1 Reading and understanding in the Philippines

The 2024 national survey shows a gap of about 22 percentage points between basic and functional literacy among people aged 10 to 64 (Philippine Statistics Authority, 2025) [E01]. The method was revised for that round, so the figures should not be compared directly with earlier ones. The survey did not test official documents.

Pagtakhan and Ballesteros-Lintao (2025) [E02] give more direct evidence. Their study of two loan forms found long and complex sentences, a formal tone and modest comprehension scores. They recommend bilingual forms and definitions placed beside terms. They did not test whether these changes work.

### 2.2.2 Older adults

In a national panel of 4,011 people aged 64 and over, about 61% had at most elementary schooling. Half lived in households with internet access. About three in four households had a mobile phone, and fewer than one in five had a computer (Cruz & Paguirigan, 2025) [E03]. These are household figures and do not show personal use.

Personal access looks much lower. Slides from the lead researcher of the same survey report that 6% of older people have internet access, 30% own a cellphone, and 47% rely on their children to use technology (Cruz, 2025) [E22]. The slides do not explain how each figure was measured. Together, the two sources suggest that many older people would use ClearRead through a family member or on paper, not alone.

### 2.2.3 Law and policy

The Ease of Doing Business Act requires government offices to publish a Citizen's Charter. It must list requirements, steps, the person responsible, processing time, documents, fees and how to complain. Published material may be in English, Filipino or the local dialect (Republic Act No. 11032, 2018) [E04]. This gives ClearRead a local basis for its list of key details.

Bills on plain language in government have been filed several times. House Bill No. 2880 and House Bill No. 5033 were filed in the 20th Congress in August and September 2025 [E07, E06]. **They are bills, not laws.** No evidence of enactment was found, and their current status was not confirmed.

The Data Privacy Act calls for transparency, legitimate purpose and proportionality (Republic Act No. 10173, 2012) [E05]. A person's own document may hold health, financial or identity details. Keeping it on the device reduces what others can collect. The user study itself will still need consent, limited data collection and secure storage.

### 2.2.4 Filipino language tools

English readability formulas do not transfer well to other languages, and Macahilig (2015) [E08] knew of no widely used formula for Filipino at that time. Newer work on related Philippine languages used children's stories, and its authors do not claim that results hold for other texts (Imperial & Kochmar, 2023) [E09].

Language models also show limits. In a test of 27 models on Philippine languages, the best scored 72.23%, and several struggled with reading comprehension and translation (Miranda et al., 2025) [E10]. Another study found models less truthful in Filipino than in English, though some newer ones held up well (Nery et al., 2026) [E11]. English and Filipino must therefore be tested separately.

## 2.3 International literature

### 2.3.1 What makes documents hard

Martínez et al. (2022) [E12] compared contracts with nine other kinds of English. Contracts had more rare words, passive voice and clauses set inside other clauses. These features lowered recall and comprehension, and nested clauses did the most harm to recall. The study covers English contracts only. It suggests that sentence structure should be fixed first, before single words.

### 2.3.2 Does plain language help?

The evidence is positive but mixed. In a trial of 488 adults, a plain version raised correct answers by 19.8 percentage points for one health recommendation. The gain for a second one was smaller and not statistically significant (Sayfi et al., 2024) [E14].

A systematic review of 90 articles found that studies were too different to set firm rules, and that most advice in writing guides lacked evidence (Stoll et al., 2022) [E13].

For text simplified by software, a trial with 4,563 participants found an average gain of 3.9 percentage points. Gains ranged widely by subject, with 14.6 points for medical research and 3.5 for law (Guidroz et al., 2025) [E15]. This is a preprint by authors at the company whose model was studied. Participants used English as a main language and were recruited to match the age mix of the United States.

### 2.3.3 Accuracy of simplified and generated text

Generated text can be fluent and still contain unsupported content (Ji et al., 2023) [E17]. Devaraj et al. (2022) [E16] sorted errors in simplified text into added, deleted and changed content. Deletion was the most common. Automatic similarity scores followed deletion fairly well but were weak at finding changed content. For a reader, a changed date or a lost "not" may be the most harmful error, and a similarity score may miss it.

### 2.3.4 Links to sources

Links help only if they are right. In a study of four generative search engines, about half of the generated sentences were fully supported by their citations, and about three quarters of the citations supported their sentence (Liu et al., 2023) [E18].

Wallat et al. (2025) [E19] add a second point. A citation can be correct even though the model did not use that source. They report that this affected up to 57% of citations. A system that rewrites one known sentence at a time can record the source directly, and this should avoid that problem. The rewritten sentence can still be wrong, so its content needs its own check.

### 2.3.5 Trust and over-reliance

A review of 74 studies found that people can follow wrong advice from a system. In a pooled result from four studies, wrong advice raised the risk of a wrong decision by about a quarter (risk ratio 1.26). Giving information instead of commands, and making advice less prominent, may help (Goddard et al., 2012) [E21]. Most of this work involved health professionals, so it may not match everyday readers. NIST (2024) [E27] also names over-reliance and false content as risks of generative systems.

### 2.3.6 Inclusion, accessibility and layout

WCAG 2.2 sets testable rules for text spacing, reflow, touch targets and marking of language changes (World Wide Web Consortium, 2024) [E25]. W3C guidance on cognitive accessibility adds clear words, literal language, separate instructions and summaries of long documents (Seeman-Horwitz et al., 2021) [E26].

Evidence on type calls for modest claims. Font choice changed reading speed but not comprehension, and no font suited everyone (Wallace et al., 2022) [E24]. In a study of children, special letter shapes for dyslexia showed no effect, and wider letter spacing slowed reading when word spacing did not keep pace (Galliussi et al., 2020) [E23]. Reading settings should therefore be offered as comfort choices.

## 2.4 Related systems

The full comparison and links are in `related-systems_v1.0.0.md`. It uses the makers' own pages, and no product was tested. Some existing tools confirm source links or summaries. Others confirm spacing, line focus or read aloud. Support for Filipino varies.

ClearRead does not claim to be the first tool with source links. Its proposed value is the combination: a sentence-by-sentence plain version, a fixed list of key details, English and Filipino, and processing on the device. The pages opened did not confirm this combination in one product. That does not prove that it does not exist.

## 2.5 Theory

**Cognitive load.** Sweller (1988) [E20] argued that a hard process can use up mental capacity and leave little for learning. This study extends the idea to reading. Nested clauses, unknown terms and searching between pages may use capacity that the reader needs for meaning. This is an assumption to test.

**Automation bias.** People may accept output from a system without checking it (Goddard et al., 2012) [E21]. Making text easier could increase this. The source link and the visible original are meant to make checking easy. Whether readers use them is research question 5.

**Design science.** The method of Peffers et al. (2007) [E28] ties the build to a stated problem and requires evaluation.

The two theories pull in different directions. Lower effort helps understanding, but some effort is needed for checking. The design must lower the effort of reading *and* the effort of checking.

## 2.6 Synthesis

| What the evidence suggests | Design response | How it will be tested |
|---|---|---|
| Many readers have trouble joining facts [E01] | Keep each rule with its condition and exception | Questions that need two facts |
| Nested clauses do harm [E12, E02] | Split structure first, then change words | Accuracy and comprehension by sentence type |
| Deletion is common, and changed content is hard to detect by similarity [E16] | Direct checks on numbers, dates, negatives, duties and exceptions | Error rate by type, judged by people |
| Citations can be missing or wrong [E18, E19] | Links recorded by code from the input sentence | Share of sentences with a link, and share fully supported |
| Models are weaker in Filipino [E10, E11] | Show the original if a check fails | Separate results for Filipino |
| People may trust too much [E21, E27] | Original in view, calm wording, no "verified" badge | Planted-error task |
| Citizen's Charter items are set by law [E04] | Match key details to these items | Correct and missed items per document |
| Few older people have their own access, and homes have phones more than computers [E22, E03] | Phone first, shared use with a helper, print option | Usability tests on phones, alone and with a helper |
| Plain language gains vary [E13, E14, E15] | Modest claims | Several documents and a sample planned for a small effect |

## 2.7 Research gap

The gap is stated with care. Within the sources found:

- Philippine work shows that official forms can be hard to understand, but E02 did not test a simplified version.
- Trials of simplified text were not specific to Filipino readers.
- Studies of accuracy and citations did not cover plain wording of Philippine official documents.
- Tests of language models in Filipino did not cover this task either.

**No study was found that measures both accuracy and comprehension for sentence-linked plain versions of Philippine documents in English and Filipino.** The search was narrow, two related searches failed or were limited, and no library database was used. A wider search is needed before this is claimed as a firm gap.

---

# Notes before this proposal is submitted

## Decisions that need a person

1. Choose a school, adviser and ethics review body. Do not recruit anyone before approval.
2. Confirm that "AI-assisted" matches what the product does. If the plain version is made by fixed rules without a trained model, change the title.
3. Set the accuracy level that must be met before readers test the product.
4. Choose comprehension and usability measures with permission to use them, and have the Filipino versions checked.
5. Calculate the sample size with a statistician.
6. Check the current status of House Bills 2880 and 5033 by hand.

## Standards readiness

This is an early flag list. It is not an audit and gives no certification. The texts of ISO 9001, ISO 27001, DPTM and SOC 2 were not opened for this review.

| Area | Item that could cause rework later | Suggested action now |
|---|---|---|
| ISO 9001 (quality) | Requirements, tests and changes not linked | Keep a table that links each requirement to its test and version |
| ISO 27001 (security) | No list of information, risks and owners | Start a small asset and risk list, including the website host and software packages |
| DPTM (data protection) | Study data handled without a written plan | Write a consent, storage and deletion plan before recruiting |
| SOC 2 (service controls) | No record of access, change or incident handling | Record who can publish the site, how changes are approved and how problems are handled |

## Documents and who must approve them

| Document | Main reference | Can it be drafted automatically? | Human approval |
|---|---|---|---|
| Accessibility test report | WCAG 2.2 [E25] | Automatic part only | Needed for manual checks |
| Changelog and version list | Project rules | Yes | Not needed |
| Search log | This review method | Yes | Not needed for the draft |
| AI risk list | NIST AI 600-1 [E27] | Draft only | Needed |
| Privacy notice and consent form | Data Privacy Act [E05] | Draft only | Needed, with legal or ethics review |
| Study plan | Peffers et al. [E28] | Draft only | Needed, with ethics approval |

---

# References

Cruz, C. J. P., & Paguirigan, M. R. B. (2025). Demographic and socioeconomic context. In G. T. Cruz, C. J. P. Cruz, & Y. Saito (Eds.), *Ageing and health in the Philippines: Wave 2* (pp. 25–47). Economic Research Institute for ASEAN and East Asia. https://eria.org/uploads/10_Ch_3-Demographic-and-Socioeconomic.pdf

Cruz, G. T. (2025, September 18). *[Slides on population ageing, digital exclusion and technology in the Philippines]* [Conference presentation]. 11th Annual Public Policy Conference, Philippine Institute for Development Studies, Makati City, Philippines. https://pidswebs.pids.gov.ph/CDN/document/APPCSession4CruzGrace.pdf

Data Privacy Act of 2012, Republic Act No. 10173 (2012). https://lawphil.net/statutes/repacts/ra2012/ra_10173_2012.html

Devaraj, A., Sheffield, W., Wallace, B. C., & Li, J. J. (2022). Evaluating factuality in text simplification. In *Proceedings of the 60th Annual Meeting of the Association for Computational Linguistics (Volume 1: Long Papers)* (pp. 7331–7345). Association for Computational Linguistics. https://doi.org/10.18653/v1/2022.acl-long.506

Ease of Doing Business and Efficient Government Service Delivery Act of 2018, Republic Act No. 11032 (2018). https://lawphil.net/statutes/repacts/ra2018/ra_11032_2018.html

Galliussi, J., Perondi, L., Chia, G., Gerbino, W., & Bernardis, P. (2020). Inter-letter spacing, inter-word spacing, and font with dyslexia-friendly features: Testing text readability in people with and without dyslexia. *Annals of Dyslexia, 70*(1), 141–152. https://doi.org/10.1007/s11881-020-00194-x

Goddard, K., Roudsari, A., & Wyatt, J. C. (2012). Automation bias: A systematic review of frequency, effect mediators, and mitigators. *Journal of the American Medical Informatics Association, 19*(1), 121–127. https://doi.org/10.1136/amiajnl-2011-000089

Guidroz, T., Ardila, D., Li, J., Mansour, A., Jhun, P., Gonzalez, N., Ji, X., Sanchez, M., Kakarmath, S., Bellaiche, M. M. J., Garrido, M. Á., Ahmed, F., Choudhary, D., Hartford, J., Xu, C., Serrano Echeverria, H. J., Wang, Y., Shaffer, J., Cao, E., … Duong, Q. (2025). *LLM-based text simplification and its effect on user comprehension and cognitive load*. arXiv. https://doi.org/10.48550/arXiv.2505.01980

Imperial, J. M., & Kochmar, E. (2023). BasahaCorpus: An expanded linguistic resource for readability assessment in Central Philippine languages. In *Proceedings of the 2023 Conference on Empirical Methods in Natural Language Processing* (pp. 6302–6309). Association for Computational Linguistics. https://doi.org/10.18653/v1/2023.emnlp-main.388

Ji, Z., Lee, N., Frieske, R., Yu, T., Su, D., Xu, Y., Ishii, E., Bang, Y. J., Madotto, A., & Fung, P. (2023). Survey of hallucination in natural language generation. *ACM Computing Surveys, 55*(12), 1–38. https://doi.org/10.1145/3571730

Liu, N., Zhang, T., & Liang, P. (2023). Evaluating verifiability in generative search engines. In *Findings of the Association for Computational Linguistics: EMNLP 2023* (pp. 7001–7025). Association for Computational Linguistics. https://doi.org/10.18653/v1/2023.findings-emnlp.467

Macahilig, H. B. (2015). A content-based readability formula for Filipino texts. *The Normal Lights, 8*(1). https://doi.org/10.56278/tnl.v8i1.36

Martínez, E., Mollica, F., & Gibson, E. (2022). Poor writing, not specialized concepts, drives processing difficulty in legal language. *Cognition, 224*, Article 105070. https://doi.org/10.1016/j.cognition.2022.105070

Miranda, L. J. V., Aco, E., Manuel, C. G., Cruz, J. C. B., & Imperial, J. M. (2025). FilBench: Can LLMs understand and generate Filipino? In *Proceedings of the 2025 Conference on Empirical Methods in Natural Language Processing* (pp. 2496–2529). Association for Computational Linguistics. https://doi.org/10.18653/v1/2025.emnlp-main.127

National Institute of Standards and Technology. (2024). *Artificial intelligence risk management framework: Generative artificial intelligence profile* (NIST AI 600-1). U.S. Department of Commerce. https://doi.org/10.6028/NIST.AI.600-1

Nery, L. A., Catignas, R. D., & Tiam-Lee, T. J. (2026). KatotohananQA: Evaluating truthfulness of large language models in Filipino. In *Lecture Notes in Networks and Systems* (pp. 613–626). Springer. https://doi.org/10.1007/978-3-032-20897-2_44

Pagtakhan, M. K. L., & Ballesteros-Lintao, R. (2025). Readability, comprehensibility, linguistic features, and document design of Philippine government loan forms. *Asian Journal of English Language Studies, 13*(2), 89–122. https://doi.org/10.59960/13.2.a5

Peffers, K., Tuunanen, T., Rothenberger, M. A., & Chatterjee, S. (2007). A design science research methodology for information systems research. *Journal of Management Information Systems, 24*(3), 45–77. https://doi.org/10.2753/MIS0742-1222240302

Philippine Statistics Authority. (2025, June 30). *For every 10 Filipinos, 9 have basic literacy, while 7 have functional literacy (final results)* (Reference No. 2025-227) [Press release]. https://od2-image-api.abs-cbn.com/prod/20250801060852/2024%20FLEMMS%20Press%20Release%20Final%20Results_signed_0.pdf

Plain Language for Public Service Act, H.B. No. 2880, 20th Cong., 1st Reg. Sess. (Phil. 2025). https://docs.congress.hrep.online/legisdocs/basic_20/HB02880.pdf

Plain Language in Government Communications Act, H.B. No. 5033, 20th Cong., 1st Reg. Sess. (Phil. 2025). https://docs.congress.hrep.online/legisdocs/basic_20/HB05033.pdf

Sayfi, S., Charide, R., Elliott, S. A., Hartling, L., Munan, M., Stallwood, L., Butcher, N. J., Richards, D. P., Mathew, J. L., Suvada, J., Akl, E. A., Kredo, T., Mbuagbaw, L., Motilall, A., Baba, A., Scott, S. D., Falavigna, M., Klugar, M., Friessová, T., … Pottie, K. (2024). A multimethods randomized trial found that plain language versions improved adults understanding of health recommendations. *Journal of Clinical Epidemiology, 165*, Article 111219. https://doi.org/10.1016/j.jclinepi.2023.11.009

Seeman-Horwitz, L., Bradley Montgomery, R., Lee, S., & Ran, R. (Eds.). (2021). *Making content usable for people with cognitive and learning disabilities* (W3C Working Group Note, 29 April 2021). World Wide Web Consortium. https://www.w3.org/TR/coga-usable/

Stoll, M., Kerwer, M., Lieb, K., & Chasiotis, A. (2022). Plain language summaries: A systematic review of theory, guidelines and empirical research. *PLOS ONE, 17*(6), Article e0268789. https://doi.org/10.1371/journal.pone.0268789

Sweller, J. (1988). Cognitive load during problem solving: Effects on learning. *Cognitive Science, 12*(2), 257–285. https://doi.org/10.1207/s15516709cog1202_4

Wallace, S., Bylinskii, Z., Dobres, J., Kerr, B., Berlow, S., Treitman, R., Kumawat, N., Arpin, K., Miller, D. B., Huang, J., & Sawyer, B. D. (2022). Towards individuated reading experiences: Different fonts increase reading speed for different individuals. *ACM Transactions on Computer-Human Interaction, 29*(4), 1–56. https://doi.org/10.1145/3502222

Wallat, J., Heuss, M., de Rijke, M., & Anand, A. (2025). Correctness is not faithfulness in retrieval augmented generation attributions. In *Proceedings of the 2025 International ACM SIGIR Conference on Innovative Concepts and Theories in Information Retrieval (ICTIR)* (pp. 22–32). Association for Computing Machinery. https://doi.org/10.1145/3731120.3744592

World Wide Web Consortium. (2024). *Web Content Accessibility Guidelines (WCAG) 2.2* (W3C Recommendation, 12 December 2024). https://www.w3.org/TR/WCAG22/

## Changelog

- **v1.0.0 (2027-01-01):** First draft of Chapters 1 and 2.

**Confidence:** Moderate. All citations are in the register and were confirmed, but 11 of the 28 sources were read as abstracts only and the search was not systematic.
