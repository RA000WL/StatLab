# StatLab — Syllabus-Compliant Revision Notes

## Objective

Read `Syllabus.pdf`, extract the prescribed formats in sections 3.3 and 3.4, and rebuild the Proposal and the Project Report to match them exactly. Add required items that were missing, remove items the syllabus does not list, test the application, add real figures, and remove outdated or placeholder content. The originals in the parent folder remain untouched.

## Final deliverables (in this folder)

| File | Description |
| --- | --- |
| `StatLab_Proposal_Format_Compliant.docx` | Rebuilt to syllabus 3.3: Introduction, Problem Statement, Objective, Scope and Limitation, Methodology (Requirement Identification; Feasibility Study — Technical/Operational/Economical; Tools — Analysis and Design Tools; Implementation tools Front End/Back End), High Level Design, Gantt Chart, Expected Outcome. |
| `StatLab_Capstone_Report_Format_Compliant.docx` | Rebuilt to syllabus 3.4 sequence: Cover, Candidate's Declaration, Supervisor's Certificate, Examiners' Approval, Acknowledgements, Executive Summary, List of Figures, List of Tables, Abbreviations, Table of Contents, Main Body (7 chapters), References, Appendix. |
| `Figures/` | 10 browser screenshots plus 4 generated diagrams (architecture, flowchart, use case, Gantt). |
| `*.py` | Reproducible build and verification scripts. |

Earlier working drafts (`StatLab_Proposal_Revised.docx`, `StatLab_Capstone_Report_Revised.docx`) are retained for traceability but are **not** the final deliverables: they were not structured to the syllabus format.

## Syllabus extraction (from the scanned PDF images)

- **3.3 Proposal:** Introduction; Problem Statement; Objective; Scope and Limitation; Methodology — (a) Requirement Identification: Study of existing system, Requirement collection; (b) Feasibility Study: Technical, Operational, Economical; (c) Tools: Analysis and Design Tools, Implementation tools (Front End, Back End); High level design of Proposed System (flow chart / use cases / other diagrams); Gantt Chart; Expected Outcome.
- **3.4 Report sequence:** Cover page and Title; Candidate's Declaration; Supervisor's Certificate / Recommendation; Internal, External Examiners' Approval; Acknowledgements; Executive Summary; List of Figures; List of Tables; Abbreviations; Table of Contents; Main Body; References / Bibliography; Appendix.
- **Standards:** A4 (210 x 297 mm); margins top 1", bottom 1", left 1.25", right 1"; all paragraphs indented, justified, 1.5 spacing; Times New Roman 12 pt throughout; at most three heading levels (16, 14, 12 pt bold); figures and tables at page tops/bottoms; figure captions centred below, table captions centred above, 10 pt bold; numbering ChapterNo.FigureCount and ChapterNo.TableCount; APA references.

## What was added / removed

Added: Gantt chart and three design diagrams; system flowchart; use-case diagram; architecture diagram; requirement and feasibility subsections; tools subsections; Supervisor's Certificate; Examiners' Approval; Acknowledgements; Executive Summary (replacing ABSTRACT); Abbreviations; real figure and table lists; 14 embedded figures; 15 numbered tables; APA reference list.

Removed: Executive Summary, Technical Approach, Implementation, Future Recommendations, References and Appendices from the proposal (not in 3.3); ABSTRACT, revision addenda, all `PLACEHOLDER` / bracketed instruction text and invented-participant placeholders from the report (not part of a submitted report); stale line counts (4,661 / 742 / 3,853 / 881); "five browsers"; "ES6+"; the "splitting on commas" CSV claim.

## App testing (evidence)

The application was opened in the in-app browser from `Statlab/index.html`, the built-in sample dataset was loaded, and every section was exercised:

- No console errors in any section.
- Descriptive statistics produced tables and three charts; frequencies produced counts and charts.
- Independent t-test produced Levene's test, group summaries and Cohen's d / Hedges' g.
- One-way ANOVA produced the variance table, effect sizes, group boxplot and Tukey HSD pairs.
- Correlation produced the matrix, heatmap and pairwise detail.
- Chi-square produced observed and expected tables with Cramér's V.
- Multiple regression produced the model summary and coefficient table.
- Theme switching between dark and light worked live and re-themed charts.
- The HTML export produced a 910 KB self-contained file; the Report section showed 8 collected analyses.

All ten screenshots are in `Figures/` and are embedded in the report with syllabus-compliant captions.

## Verification

`verify_format.py` checked both final documents: A4 size, exact margins, Times New Roman 12 pt, justified 1.5-spaced indented body, three heading levels at 16/14/12 pt bold, all required headings present, no forbidden headings or placeholder text, 14 figure captions and 15 table captions in the report, 3 figures and 4 tables in the proposal. All checks passed.

An independent format audit found four issues, all fixed and re-verified PASS: removed the proposal's extra cover/title block (§3.3 does not list one); removed the "update field in Word" meta sentence from the Table of Contents; reduced the three oversized figures from 6.2 in to 5.9 in so they fit the 15.29 cm text column; and restored APA italics on journal titles and volume numbers. The only limitation it noted is that images are inline (no text wrap) and exact on-page top/bottom placement cannot be confirmed without rendering in Word.

A second independent review checked every factual claim against the source and the browser run. It found inherited numerical errors and unsupported testing claims, all now corrected: Dataset A mean/SD changed from 4.75/2.1212 to 5.00/2.1381 (the D'Agostino value was already correct for that array); stale ANOVA/regression values replaced with values computed by the app from the shipped roastery sample; Appendix C now describes the shipped sample as a deterministic synthetic coffee-roastery log and notes the earlier survey is no longer shipped; the "only three network requests" claim now includes Google Fonts; cross-browser and timed performance claims were removed and Table 5.5 now records only what was actually verified; "every procedure validated" was narrowed to the procedures in Table 5.2; missing-value tokens, shortcut-group wording, the chi-square caution note, the significance-level panel scope, Tukey agreement by df, and the 12-month schedule wording were all corrected. Two follow-up verifications by the same reviewer returned PASS on every item. The final state is: syllabus format audit PASS (including re-check), factual-accuracy review PASS (including three re-checks), and local structural verification PASS for both documents. No known factual or formatting violations remain. The reviewer's only open item was resolved by reproducing the simple-regression row with the app's own `State.pairColumns` + `Stats.simpleRegression` (slope −1.3010, F 76.034, R² 0.4065).

## Claim status

- **Known** — syllabus requirements were read from the three scanned PDF pages; document structure and formatting were verified programmatically; app behaviour was observed in the browser.
- **Inferred** — that the earlier drafts needed a full rebuild rather than local edits, because their section sequences did not match the prescribed lists.
- **Assumed** — that the deployment URL in the original report Appendix B is correct; that "November 2026" is unnecessary on the cover, so only "2026" is printed.
- **Unknown** — student roll numbers, campus name and whether a real participant-based usability session took place; the report states plainly that none was arranged rather than inventing data.
- **Alternative rejected** — editing the earlier drafts in place. Rejected because the syllabus prescribes a different sequence and forbids extra sections; a rebuild preserves the correct order and removes non-conforming content. Editing in place would be preferable only if the drafts already followed the prescribed sequence.
