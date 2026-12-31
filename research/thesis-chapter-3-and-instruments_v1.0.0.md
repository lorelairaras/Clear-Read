# Chapter 3. Research design and methodology

**Proposal draft, with study instruments** | Lorelai Raras | Lorelai Labs | Version 1.0.0 | 2027-01-01

> **Nothing in this chapter has been carried out with people.** No participants have been recruited, no data have been collected and no ethics approval has been given or applied for. The instruments below are drafts. They need review by the adviser, an ethics committee and a native Filipino speaker before use. Chapters 4 and 5 are not written, because there are no results to report.

Codes such as [E16] point to `evidence-register_v1.0.0.md`.

## 3.1 Design

The study follows the design science method of Peffers et al. (2007) [E28]. It has four parts. Each part answers different research questions from Chapter 1.

| Part | Question | Method | State |
|---|---|---|---|
| A. Needs | 1, 2 | Interviews and a short survey | Not started |
| B. Technical checks | 3, partly 6 | Automated tests on a fixed test set | First run done on made-up items only |
| C. Expert accuracy review | 3 | Two people judge each plain sentence against its source | Not started |
| D. Reader study | 4, 5, 6 | Each reader uses both conditions, in balanced order | Not started |

Part B alone cannot answer question 3. Its items were written by AI for this project, and the software that scores them looks for the same kinds of signals as the software being tested.

## 3.2 Part A. Needs

- **Who:** 8 to 12 adults who had to act on a complex document in the past year. Include at least three people aged 60 or over, and at least two who often help someone else with documents.
- **How:** One-to-one interviews of 30 to 40 minutes, in the language the person prefers.
- **Analysis:** Thematic analysis. A second person codes at least 20% of the interviews. Differences are discussed and written down.

Eight to twelve interviews are enough to find common needs. They are not enough to say how common each need is.

## 3.3 Part C. Expert accuracy review

- **Documents:** At least 20 public documents, half in English and half in Filipino, across government services, health information, school rules and simple contracts. Record the source, date and terms of use of each.
- **Sampling:** At least 300 plain sentences that differ from the original, chosen at random within each language. Add at least 100 that were left unchanged, to see whether they needed help.
- **Reviewers:** Two people who read both languages well, and a third who settles differences. For legal or health documents, one reviewer must know the subject.
- **Hidden condition:** Reviewers do not see which method produced a sentence.
- **Rating:** Use the form in Appendix C. Report agreement with Cohen's kappa and with simple percent agreement.
- **Compared:** (1) rules with meaning checks, (2) rules without checks, (3) a local language model with checks, if one is available. Results for each language are reported on their own.

**Main measure:** the share of changed sentences with at least one serious meaning error, with a 95% confidence interval. If no error is found in 300 sentences, the true rate could still be about 1% (the "rule of three").

## 3.4 Part D. Reader study

### Conditions

- **Original only:** the document in ClearRead's Original view, with the same text settings available.
- **ClearRead:** the same reader with Compare, Simplified, key details and source links.

Using the same app for both conditions keeps layout from explaining a difference.

### Order

Each person reads two documents, one in each condition. There are two orders of condition and two orders of document, which gives four groups. People are assigned to a group at random, in blocks. The two documents are matched on length and topic, then tried with people first to check that they are about equally hard.

### Participants

- Adults aged 18 or over who read English or Filipino.
- At least one third aged 60 or over.
- People who use assistive technology are invited, and reasonable changes to the session are made for them.

**Number of people.** For a paired comparison at a 5% two-sided significance level and 80% power, about 34 people are needed to detect a medium effect (d = 0.5), and about 52 for a smaller effect (d = 0.4). The plan is **60**, which allows for about 13% missing data at the smaller effect. A statistician should confirm this against pilot data.

### Measures

| Measure | How | Time |
|---|---|---|
| Comprehension (main) | 10 questions per document, scored with a fixed key. At least four need two facts joined | After reading |
| Harmful misunderstanding | Wrong answers about a duty, a ban, an exception, an amount or a deadline | Scored from the same questions |
| Time on task | Minutes from opening to finishing the questions | Automatic, with consent |
| Effort | One question, 1 to 9 | After each document |
| Checking the source | Whether a planted mismatch is noticed. People are told afterwards | During reading |
| Usability | System Usability Scale | Once, at the end |
| Trust and problems | Four open questions | Once, at the end |

The planted mismatch raises an ethics question, because it shows people something false for a short time. It must be harmless, approved in advance and explained at the end.

### Analysis

- **Comprehension:** mixed-effects logistic regression on each answer, with condition, order and language as fixed effects, and person and question as random effects. Report the effect with a 95% confidence interval, not only a p-value.
- **Harmful misunderstanding:** same model, reported even if the total score improves. ClearRead fails its main aim if this gets worse.
- **Time and effort:** linear mixed-effects model. Time is log-transformed if skewed.
- **Older readers and language:** planned comparisons, described as exploratory.
- **Missing data:** reported by condition. Nobody is removed after the results are known, except by rules written in advance.

The hypotheses, main measure, exclusion rules and analysis should be registered publicly before the first participant.

## 3.5 Ethics and privacy

- Approval from an ethics review committee is needed before any contact with participants.
- Take part only after informed consent. People may stop at any time without giving a reason and without losing their token.
- Sessions use made-up or public documents, never the participant's own papers.
- Collect the least data possible. Keep names and consent forms apart from answers. Handle personal data under the Data Privacy Act of 2012 (Republic Act No. 10173).
- ClearRead sends no usage data. Session records are saved by the researcher with consent, not collected by the app.
- Nobody is tested or scored as a person. The document and the tool are being tested.
- The researcher built the tool. This is a conflict of interest and must be stated. A person who did not build it should run sessions or score answers.

## 3.6 Threats to validity

| Threat | What will be done | What remains |
|---|---|---|
| Learning from the first document | Balanced order, order in the model | Some carry-over |
| One document is harder | Matched and tried first | Small differences |
| People try to please the researcher | Neutral wording, another person runs sessions | Some bias |
| Short documents chosen by the researcher | Several document types | Results may not hold for long contracts |
| The same person wrote rules and test items | Held-out items were written separately, and Part C uses real documents | The present technical scores are weak evidence |
| Held-out questions were used twice | Stated openly. New items are needed for a clean score | The present question scores may be too high |

---

# Appendix A. Interview guide

1. Tell me about the last important document you had to read. What did you need to do with it?
2. Which part was hardest? What did you do about it?
3. Has a document ever been misunderstood, by you or someone you know? What happened?
4. Who do you ask for help? What do they do?
5. When a document is in English, Filipino or both, what changes for you?
6. If an app showed simpler wording, what would make you trust it, or not trust it?
7. What should such an app never do?

Do not show ClearRead until all questions are answered.

# Appendix B. Reader study tasks (example)

Use the made-up *Community Library Membership Guide*.

| # | Question | Answer from the source | Joins two facts |
|---|---|---|---|
| 1 | A visitor wants a temporary pass. Do they need proof of residence? | No. The rule excepts temporary visitor passes | Yes |
| 2 | Ana is 16. What must she have before she hands in the form? | Written consent from a parent or guardian | Yes |
| 3 | A teacher at a Riverside school lives in another town. Can they join? | Yes. School employees are eligible wherever they live | Yes |
| 4 | A book is 40 days late. What is the most they can be charged in late fees? | PHP 150 | Yes |
| 5 | When will the reading program take place? | The document says it is not yet announced | No |

Questions 5 and similar ones check that readers do not guess. "I don't know" is offered for every question and is recorded on its own.

# Appendix C. Accuracy rating form

For each pair, the reviewer sees the source sentence and the plain sentence.

1. **Is the meaning the same?** Same / Small difference that does not matter / Difference that could cause a wrong action / Cannot tell
2. **If different, what changed?** Number or date / Negative / Duty or permission / Condition / Exception / Person or office / Something added / Something missing / Other
3. **Is it easier to read?** Easier / About the same / Harder
4. **Is it natural and correct?** Yes / Small problem / Wrong
5. **Comment** (optional)

# Appendix D. Consent points

A consent form must say, in the participant's language: who runs the study and who built the tool; what will happen and how long it takes; that a mistake may be placed in one text on purpose and explained later; what is recorded and for how long; that taking part is free and can stop at any time; any token; the risks; and whom to contact, including the ethics committee.

---

## Standards readiness

| Item | Standard or good practice | State |
|---|---|---|
| Accessibility checks with users | WCAG 2.2 Level AA, WCAG-EM for sampling | Planned |
| Quality measures | ISO/IEC 25010 | Mapped in the test report |
| Usability measures | ISO 9241-11: effectiveness, efficiency, satisfaction | Covered by Part D |
| Participant data | Data Privacy Act of 2012; ISO/IEC 27001 access, retention and disposal controls | **Rework needed:** no retention period or data owner has been chosen |
| Records of approval and change | ISO 9001 documented information | **Rework needed:** an approver must be named |

**Confidence.** High that this design fits the research questions. Medium on the number of participants, until a pilot is done. Low on whether the example questions are equally hard, because nobody has tried them.

## Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2027-01-01 | First draft of Chapter 3 and Appendices A to D |
