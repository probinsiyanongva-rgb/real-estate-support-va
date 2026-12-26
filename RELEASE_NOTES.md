# Beginner-friendly course remediation — December 26, 2026

## Revised course structure

- The learner pathway now contains six foundation modules followed by a shorter Practical Application. The former Module 7 URL remains available as a reference page; its useful client-system concepts are integrated into Modules 1, 2, 3, and 6.
- The final Practical Application contains three short activities: organize a client handoff, choose an appropriate support action, and prepare a concise client status update.
- The former extended capstone deliverables and checklists are no longer part of the visible required learning path.

## Completion and practice rules

- Certificate eligibility now depends on seven knowledge checks: one in each of Modules 1–6 and one in the Practical Application.
- Each knowledge check requires at least 80%; learners may retry without limit. An earned pass remains recorded if a later attempt scores lower.
- Applied activities, portfolio samples, checklists, and lesson progress markers are optional. They do not block lesson navigation or certificate eligibility.
- Removed the practice-answer length and field-count validation that previously prevented learners from marking practice sections complete.
- Retained a small number of optional lesson progress markers in each foundation module and in the Practical Application. Repetitive acknowledgments were removed.
- The learner's name and certificate-scope acknowledgment remain required to generate the certificate.

## Learner progress preservation

- Kept the existing `rsva:progress:v1` local-storage namespace.
- Retained existing saved answers, optional completion marks, checklist states, and quiz pass records. Removing an item from the certificate manifest does not delete its stored record.
- Existing learners who already passed a required knowledge check should retain that pass. The seven new certificate requirements use the existing quiz IDs.
- The existing progress backup format remains unchanged.

## Safeguards retained

- Browser storage failure warning and in-memory fallback.
- Autosave for practice fields.
- Progress backup and restore.
- Knowledge-check explanations, unlimited retries, and earned-pass protection.
- Certificate wording continues to clarify that this is a self-paced Certificate of Completion, not a license, professional credential, or employment guarantee.

## Source-level QA completed on the remediation branch

- Parsed all inline JavaScript blocks in the hub, six foundation modules, Practical Application, and certificate page; no syntax errors were found.
- Confirmed the certificate manifest contains exactly seven knowledge-check IDs: Modules 1–6 and Practical Application.
- Confirmed each required module knowledge check contains 10 question objects and retains the 80% pass threshold.
- Confirmed practice-answer validation constants and functions have been removed from the shared completion engine.
- Confirmed practice fields have no HTML `required`, `minlength`, or `pattern` constraints.
- Confirmed the visible course map no longer lists Module 7, and the old Module 7 URL now opens a reference page linking to the integrated lessons.
- Confirmed all static in-page anchor links in the revised course pages resolve.
- Confirmed the new Practical Application page contains only the three practice activities and the required knowledge check.

A signed-out cloud-browser retest of the deployed preview passed the nine requested remediation focus areas, including practice non-blocking behavior, quiz thresholds and retries, certificate gating/generation, and corrected navigation. A final polish pass then clarified the sample data, status definitions, optional glossary wording, decision-exercise feedback, and progress-counter label. Before release, still complete the manual checks listed below.

## Final manual checks still required before release

- Verify all seven knowledge checks render and pass/fail correctly at the 80% threshold.
- Verify that empty, short, incorrect, and incomplete practice answers never block navigation or progress.
- Verify that optional markers and checklists remain optional.
- Test fresh learner progress and existing progress containing previously earned quiz passes and saved practice answers.
- Confirm certificate print / Save as PDF and SVG download.
- Test progress backup and restore.
- Check the layout on a phone and verify the desktop horizontal overflow observation around 1040px.
- If practical, test keyboard navigation and a second browser. These checks have not yet been reported as completed.

---

# Real Estate Support VA — Release Candidate Notes

## Certification model

- Replaced the portfolio submission and individual competency-review stage with a course completion check and self-generated Certificate of Completion.
- The certificate names the course and summarizes its foundational learning areas. It explicitly does not claim independent portfolio review, professional licensure, employment guarantee, or independent assessment of workplace performance.
- Portfolio-tagged work remains useful as learner-owned practice and potential future portfolio material. Learners do not submit it to PVA Academy for approval.
- The learner enters the name printed on the certificate and confirms they understand the certificate's scope.

## Completion requirements

- All required module section activities must be marked complete.
- Knowledge checks require at least 80%; learners can review explanations and retry.
- Existing self-check lists used for Listing QA, Research QA, Client System preflight, App/system permissions, and the Module 8 capstone/QA checklist are included in the relevant module completion manifest.
- The course progress hub and final completion stage use the same requirement IDs.
- Learner name and certificate-scope acknowledgement are saved in the browser.
- A progress backup can be downloaded and restored in the completion stage.

## Technical and content fixes

- Fixed decision-exercise behavior so an incorrect answer does not mark the exercise complete.
- Added visible quiz pass/fail status and stored pass records; legacy quiz-complete flags without a pass record no longer satisfy completion.
- Updated the course's visual palette and typography toward the PVA Academy / Calendar Management 101 cream, forest-green, and gold system, while retaining the course's existing navigation structure.
- Updated final-stage labels and course copy to remove portfolio-submission and reviewer language.
- Clarified that Fair Housing examples are awareness prompts, not automatic legal conclusions, and added an official HUD reference.
- Clarified that objective school data may be gathered when authorized and presented with sources and dates, without making unsupported subjective recommendations.

## QA performed

- Checked all 10 HTML pages for broken local links and missing local assets: none found.
- Checked inline JavaScript syntax with Node.js: no syntax errors found.
- Checked all eight module manifests against their visible completion controls, quiz containers, and checklist controls: no missing IDs found.
- Confirmed all eight modules have 10 knowledge-check questions and an 80% pass threshold.
- Checked for duplicate HTML IDs in all eight module pages: none found.

## Known limitations

- This is a static, no-login course. Progress and certificate generation are browser-side and are not tamper-proof. The certificate is a low-stakes completion record, not a verified credential.
- Progress is stored in the learner's browser. Backups should be downloaded before switching devices or clearing site data.
- Automated browser interaction testing could not be completed in this environment because local browser navigation was blocked by the runtime. The QA above is source-level and static validation, not a full end-to-end browser sign-off.
- Fixed module progress dots so they reflect the proportion of requirements completed rather than filling one dot per completed item.

---

# QA integration pass — October 17, 2026 (branch `rc/self-service-certificate`)

The supplied release candidate was imported unchanged as the first commit on this branch. The fixes below were verified in a real browser (headless Chromium) against a case-sensitive local static server.

## Progress, storage and completion rules

- **Storage failures:** reads and writes were already wrapped in `try/catch`, but a failed save made checkboxes and quiz results revert on screen. The course now keeps an in-memory copy for the current page and shows a persistent banner explaining that progress is not being saved. No uncaught errors when storage is blocked or full.
- **One requirement list:** the per-module requirement IDs now live in `shared/course.js` (`RSVA.COURSE_REQUIREMENTS`). The hub and the completion stage both read from it and use the same rule. Before this change the hub counted a knowledge check as done without a pass record, so it could show "Complete" while the certificate stayed locked.
- **Knowledge checks:** the manual "I've completed the knowledge check" boxes are now read-only status indicators that tick only after an 80%+ pass. Once a pass is earned, a later lower-scoring review attempt no longer removes it. The best score is recorded.
- **Practice work:** Applied Activities, Practice Artifacts and the Module 8 simulation can't be marked complete while the answers typed on that page are empty or trivial (at least 80 letters/digits across the section, with real answers in at least 2 fields). Work built outside the course (for example in Google Drive) is still self-attested.

## Certificate

- **Print / Save as PDF was blank.** The print stylesheet hid the panel that contains the certificate. Fixed. The certificate now prints on a single landscape page.
- The screen, print/PDF and SVG versions now share one wording source. They state that this is self-paced completion recorded in the learner's browser, that knowledge checks were not proctored, that identity was not verified, and that no individual portfolio review took place. They also state it is not a license, certification or accreditation and does not guarantee employment.
- Long names (up to the 120-character limit) now shrink to fit inside the SVG frame.
- The acknowledgement checkbox and on-page notices use the same scope wording.

## Content

- Module 3 (Lesson 3.5): added "When a Lead Asks About the Neighborhood". It's Fair Housing awareness guidance: record the question, route it to the licensed agent, share only client-approved objective sources, and don't describe residents. Includes an example reply and CRM note, plus the HUD reference.
- Module 6 (Lesson 6.7): added "Who Approves What You Send". The VA never proposes, agrees to or changes dates, deadlines, repairs or terms. Change requests from the other side are forwarded to the client, and messages about inspections, contingencies or contract dates are drafted for the licensed professional's approval.
- Removed leftover "submit" wording in Modules 2, 3, 4 and 7.

## Accessibility, mobile and hosting

- The palette update dropped secondary text and the gold button below WCAG AA contrast (about 370 axe findings). `--ink-soft`/`--ink-faint` and `--brass-dark` were darkened, and gold buttons now use dark text. The palette is otherwise unchanged.
- Practice-table fields without a label now get an accessible name from their column and row. The Module 6 status-report labels are now linked to their fields. The final-stage progress bar has a progressbar role.
- On phones, wide practice tables scroll inside their own box instead of pushing the page sideways (this was already a problem on the live site).
- Added an inline favicon so pages don't log a 404 for `/favicon.ico`.

## Known limitations (unchanged)

- This is a static, no-login course. Completion checks run in the learner's browser and can be bypassed by someone who edits browser storage or the page. Quiz answers are part of the page source. The certificate is a low-stakes completion record, not a verified credential.
- Beta testers who completed knowledge checks on the earlier build have no stored pass record. They will need to retake those checks (80%+) before the certificate unlocks.


## Final polish pass — December 26, 2026

- Updated Lesson 1.3 to show the revised six-module-plus-Practical-Application sequence; removed the retired Systems stage from the progression diagram.
- Reworded the Module 1 glossary introduction so it is clearly an optional learner reference rather than an expected course artifact.
- Revised the Module 3.6 sample queue so each requested finding has one clear answer and the records are consistent with the earlier examples. Added the sample CRM records directly to Lesson 3.8 so learners can complete the activity from the page.
- Added fictional status definitions to Module 6.6 and aligned the Closing Disclosure / Final Closing Documents responsible-party examples in Module 6.5 with the applied activity.
- Changed decision-exercise notifications to say “Answer saved.” rather than implying that a separate completion marker was set.
- Clarified the module progress fraction as “key checkpoints” to distinguish it from the decorative progress dots.
- Moved the lesson navigation to its compact layout at widths up to 1040px to address the reported horizontal overflow around tablet-sized desktop widths.
- Source-level checks after this pass: pending final verification.
