# GLADEMIC Firestore Security Specification

## 1. Data Invariants
1. A document in `/students/{studentId}` MUST belong to an authenticated user (`request.auth.uid == studentId`), have `role == "student"`, match `request.auth.token.email`, and NEVER coexist with a `/mentors/{uid}` document for the same UID.
2. A document in `/mentors/{mentorId}` MUST belong to an authenticated user (`request.auth.uid == mentorId`), have `role == "mentor"`, match `request.auth.token.email`, and NEVER coexist with a `/students/{uid}` document for the same UID.
3. Passwords or password hashes MUST NEVER appear in any Firestore document.
4. Immutable identity fields (`uid`, `role`, `email`, `rollNo`, `facultyId`, `createdAt`) MUST NOT change after creation, and `createdAt`/`updatedAt` MUST match `request.time`.
5. PII fields (`email`, `contactNumber`, `address`, `dateOfBirth`) MUST NEVER be readable by unauthenticated requests or unrelated users.
6. Collection `list` queries on `/students` MUST enforce `resource.data.uid == request.auth.uid || isVerifiedMentor()`. Collection `list` queries on `/mentors` are denied (`false`).
7. Every `/subjects/{subjectId}` document MUST belong to an existing student (`owner_id == request.auth.uid` on create), have `subject_type in ['Theory', 'Practical']`, and `target_attendance` in `[50, 95]`.
8. Every `/marks/{markId}` and `/assignments/{assignmentId}` document MUST reference an existing parent `/subjects/{subject_id}` owned by the same `owner_id`, and `marks.score` MUST satisfy `0 <= score <= maximum` with `maximum > 0`. Students are strictly READ-ONLY on `/marks` and `/assignments`.
9. Every `/attendance/{attendanceId}` document MUST use a deterministic session ID, reference an existing `/subjects/{subjectId}` owned by `studentId`, contain `status in ['Present', 'Absent']` synced with `present`, have `markedBy == request.auth.uid` and `markedAt == request.time` on creation, and enforce append-only `editHistory` on authorized mentor corrections.
10. Students are strictly READ-ONLY on `/attendance/{attendanceId}`, `/marks/{markId}`, and `/assignments/{assignmentId}` (cannot create, update, or delete records). Verified mentors (`isVerifiedMentor()`) may inspect all enrolled students and manage attendance, marks, and assignments; attendance deletes remain denied (`false`).
11. Collection `list` queries on `/subjects`, `/attendance`, `/marks`, and `/assignments` MUST strictly enforce `resource.data.owner_id == request.auth.uid || isVerifiedMentor()`.
12. `/faculty/{facultyId}` contains strictly non-PII course instructor metadata (`isPublicCourseCatalog == true`) readable only by signed-in users and immutable via client writes (`allow write: if false`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Student Read**: `get /students/stu_1` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-Student PII Read**: `get /students/stu_2` authenticated as `stu_1` -> `PERMISSION_DENIED`.
3. **UID Spoofing on Student Create**: `create /students/stu_1` with `uid: "stu_2"` as `stu_1` -> `PERMISSION_DENIED`.
4. **Role Escalation on Student Create**: `create /students/stu_1` with `role: "mentor"` -> `PERMISSION_DENIED`.
5. **Dual-Role Escalation**: Student `stu_1` attempting `create /mentors/stu_1` -> `PERMISSION_DENIED`.
6. **Student Academic Record Tampering**: Student `stu_1` attempting `create`, `update`, or `delete` on `/attendance/att_1`, `/marks/mrk_1`, or `/assignments/asg_1` -> `PERMISSION_DENIED`.
7. **Ghost Field / Shadow Update (Password Leak)**: `create` or `update` on `/students/stu_1` or `/attendance/att_1` containing `{ password: "secret" }` or unauthorized fields -> `PERMISSION_DENIED`.
8. **Immutable Field & History Truncation**: `update /students/stu_1` changing `rollNo`/`email`, or mentor `update /attendance/att_1` altering `markedBy`/`date` or shrinking `editHistory` -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: `create /attendance/att_1` with arbitrary `markedAt`/`createdAt` string instead of `request.time` -> `PERMISSION_DENIED`.
10. **Resource Exhaustion (ID Poisoning & Array Overflow)**: `get /attendance/` + 200-char ID, or `editHistory` exceeding 25 items, or `marks` with `score > maximum` -> `PERMISSION_DENIED`.
11. **Blanket Collection Scrape**: `list /subjects`, `list /attendance`, `list /marks`, `list /assignments` as a student without `owner_id == request.auth.uid`, or `list /mentors` -> `PERMISSION_DENIED`.
12. **Non-Mentor Cross-Student Write & Orphaned Child Write**: Student `stu_2` attempting mentor write on `stu_1`'s records, or mentor creating `/attendance/att_1` for a nonexistent `subjectId` -> `PERMISSION_DENIED`.

