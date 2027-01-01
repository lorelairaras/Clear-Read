# Document register

Version 1.0.2 | 2027-01-01 | Owner: Lorelai Raras

Which documents exist, which standard guides each one, and which can be produced without a person approving them.

| Document | Guided by | Can be made automatically? |
|---|---|---|
| Test results from CI | ISO/IEC 25010, ISO/IEC/IEEE 29119 | **Yes.** Copied from test output |
| Test bench runs | ISO/IEC 25010 | **Yes** |
| List of packages and licenses | ISO/IEC 5230, SPDX | **Yes.** Made at each build and shown in the app under Help. A person checks it only when the text recognizer changes version |
| Changelog | Keep a Changelog, Semantic Versioning | **Draft only.** A person confirms it |
| Architecture and decisions | ISO/IEC/IEEE 42010 | Draft only |
| Requirements and traceability | ISO/IEC/IEEE 29148, ISO 9001 | Draft only. The owner decides scope |
| Test report | ISO/IEC/IEEE 29119 | Draft only. Conclusions need a person |
| User guide | ISO 24495-1 (plain language) | Draft only. Needs a reader test |
| Privacy and threat model | ISO/IEC 27001, OWASP ASVS, DPTM, Data Privacy Act of 2012 | **No.** The owner accepts the risks |
| Status, risks and handover | ISO 9001, ISO 31000 | **No** |
| Measured results for the visual rules | WCAG 2.2 | **Yes.** Copied from test output |
| Accessibility statement | WCAG 2.2, WCAG-EM | **No.** Needs checks by people first |
| Thesis chapters and study instruments | University rules, ethics rules | **No** |
| License | SPDX | **No.** The owner's legal choice |

The standards were used as guides. The full paid texts were not consulted, so the match should be checked before any audit. ClearRead is not certified to any of them.

## Not made, and why

- **Upgrade guide, comparison with an older version, rollback of data:** there is no earlier version. The repository was empty.
- **Thesis Chapters 4 and 5:** there are no study results.
- **Accessibility statement:** nobody has tested it with a screen reader yet.

Confidence: high on the list, medium on the standard numbers fitting an auditor's view.

## Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.2 | 2027-01-01 | Added the measured visual rules |
| 1.0.1 | 2027-01-01 | The license list is now made at each build |
| 1.0.0 | 2027-01-01 | First version |
