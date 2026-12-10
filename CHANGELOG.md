# Changelog

## v3.21-dev — Dynamic Literature Exam Parser 1.0 (milestone)
- Extracted document reader and parser into reusable ES modules.
- Added TXT/TSV/paste input, original source and side-by-side structure summary.
- Added question ID, original label and section metadata, passage and subquestion analysis.
- Added section score validation, strict separate-answer matching and rubric continuation row fix.
- Removed residual-point inference; kept teacher-confirmed points.
- Guarded detected unsupported structures; retained existing two-type renderer.
- Disabled real Firebase connection on development branch. No production deployment, migration or deletion.
- Regression tests: 21 text-level passes, 3 guard-only checks, 1 unsupported scan; 6 extra checks. Not browser or backend E2E.
- Outstanding scope and test limitations: see SKILL.md.

## v3.20 (production source baseline)
Existing Word reader, split/merge, grading, export, assignment management and literary UI.
