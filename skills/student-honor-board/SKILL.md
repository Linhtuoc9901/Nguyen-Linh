# Student Honor Board — Skill v1.0
Integrated in LỚP HỌC THẦY LINH v3.23 (index.html).

## Rules
- Rank released results within a single assignment, using that assignment's total score.
- Show grades 10, 11, 12, followed by unrecognized classes. Normalize spacing and prefixes in class names for display/grouping only; never modify original student records.
- Higher score ranks first. Ties share competition rank (1, 2, 2, 4); name order is for display, not a tie breaker.
- Grade and class ranks are calculated separately. Filter does not reset global grade rank.
- Ignore pending submissions or invalid score/maxScore/name; report excluded counts. No identity merging by student name.
- No cross-exam aggregate: submissions from different assignments are not comparable by default.

## Integration
- Dashboard > Bảng vinh danh > select assignment, or assignment results > Bảng vinh danh.
- Grade/class filters, top-rank cards, complete paginated table (18 rows/page), and PNG export of the current page.
- Source data remains the existing submissions collection. Live Firestore snapshot while the board is open. Teacher ownership required; no new collections, no security-rule changes, no public names or scores endpoint.
- PNG is generated locally and requires confirmation before export. Share only with authorized recipients, according to school policy.
- Public student view is intentionally unchanged.

## Tests
Ranking fixtures: grade order, ties, within-class ranks, normalization, pending/invalid exclusion, filters, pagination and empty state. JavaScript syntax checked. Browser/canvas rendering, actual deployment and Firebase access have not been verified in this release.
