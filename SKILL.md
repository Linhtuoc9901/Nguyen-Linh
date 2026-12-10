# Dynamic Literature Exam Parser v1.0 — development milestone

Branch: dev/dynamic-literature-parser-v1; UI v3.21-dev. Not a production release. No real Firebase writes in this branch.

## Inputs
DOCX (native Word XML, existing image restrictions), TXT, TSV, pasted text. Optional separate answer key. Prefer source text; no OCR in this milestone. Do not upload real personal data to public repository.

## Modules
- modules/document-extraction.mjs: readExamFile(file), readDocx(file), textBlocks(text). Returns blocks with text, images, optional cells and warnings.
- modules/exam-parser.mjs: parseExam(blocks,keyOnly), matchAnswerKeys(items,keys), validateExam(questions,sections). Returns qs, sections, passages, warnings, blockers. Main question IDs separate from original labels. Subquestions are descriptive only; the existing app still stores a single response per parent question. No scoring of parent plus children.
- index.html: teacher review, editable section/label, per-section totals, source comparison, question split/merge, existing two-type student renderer and scoring.
- functions/grading.js: pre-existing unconnected AI validation module; no live AI endpoint.

## Scoring and security
Use supplied score/criteria; no inferred residual points or hardcoded 10-point total. Single-question section may inherit explicit section total. Missing points remain blank. Preserve original source separately during review. Ambiguous key mapping warns instead of attaching silently. Only the teacher approves final score. Existing public question / private answer-key split remains. This build uses local demo data only; no migrations and no Firebase rule changes. New question metadata is backward-compatible but backend schema validation and live security tests are pending.

## Supported and unsupported
Single-choice A–D and written responses are supported by existing renderer. Other forms, OCR, PDF/DOC/XLS/XLSX/image extraction, semantic AI, independent sub-question scoring, alternate-choice scoring, multiple exam-code extraction, full merged-grid DOCX interpretation, exam matrix extraction, drag/drop, persistent teacher drafts and audit log are not implemented. Detected optional questions, multiple codes, matrices and true/false/multi-answer structures block publication; detection is heuristic, not exhaustive. Max 30 questions/assignment (existing Firestore limit). Review actual source before use. No claim of arbitrary-structure accuracy.

## Tests
Run node tests/dynamic-parser.test.mjs (Node 22 recommended). Pure extracted-text fixture checks; no real DOCX reader, browser rendering, Firebase or grading endpoint E2E. 25 requested scenarios: 21 pass at parser/validation fixture level; 3 guard checks only; 1 unsupported (scan). 6 extra regression checks passed. Case 14 tests continuation rows after extraction, not every merged DOCX layout; case 22 tests multi-line text, not actual page boundaries. These are not full scenario completion claims.

## Extension
Implement new input adapters returning blocks. Add parser and validation fixtures before integrating. For additional question types update renderer, scoring and Firestore rules together. Add backend AI only with authorized deployment, secrets, verified privacy terms, schema validation and teacher approval. Do not merge to main until real file/browser tests and teacher approval. Keep production v3.20 intact.
