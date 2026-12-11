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

## v1.1 — app v3.26
- Teacher can explicitly publish either all valid released results (default selection) or Top 3 by grade/class, or revoke the published snapshot. No automatic publication.
- Student result screen shows the published snapshot with grade/class filters, name search, 18-row pagination, top-three cards and full ranking table when full mode is selected. Equal scores share rank. Unknown grades are last. Only published fields (name, class, grade, score and two ranks) are copied; no UID, answer or private feedback.
- Personal highlight is only a unique name/class/score match with the student's own released submission; it is labeled as a match, not verified identity.
- Snapshot is limited to 900 rows and conservative document-size limit. Oversized boards are rejected rather than silently truncated. Legacy snapshots without viewMode remain Top 3 until teacher republishes.
- Firebase rules v3.26 must be published. Access remains restricted to the assignment owner and authenticated users with a submission for that assignment. Since existing student auth is anonymous, possession of a valid open assignment link may enable someone to submit and then read the board; only publish with appropriate authorization and share assignment links with intended participants. Do not treat this as verified school membership.
- 12 fixture assertions passed for all/top modes, filters, pagination, personal match and omission of private fields; browser, rules emulator and live Firebase not tested. No live publication or student data changes were performed.
