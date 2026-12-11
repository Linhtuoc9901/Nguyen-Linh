# Assignment Archive & Score History — Skill v1.0

Integrated in LỚP HỌC THẦY LINH v3.24.

## Safe deletion
- Use the existing archiveAssignment/manageAssignment transaction; no physical deletion.
- Set archived=true and updatedAt to the device time (integer milliseconds). While archived, the assignment cannot be edited through the UI. Existing archived records use their stored updatedAt; missing dates are shown as unknown, never fabricated.
- Retain the assignment ID, original questions, private answer key, submissions, scores, feedback and honor board.
- No new submissions while archived (requires the existing v3.16-compatible Firestore rules to be published). Previously submitted students can still see their released results.
- Restore sets archived=false; old deadline still applies. Content revisions continue to create a new ID and archive the old ID atomically.

## Teacher workflow
- Bài tập đã giao > Thao tác khác > Xóa đề (giữ điểm).
- Lịch sử đề đã xóa: search by title/class, filter by archive month, open original exam, results, honor board, or restore.
- Display assignment creation time, deadline, archive time, and each student's original submittedAt in Vietnam time (UTC+7), including seconds.
- Submission timestamps from Cloud Firestore are server timestamps. Archive/creation timestamps are device clock values. The existing data model does not store grade-release time or a full audit log; do not infer them.
- Include submission timestamps and assignment metadata in CSV and landscape Word exports; include assignment dates in honor-board PNG.
- No new database collections or rule changes.

## Verification
15 pure logic checks and 14 simulated demo-storage workflow checks passed, including archive preservation, no new submission to archived exam, restoration, stale-update rejection, old-version preservation and honor ranking. JS syntax checked. Actual Firestore rules publication, deployed UI, Word/canvas rendering and real Firebase access not verified.
