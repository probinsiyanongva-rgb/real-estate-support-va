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
