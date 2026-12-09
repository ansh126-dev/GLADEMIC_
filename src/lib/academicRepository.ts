import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  OFFICIAL_COURSE_CATALOG,
  OFFICIAL_FACULTY_MAP,
} from '../data/initialAcademicData';
import type {
  AssignmentEntity,
  AssignmentItem,
  AssignmentStatus,
  AttendanceEditEntry,
  AttendanceEntity,
  AttendanceStatus,
  FacultyRecord,
  MarkEntity,
  SubjectComputedView,
  SubjectEntity,
  SubjectItem,
  SubjectType,
} from '../types/academic';
import {
  db,
  handleFirestoreError,
  isPermissionDeniedError,
  OperationType,
} from './firebase';

function sanitizeIdPart(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 60);
}

export function buildSubjectDocumentId(ownerUid: string, codeSlug: string): string {
  return `${sanitizeIdPart(ownerUid)}_${sanitizeIdPart(codeSlug)}`.slice(0, 128);
}

export function buildAttendanceDocumentId(
  studentId: string,
  courseCodeOrSlug: string,
  date: string,
  session: string
): string {
  const sPart = sanitizeIdPart(studentId).slice(0, 36);
  const cPart = sanitizeIdPart(courseCodeOrSlug).slice(0, 20);
  const dPart = sanitizeIdPart(date).slice(0, 16);
  const slotPart = sanitizeIdPart(session || 'Session_1').slice(0, 24);
  return `att_${sPart}_${cPart}_${dPart}_${slotPart}`.slice(0, 128);
}

function timestampToIso(val: unknown): string {
  if (typeof val === 'string') return val;
  if (
    typeof val === 'object' &&
    val !== null &&
    'toDate' in val &&
    typeof (val as { toDate: () => Date }).toDate === 'function'
  ) {
    try {
      return (val as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return '';
    }
  }
  return '';
}

function normalizeEditHistory(raw: unknown): AttendanceEditEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => {
      const prev: AttendanceStatus = item.previousStatus === 'Present' ? 'Present' : 'Absent';
      const next: AttendanceStatus = item.newStatus === 'Present' ? 'Present' : 'Absent';
      return {
        previousStatus: prev,
        newStatus: next,
        editedBy: typeof item.editedBy === 'string' ? item.editedBy : '',
        editedByName: typeof item.editedByName === 'string' ? item.editedByName : 'Class Mentor',
        editedAtIso: timestampToIso(item.editedAtIso ?? item.editedAt),
        reason: typeof item.reason === 'string' ? item.reason : '',
      };
    });
}

export function normalizeSubjectDoc(id: string, raw: Record<string, unknown>): SubjectEntity {
  const courseCode = typeof raw.course_code === 'string' ? raw.course_code : '';
  const catalogMatch = OFFICIAL_COURSE_CATALOG.find(
    (c) => c.courseCode === courseCode || c.name === raw.name
  );
  const subjectType: SubjectType =
    raw.subject_type === 'Practical' || raw.subject_type === 'Theory'
      ? raw.subject_type
      : catalogMatch?.subjectType || 'Theory';

  return {
    id,
    owner_id: typeof raw.owner_id === 'string' ? raw.owner_id : '',
    assigned_mentor_id:
      typeof raw.assigned_mentor_id === 'string' ? raw.assigned_mentor_id : '',
    course_code: courseCode || catalogMatch?.courseCode || 'COURSE',
    name: typeof raw.name === 'string' ? raw.name : catalogMatch?.name || 'Subject',
    subject_type: subjectType,
    target_attendance:
      typeof raw.target_attendance === 'number' ? raw.target_attendance : 75,
    faculty_id:
      typeof raw.faculty_id === 'string' && raw.faculty_id
        ? raw.faculty_id
        : catalogMatch?.facultyId || 'fac_unassigned',
    faculty_name:
      typeof raw.faculty_name === 'string' && raw.faculty_name
        ? raw.faculty_name
        : catalogMatch?.facultyName || 'Course Faculty',
    faculty_profile_photo:
      typeof raw.faculty_profile_photo === 'string' ? raw.faculty_profile_photo : '',
    quiz_status: typeof raw.quiz_status === 'string' ? raw.quiz_status : '',
  };
}

export function normalizeAttendanceDoc(
  id: string,
  raw: Record<string, unknown>
): AttendanceEntity {
  const subjectId =
    typeof raw.subjectId === 'string' && raw.subjectId
      ? raw.subjectId
      : typeof raw.subject_id === 'string'
      ? raw.subject_id
      : '';
  const studentId =
    typeof raw.studentId === 'string' && raw.studentId
      ? raw.studentId
      : typeof raw.owner_id === 'string'
      ? raw.owner_id
      : '';
  const status: AttendanceStatus =
    raw.status === 'Present' || raw.status === 'Absent'
      ? raw.status
      : Boolean(raw.present)
      ? 'Present'
      : 'Absent';
  const present = status === 'Present';

  let courseCode = typeof raw.courseCode === 'string' ? raw.courseCode : '';
  if (!courseCode && subjectId) {
    const matched = OFFICIAL_COURSE_CATALOG.find(
      (c) =>
        subjectId.endsWith(`_${c.codeSlug}`) ||
        subjectId.includes(c.codeSlug)
    );
    if (matched) courseCode = matched.courseCode;
  }

  return {
    id,
    studentId,
    subjectId,
    subject_id: subjectId,
    owner_id: studentId,
    courseCode,
    assigned_mentor_id:
      typeof raw.assigned_mentor_id === 'string' ? raw.assigned_mentor_id : '',
    date: typeof raw.date === 'string' ? raw.date : '',
    session:
      typeof raw.session === 'string' && raw.session.trim()
        ? raw.session.trim()
        : 'Session 1',
    status,
    present,
    markedBy:
      typeof raw.markedBy === 'string' && raw.markedBy
        ? raw.markedBy
        : typeof raw.assigned_mentor_id === 'string'
        ? raw.assigned_mentor_id
        : '',
    markedByName:
      typeof raw.markedByName === 'string' && raw.markedByName
        ? raw.markedByName
        : 'Class Mentor',
    markedAtIso: timestampToIso(raw.markedAt) || timestampToIso(raw.createdAt),
    note: typeof raw.note === 'string' ? raw.note : '',
    editHistory: normalizeEditHistory(raw.editHistory),
    lastEditedBy: typeof raw.lastEditedBy === 'string' ? raw.lastEditedBy : '',
    lastEditedByName:
      typeof raw.lastEditedByName === 'string' ? raw.lastEditedByName : '',
    lastEditedAtIso:
      timestampToIso(raw.lastEditedAt) || timestampToIso(raw.updatedAt),
  };
}

export function normalizeMarkDoc(id: string, raw: Record<string, unknown>): MarkEntity {
  const maximum = typeof raw.maximum === 'number' && raw.maximum > 0 ? raw.maximum : 100;
  const score =
    typeof raw.score === 'number' ? Math.max(0, Math.min(maximum, raw.score)) : 0;
  return {
    id,
    subject_id: typeof raw.subject_id === 'string' ? raw.subject_id : '',
    owner_id: typeof raw.owner_id === 'string' ? raw.owner_id : '',
    assigned_mentor_id:
      typeof raw.assigned_mentor_id === 'string' ? raw.assigned_mentor_id : '',
    title: typeof raw.title === 'string' && raw.title ? raw.title : 'Assessment',
    score,
    maximum,
    recorded_at: typeof raw.recorded_at === 'string' ? raw.recorded_at : '',
  };
}

export function normalizeAssignmentDoc(id: string, raw: Record<string, unknown>): AssignmentEntity {
  return {
    id,
    subject_id: typeof raw.subject_id === 'string' ? raw.subject_id : '',
    owner_id: typeof raw.owner_id === 'string' ? raw.owner_id : '',
    assigned_mentor_id:
      typeof raw.assigned_mentor_id === 'string' ? raw.assigned_mentor_id : '',
    title: typeof raw.title === 'string' ? raw.title : 'Coursework Task',
    due_at: typeof raw.due_at === 'string' ? raw.due_at : '',
    completed: Boolean(raw.completed),
    kind: raw.kind === 'quiz' ? 'quiz' : 'assignment',
  };
}

export async function fetchFacultyDirectory(): Promise<Record<string, FacultyRecord>> {
  const merged: Record<string, FacultyRecord> = { ...OFFICIAL_FACULTY_MAP };
  try {
    const q = query(
      collection(db, 'faculty'),
      where('isPublicCourseCatalog', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      const data = d.data() as Record<string, unknown>;
      merged[d.id] = {
        id: d.id,
        name: typeof data.name === 'string' ? data.name : merged[d.id]?.name || 'Faculty',
        designation:
          typeof data.designation === 'string'
            ? data.designation
            : merged[d.id]?.designation || 'Course Faculty',
        department:
          typeof data.department === 'string'
            ? data.department
            : merged[d.id]?.department || 'GLA University',
        photoUrl:
          typeof data.photoUrl === 'string'
            ? data.photoUrl
            : merged[d.id]?.photoUrl || '',
      };
    }
  } catch {
    // Fall back to official faculty directory definitions when catalog collection is empty or restricted
  }
  return merged;
}

/**
 * Ensures the student has the 8 official enrolled subjects in /subjects using deterministic
 * document IDs so duplicates can never be created. Does NOT invent attendance, marks, or assignments.
 */
export async function ensureStudentSubjectsEnrolled(
  studentUid: string,
  assignedMentorId: string,
  defaultTargetAttendance = 75
): Promise<SubjectEntity[]> {
  let existingDocs: SubjectEntity[] = [];
  try {
    const q = query(
      collection(db, 'subjects'),
      where('owner_id', '==', studentUid),
      limit(20)
    );
    const snap = await getDocs(q);
    existingDocs = snap.docs.map((d) =>
      normalizeSubjectDoc(d.id, d.data() as Record<string, unknown>)
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'subjects');
  }

  const existingByCode = new Map(existingDocs.map((s) => [s.course_code, s]));
  const existingById = new Map(existingDocs.map((s) => [s.id, s]));

  const batch = writeBatch(db);
  let hasBatchWrites = false;
  const clampedTarget = Math.max(50, Math.min(95, defaultTargetAttendance));

  for (const course of OFFICIAL_COURSE_CATALOG) {
    const deterministicId = buildSubjectDocumentId(studentUid, course.codeSlug);
    const existing =
      existingByCode.get(course.courseCode) || existingById.get(deterministicId);

    if (!existing) {
      hasBatchWrites = true;
      batch.set(doc(db, 'subjects', deterministicId), {
        id: deterministicId,
        owner_id: studentUid,
        assigned_mentor_id: assignedMentorId || '',
        course_code: course.courseCode,
        name: course.name,
        subject_type: course.subjectType,
        target_attendance: clampedTarget,
        faculty_id: course.facultyId,
        faculty_name: course.facultyName,
        faculty_profile_photo: '',
        quiz_status: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (
      assignedMentorId &&
      existing.assigned_mentor_id !== assignedMentorId
    ) {
      hasBatchWrites = true;
      batch.update(doc(db, 'subjects', existing.id), {
        assigned_mentor_id: assignedMentorId,
        updatedAt: serverTimestamp(),
      });
    }
  }

  if (hasBatchWrites) {
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'subjects');
    }
    try {
      const q = query(
        collection(db, 'subjects'),
        where('owner_id', '==', studentUid),
        limit(20)
      );
      const snap = await getDocs(q);
      existingDocs = snap.docs.map((d) =>
        normalizeSubjectDoc(d.id, d.data() as Record<string, unknown>)
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'subjects');
    }
  }

  const orderMap = new Map(
    OFFICIAL_COURSE_CATALOG.map((c, idx) => [c.courseCode, idx])
  );
  return [...existingDocs].sort(
    (a, b) =>
      (orderMap.get(a.course_code) ?? 99) - (orderMap.get(b.course_code) ?? 99)
  );
}

/**
 * Ensures every student visible in the mentor portal has all 8 official /subjects documents
 * created cleanly using deterministic IDs so attendance, marks, and assignments can be managed immediately.
 */
export async function ensureAssignedStudentsSubjectsForMentor(
  mentorUid: string,
  assignedStudents: Array<{ id: string; attendanceTarget?: number }>
): Promise<void> {
  if (!mentorUid || assignedStudents.length === 0) return;

  let allSubjects: SubjectEntity[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'subjects'), limit(1000)));
    allSubjects = snap.docs.map((d) =>
      normalizeSubjectDoc(d.id, d.data() as Record<string, unknown>)
    );
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      try {
        const fallbackSnap = await getDocs(
          query(
            collection(db, 'subjects'),
            where('assigned_mentor_id', '==', mentorUid),
            limit(500)
          )
        );
        allSubjects = fallbackSnap.docs.map((d) =>
          normalizeSubjectDoc(d.id, d.data() as Record<string, unknown>)
        );
      } catch {
        return;
      }
    } else {
      return;
    }
  }

  for (const stu of assignedStudents) {
    let stuOwnedDocs = allSubjects.filter((s) => s.owner_id === stu.id);
    if (stuOwnedDocs.length >= OFFICIAL_COURSE_CATALOG.length) continue;

    try {
      const stuSnap = await getDocs(
        query(collection(db, 'subjects'), where('owner_id', '==', stu.id), limit(20))
      );
      stuOwnedDocs = stuSnap.docs.map((d) =>
        normalizeSubjectDoc(d.id, d.data() as Record<string, unknown>)
      );
    } catch {
      // Proceed with discovered subjects if owner-scoped list cannot run
    }

    const existingByCode = new Map(stuOwnedDocs.map((s) => [s.course_code, s]));
    const existingById = new Map(stuOwnedDocs.map((s) => [s.id, s]));
    const clampedTarget = Math.max(50, Math.min(95, stu.attendanceTarget ?? 75));

    const batch = writeBatch(db);
    let hasWrites = false;

    for (const course of OFFICIAL_COURSE_CATALOG) {
      const deterministicId = buildSubjectDocumentId(stu.id, course.codeSlug);
      const existing =
        existingByCode.get(course.courseCode) || existingById.get(deterministicId);
      if (!existing) {
        hasWrites = true;
        batch.set(doc(db, 'subjects', deterministicId), {
          id: deterministicId,
          owner_id: stu.id,
          assigned_mentor_id: mentorUid,
          course_code: course.courseCode,
          name: course.name,
          subject_type: course.subjectType,
          target_attendance: clampedTarget,
          faculty_id: course.facultyId,
          faculty_name: course.facultyName,
          faculty_profile_photo: '',
          quiz_status: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (!existing.assigned_mentor_id) {
        hasWrites = true;
        batch.update(doc(db, 'subjects', existing.id), {
          assigned_mentor_id: mentorUid,
          updatedAt: serverTimestamp(),
        });
      }
    }

    if (hasWrites) {
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'subjects');
      }
    }
  }
}

export async function fetchAcademicRecordsForStudent(ownerUid: string): Promise<{
  subjects: SubjectEntity[];
  attendance: AttendanceEntity[];
  marks: MarkEntity[];
  assignments: AssignmentEntity[];
  facultyMap: Record<string, FacultyRecord>;
}> {
  const [facultyMap, subSnap, attSnap, markSnap, asgSnap] = await Promise.all([
    fetchFacultyDirectory(),
    getDocs(
      query(collection(db, 'subjects'), where('owner_id', '==', ownerUid), limit(25))
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'subjects')),
    getDocs(
      query(collection(db, 'attendance'), where('owner_id', '==', ownerUid), limit(500))
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'attendance')),
    getDocs(
      query(collection(db, 'marks'), where('owner_id', '==', ownerUid), limit(250))
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'marks')),
    getDocs(
      query(collection(db, 'assignments'), where('owner_id', '==', ownerUid), limit(250))
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'assignments')),
  ]);

  const orderMap = new Map(
    OFFICIAL_COURSE_CATALOG.map((c, idx) => [c.courseCode, idx])
  );

  const subjects = subSnap.docs
    .map((d) => normalizeSubjectDoc(d.id, d.data() as Record<string, unknown>))
    .sort(
      (a, b) =>
        (orderMap.get(a.course_code) ?? 99) - (orderMap.get(b.course_code) ?? 99)
    );

  const attendance = attSnap.docs
    .map((d) => normalizeAttendanceDoc(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      return dateCmp !== 0 ? dateCmp : b.markedAtIso.localeCompare(a.markedAtIso);
    });

  const marks = markSnap.docs.map((d) =>
    normalizeMarkDoc(d.id, d.data() as Record<string, unknown>)
  );

  const assignments = asgSnap.docs.map((d) =>
    normalizeAssignmentDoc(d.id, d.data() as Record<string, unknown>)
  );

  return { subjects, attendance, marks, assignments, facultyMap };
}

export async function fetchAcademicRecordsForMentor(mentorUid: string): Promise<{
  subjects: SubjectEntity[];
  attendance: AttendanceEntity[];
  marks: MarkEntity[];
  assignments: AssignmentEntity[];
  facultyMap: Record<string, FacultyRecord>;
  rulesUpdateRequired: boolean;
}> {
  const facultyMap = await fetchFacultyDirectory();
  let rulesUpdateRequired = false;

  const listAllOrFallback = async (
    colName: 'subjects' | 'attendance' | 'marks' | 'assignments',
    allLimit: number,
    fallbackLimit: number
  ) => {
    try {
      return await getDocs(query(collection(db, colName), limit(allLimit)));
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        rulesUpdateRequired = true;
        return await getDocs(
          query(
            collection(db, colName),
            where('assigned_mentor_id', '==', mentorUid),
            limit(fallbackLimit)
          )
        ).catch((fallbackErr) =>
          handleFirestoreError(fallbackErr, OperationType.LIST, colName)
        );
      }
      return handleFirestoreError(err, OperationType.LIST, colName);
    }
  };

  const [subSnap, attSnap, markSnap, asgSnap] = await Promise.all([
    listAllOrFallback('subjects', 1000, 400),
    listAllOrFallback('attendance', 2000, 1000),
    listAllOrFallback('marks', 1000, 500),
    listAllOrFallback('assignments', 1000, 500),
  ]);

  const orderMap = new Map(
    OFFICIAL_COURSE_CATALOG.map((c, idx) => [c.courseCode, idx])
  );

  const subjects = subSnap.docs
    .map((d) => normalizeSubjectDoc(d.id, d.data() as Record<string, unknown>))
    .sort(
      (a, b) =>
        (orderMap.get(a.course_code) ?? 99) - (orderMap.get(b.course_code) ?? 99)
    );

  const attendance = attSnap.docs
    .map((d) => normalizeAttendanceDoc(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      return dateCmp !== 0 ? dateCmp : b.markedAtIso.localeCompare(a.markedAtIso);
    });

  const marks = markSnap.docs.map((d) =>
    normalizeMarkDoc(d.id, d.data() as Record<string, unknown>)
  );

  const assignments = asgSnap.docs.map((d) =>
    normalizeAssignmentDoc(d.id, d.data() as Record<string, unknown>)
  );

  return { subjects, attendance, marks, assignments, facultyMap, rulesUpdateRequired };
}

export async function fetchSingleSubjectDetails(
  subjectId: string,
  viewerRole: 'student' | 'mentor',
  viewerUid: string
): Promise<{
  subject: SubjectEntity | null;
  faculty: FacultyRecord | null;
  attendance: AttendanceEntity[];
  marks: MarkEntity[];
  assignments: AssignmentEntity[];
}> {
  const subjectPath = `subjects/${subjectId}`;
  let subjectSnap;
  try {
    subjectSnap = await getDoc(doc(db, 'subjects', subjectId));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, subjectPath);
  }

  if (!subjectSnap.exists()) {
    return {
      subject: null,
      faculty: null,
      attendance: [],
      marks: [],
      assignments: [],
    };
  }

  const subject = normalizeSubjectDoc(
    subjectSnap.id,
    subjectSnap.data() as Record<string, unknown>
  );
  const facultyMap = await fetchFacultyDirectory();
  const faculty = facultyMap[subject.faculty_id] || {
    id: subject.faculty_id,
    name: subject.faculty_name,
    designation:
      subject.subject_type === 'Practical' ? 'Lab & Course Faculty' : 'Course Faculty',
    department: 'GLA University',
    photoUrl: subject.faculty_profile_photo || '',
  };

  const listSubjectRecords = async (
    colName: 'attendance' | 'marks' | 'assignments',
    maxItems: number
  ) => {
    try {
      return await getDocs(
        query(
          collection(db, colName),
          where('owner_id', '==', subject.owner_id),
          limit(maxItems)
        )
      );
    } catch (err) {
      if (viewerRole === 'mentor' && isPermissionDeniedError(err)) {
        return await getDocs(
          query(
            collection(db, colName),
            where('assigned_mentor_id', '==', viewerUid),
            limit(maxItems)
          )
        ).catch((fallbackErr) =>
          handleFirestoreError(fallbackErr, OperationType.LIST, colName)
        );
      }
      return handleFirestoreError(err, OperationType.LIST, colName);
    }
  };

  const [attSnap, markSnap, asgSnap] = await Promise.all([
    listSubjectRecords('attendance', 500),
    listSubjectRecords('marks', 250),
    listSubjectRecords('assignments', 250),
  ]);

  const attendance = attSnap.docs
    .map((d) => normalizeAttendanceDoc(d.id, d.data() as Record<string, unknown>))
    .filter((r) => r.subject_id === subjectId)
    .sort((a, b) => b.date.localeCompare(a.date));

  const marks = markSnap.docs
    .map((d) => normalizeMarkDoc(d.id, d.data() as Record<string, unknown>))
    .filter((r) => r.subject_id === subjectId);

  const assignments = asgSnap.docs
    .map((d) => normalizeAssignmentDoc(d.id, d.data() as Record<string, unknown>))
    .filter((r) => r.subject_id === subjectId);

  return { subject, faculty, attendance, marks, assignments };
}

export function resolveFacultyForSubject(
  subject: SubjectEntity,
  facultyMap: Record<string, FacultyRecord>
): FacultyRecord {
  const fromCatalog = facultyMap[subject.faculty_id];
  if (fromCatalog) {
    return {
      ...fromCatalog,
      photoUrl: subject.faculty_profile_photo || fromCatalog.photoUrl || '',
    };
  }
  return {
    id: subject.faculty_id,
    name: subject.faculty_name,
    designation:
      subject.subject_type === 'Practical' ? 'Lab & Course Faculty' : 'Course Faculty',
    department: 'GLA University',
    photoUrl: subject.faculty_profile_photo || '',
  };
}

export function computeSubjectViews(
  subjects: SubjectEntity[],
  attendance: AttendanceEntity[],
  marks: MarkEntity[],
  assignments: AssignmentEntity[],
  facultyMap: Record<string, FacultyRecord>
): SubjectComputedView[] {
  return subjects.map((subject) => {
    const faculty = resolveFacultyForSubject(subject, facultyMap);
    const attendanceRecords = attendance.filter(
      (a) =>
        a.subject_id === subject.id ||
        (a.owner_id === subject.owner_id &&
          Boolean(a.courseCode) &&
          a.courseCode === subject.course_code)
    );
    const presentCount = attendanceRecords.filter((a) => a.status === 'Present').length;
    const totalAttendance = attendanceRecords.length;
    const missedCount = totalAttendance - presentCount;
    const attendancePercentage =
      totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : null;
    const targetMet =
      attendancePercentage !== null
        ? attendancePercentage >= subject.target_attendance
        : null;

    const marksRecords = marks.filter((m) => m.subject_id === subject.id);
    const totalObtainedMarks = marksRecords.reduce((sum, m) => sum + m.score, 0);
    const totalMaximumMarks = marksRecords.reduce((sum, m) => sum + m.maximum, 0);
    const marksPercentage =
      marksRecords.length > 0 && totalMaximumMarks > 0
        ? Math.round((totalObtainedMarks / totalMaximumMarks) * 100)
        : null;

    const assignmentRecords = assignments.filter((a) => a.subject_id === subject.id);
    const pendingAssignments = assignmentRecords.filter(
      (a) => !a.completed && a.kind !== 'quiz'
    );
    const completedAssignments = assignmentRecords.filter((a) => a.completed);
    const pendingQuizzes = assignmentRecords.filter(
      (a) => !a.completed && a.kind === 'quiz'
    );

    return {
      subject,
      faculty,
      attendanceRecords,
      presentCount,
      missedCount,
      totalAttendance,
      attendancePercentage,
      targetMet,
      marksRecords,
      totalObtainedMarks,
      totalMaximumMarks,
      marksPercentage,
      assignmentRecords,
      pendingAssignments,
      completedAssignments,
      pendingQuizzes,
    };
  });
}

export function isDueDateOverdue(dueAt: string): boolean {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dueAt.trim())) {
    const today = new Date().toISOString().slice(0, 10);
    return dueAt.trim() < today;
  }
  return false;
}

export function toLegacySubjectItems(views: SubjectComputedView[]): SubjectItem[] {
  return views.map((v) => ({
    id: v.subject.id,
    courseCode: v.subject.course_code,
    subjectType: v.subject.subject_type,
    facultyId: v.faculty.id,
    facultyName: v.faculty.name,
    facultyPhoto: v.faculty.photoUrl,
    targetAttendance: v.subject.target_attendance,
    quizStatus: v.subject.quiz_status,
    name: v.subject.name,
    present: v.presentCount,
    total: v.totalAttendance,
    marks: v.totalObtainedMarks,
    maxMarks: v.totalMaximumMarks,
    note: `${v.subject.course_code} · ${v.subject.subject_type} · ${v.faculty.name}`,
  }));
}

export function toLegacyAssignmentItems(
  assignments: AssignmentEntity[],
  subjects: SubjectEntity[]
): AssignmentItem[] {
  const subjectNameById = new Map(subjects.map((s) => [s.id, s.name]));
  return assignments.map((a) => {
    const status: AssignmentStatus = a.completed
      ? 'Completed'
      : isDueDateOverdue(a.due_at)
      ? 'Overdue'
      : 'Pending';
    return {
      id: a.id,
      subjectId: a.subject_id,
      title: a.title,
      subject: subjectNameById.get(a.subject_id) || 'Coursework',
      due: a.due_at,
      completed: a.completed,
      kind: a.kind,
      status,
    };
  });
}

export interface ClassAttendanceBatchEntry {
  studentId: string;
  subject: SubjectEntity;
  status: AttendanceStatus;
  note?: string;
}

export interface SubmitAttendanceBatchResult {
  createdRecords: AttendanceEntity[];
  skippedDuplicates: Array<{
    studentId: string;
    courseCode: string;
    date: string;
    session: string;
  }>;
}

/**
 * Teacher/Mentor-only batch attendance submission with duplicate prevention per
 * (studentId, courseCode/subject, date, session).
 */
export async function submitClassAttendanceBatch(input: {
  mentorUid: string;
  mentorName: string;
  date: string;
  session: string;
  defaultNote?: string;
  entries: ClassAttendanceBatchEntry[];
}): Promise<SubmitAttendanceBatchResult> {
  if (!input.mentorUid) {
    throw new Error('Only signed-in faculty mentors can submit class attendance.');
  }
  if (input.entries.length === 0) {
    return { createdRecords: [], skippedDuplicates: [] };
  }

  const cleanDate = input.date.trim().slice(0, 24) || new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
    throw new Error('Please select a valid YYYY-MM-DD attendance date.');
  }
  const cleanSession = (input.session || 'Session 1').trim().slice(0, 32) || 'Session 1';
  const cleanMentorName = (input.mentorName || 'Class Mentor').trim().slice(0, 100);

  // Query existing attendance logs across mentors to reliably catch duplicate sessions
  let existingKeys = new Set<string>();
  let existingDocIds = new Set<string>();
  try {
    let snap;
    try {
      snap = await getDocs(query(collection(db, 'attendance'), limit(2000)));
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        snap = await getDocs(
          query(
            collection(db, 'attendance'),
            where('assigned_mentor_id', '==', input.mentorUid),
            limit(1000)
          )
        );
      } else {
        throw err;
      }
    }
    for (const d of snap.docs) {
      existingDocIds.add(d.id);
      const norm = normalizeAttendanceDoc(d.id, d.data() as Record<string, unknown>);
      existingKeys.add(
        `${norm.studentId}__${norm.courseCode || norm.subjectId}__${norm.date}__${norm.session}`
      );
      existingKeys.add(
        `${norm.studentId}__${norm.subjectId}__${norm.date}__${norm.session}`
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'attendance');
  }

  const batch = writeBatch(db);
  const createdRecords: AttendanceEntity[] = [];
  const skippedDuplicates: SubmitAttendanceBatchResult['skippedDuplicates'] = [];
  const nowIso = new Date().toISOString();

  for (const entry of input.entries) {
    const courseSlug =
      OFFICIAL_COURSE_CATALOG.find((c) => c.courseCode === entry.subject.course_code)?.codeSlug ||
      entry.subject.course_code;
    const docId = buildAttendanceDocumentId(
      entry.studentId,
      courseSlug,
      cleanDate,
      cleanSession
    );
    const keyByCode = `${entry.studentId}__${entry.subject.course_code}__${cleanDate}__${cleanSession}`;
    const keyBySubId = `${entry.studentId}__${entry.subject.id}__${cleanDate}__${cleanSession}`;

    if (
      existingDocIds.has(docId) ||
      existingKeys.has(keyByCode) ||
      existingKeys.has(keyBySubId)
    ) {
      skippedDuplicates.push({
        studentId: entry.studentId,
        courseCode: entry.subject.course_code,
        date: cleanDate,
        session: cleanSession,
      });
      continue;
    }

    const cleanNote = (entry.note ?? input.defaultNote ?? '').trim().slice(0, 160);
    const present = entry.status === 'Present';

    batch.set(doc(db, 'attendance', docId), {
      id: docId,
      studentId: entry.studentId,
      subjectId: entry.subject.id,
      subject_id: entry.subject.id,
      owner_id: entry.studentId,
      courseCode: entry.subject.course_code,
      assigned_mentor_id: input.mentorUid,
      date: cleanDate,
      session: cleanSession,
      status: entry.status,
      present,
      markedBy: input.mentorUid,
      markedByName: cleanMentorName,
      markedAt: serverTimestamp(),
      note: cleanNote,
      editHistory: [],
      lastEditedBy: '',
      lastEditedByName: '',
      lastEditedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    existingDocIds.add(docId);
    existingKeys.add(keyByCode);
    existingKeys.add(keyBySubId);

    createdRecords.push({
      id: docId,
      studentId: entry.studentId,
      subjectId: entry.subject.id,
      subject_id: entry.subject.id,
      owner_id: entry.studentId,
      courseCode: entry.subject.course_code,
      assigned_mentor_id: input.mentorUid,
      date: cleanDate,
      session: cleanSession,
      status: entry.status,
      present,
      markedBy: input.mentorUid,
      markedByName: cleanMentorName,
      markedAtIso: nowIso,
      note: cleanNote,
      editHistory: [],
      lastEditedBy: '',
      lastEditedByName: '',
      lastEditedAtIso: nowIso,
    });
  }

  if (createdRecords.length > 0) {
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'attendance');
    }
  }

  return { createdRecords, skippedDuplicates };
}

/**
 * Authorized mentor-only attendance correction with append-only audit trail.
 */
export async function correctAttendanceEntry(input: {
  record: AttendanceEntity;
  nextStatus: AttendanceStatus;
  mentorUid: string;
  mentorName: string;
  reason: string;
  note?: string;
}): Promise<AttendanceEntity> {
  if (!input.mentorUid) {
    throw new Error('Only authorized faculty mentors can correct attendance records.');
  }
  if (input.record.editHistory.length >= 25) {
    throw new Error('Maximum edit history limit (25) reached for this record.');
  }

  const cleanReason =
    input.reason.trim().slice(0, 140) || 'Authorized mentor attendance correction';
  const cleanMentorName = (input.mentorName || 'Class Mentor').trim().slice(0, 100);
  const cleanNote =
    input.note !== undefined ? input.note.trim().slice(0, 160) : input.record.note;
  const editedAtIso = new Date().toISOString();

  const auditEntry: AttendanceEditEntry = {
    previousStatus: input.record.status,
    newStatus: input.nextStatus,
    editedBy: input.mentorUid,
    editedByName: cleanMentorName,
    editedAtIso,
    reason: cleanReason,
  };

  const nextHistory = [...input.record.editHistory, auditEntry];
  const nextPresent = input.nextStatus === 'Present';
  const path = `attendance/${input.record.id}`;

  let snapData: Record<string, unknown> | null = null;
  try {
    const snap = await getDoc(doc(db, 'attendance', input.record.id));
    if (!snap.exists()) {
      throw new Error('Attendance record no longer exists.');
    }
    snapData = snap.data() as Record<string, unknown>;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  const isLegacyDoc = snapData !== null && !('markedBy' in snapData);

  try {
    if (isLegacyDoc) {
      await updateDoc(doc(db, 'attendance', input.record.id), {
        studentId: input.record.owner_id,
        subjectId: input.record.subject_id,
        courseCode: input.record.courseCode || 'COURSE',
        assigned_mentor_id: input.mentorUid,
        session: input.record.session || 'Session 1',
        status: input.nextStatus,
        present: nextPresent,
        markedBy: input.mentorUid,
        markedByName: cleanMentorName,
        markedAt: snapData?.createdAt || serverTimestamp(),
        note: cleanNote,
        editHistory: nextHistory,
        lastEditedBy: input.mentorUid,
        lastEditedByName: cleanMentorName,
        lastEditedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'attendance', input.record.id), {
        status: input.nextStatus,
        present: nextPresent,
        note: cleanNote,
        editHistory: nextHistory,
        lastEditedBy: input.mentorUid,
        lastEditedByName: cleanMentorName,
        lastEditedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  return {
    ...input.record,
    status: input.nextStatus,
    present: nextPresent,
    note: cleanNote,
    editHistory: nextHistory,
    lastEditedBy: input.mentorUid,
    lastEditedByName: cleanMentorName,
    lastEditedAtIso: editedAtIso,
  };
}

export async function createMarkEntry(input: {
  subject: SubjectEntity;
  title: string;
  score: number;
  maximum: number;
  recorded_at?: string;
  mentorUid?: string;
}): Promise<MarkEntity> {
  const id = `mrk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const cleanTitle = input.title.trim().slice(0, 120) || 'Assessment';
  const maximum = Math.max(1, Math.min(1000, Number(input.maximum) || 100));
  const score = Math.max(0, Math.min(maximum, Number(input.score) || 0));
  const recorded_at =
    (input.recorded_at || new Date().toISOString().slice(0, 10)).trim().slice(0, 24);
  const assignedMentorId = (input.mentorUid || input.subject.assigned_mentor_id || '').trim();
  const path = `marks/${id}`;

  try {
    await setDoc(doc(db, 'marks', id), {
      id,
      subject_id: input.subject.id,
      owner_id: input.subject.owner_id,
      assigned_mentor_id: assignedMentorId,
      title: cleanTitle,
      score,
      maximum,
      recorded_at,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return {
    id,
    subject_id: input.subject.id,
    owner_id: input.subject.owner_id,
    assigned_mentor_id: assignedMentorId,
    title: cleanTitle,
    score,
    maximum,
    recorded_at,
  };
}

export async function updateMarkEntry(input: {
  record: MarkEntity;
  title: string;
  score: number;
  maximum: number;
  recorded_at?: string;
  mentorUid?: string;
}): Promise<MarkEntity> {
  const cleanTitle = input.title.trim().slice(0, 120) || input.record.title || 'Assessment';
  const maximum = Math.max(1, Math.min(1000, Number(input.maximum) || input.record.maximum || 100));
  const score = Math.max(0, Math.min(maximum, Number(input.score) || 0));
  const recorded_at = (
    input.recorded_at !== undefined ? input.recorded_at : input.record.recorded_at
  )
    .trim()
    .slice(0, 24);
  const assignedMentorId = (input.record.assigned_mentor_id || input.mentorUid || '').trim();
  const path = `marks/${input.record.id}`;

  try {
    await updateDoc(doc(db, 'marks', input.record.id), {
      title: cleanTitle,
      score,
      maximum,
      recorded_at,
      assigned_mentor_id: assignedMentorId,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  return {
    ...input.record,
    assigned_mentor_id: assignedMentorId,
    title: cleanTitle,
    score,
    maximum,
    recorded_at,
  };
}

export async function deleteMarkEntry(id: string): Promise<void> {
  const path = `marks/${id}`;
  try {
    await deleteDoc(doc(db, 'marks', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createAssignmentEntry(input: {
  subject: SubjectEntity;
  title: string;
  due_at: string;
  completed?: boolean;
  kind?: 'assignment' | 'quiz';
  mentorUid?: string;
}): Promise<AssignmentEntity> {
  const id = `asg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const title = input.title.trim().slice(0, 140) || 'Coursework';
  const due_at =
    input.due_at.trim().slice(0, 40) || new Date().toISOString().slice(0, 10);
  const completed = Boolean(input.completed);
  const kind = input.kind === 'quiz' ? 'quiz' : 'assignment';
  const assignedMentorId = (input.mentorUid || input.subject.assigned_mentor_id || '').trim();
  const path = `assignments/${id}`;

  try {
    await setDoc(doc(db, 'assignments', id), {
      id,
      subject_id: input.subject.id,
      owner_id: input.subject.owner_id,
      assigned_mentor_id: assignedMentorId,
      title,
      due_at,
      completed,
      kind,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return {
    id,
    subject_id: input.subject.id,
    owner_id: input.subject.owner_id,
    assigned_mentor_id: assignedMentorId,
    title,
    due_at,
    completed,
    kind,
  };
}

export async function updateAssignmentEntry(input: {
  record: AssignmentEntity;
  title: string;
  due_at: string;
  kind: 'assignment' | 'quiz';
  completed: boolean;
  mentorUid?: string;
}): Promise<AssignmentEntity> {
  const title = input.title.trim().slice(0, 140) || input.record.title || 'Coursework';
  const due_at =
    input.due_at.trim().slice(0, 40) ||
    input.record.due_at ||
    new Date().toISOString().slice(0, 10);
  const kind = input.kind === 'quiz' ? 'quiz' : 'assignment';
  const completed = Boolean(input.completed);
  const assignedMentorId = (input.record.assigned_mentor_id || input.mentorUid || '').trim();
  const path = `assignments/${input.record.id}`;

  try {
    await updateDoc(doc(db, 'assignments', input.record.id), {
      title,
      due_at,
      kind,
      completed,
      assigned_mentor_id: assignedMentorId,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  return {
    ...input.record,
    assigned_mentor_id: assignedMentorId,
    title,
    due_at,
    kind,
    completed,
  };
}

export async function toggleAssignmentEntry(
  record: AssignmentEntity,
  mentorUid?: string
): Promise<AssignmentEntity> {
  const nextCompleted = !record.completed;
  const assignedMentorId = (record.assigned_mentor_id || mentorUid || '').trim();
  const path = `assignments/${record.id}`;
  try {
    await updateDoc(doc(db, 'assignments', record.id), {
      completed: nextCompleted,
      assigned_mentor_id: assignedMentorId,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
  return { ...record, completed: nextCompleted, assigned_mentor_id: assignedMentorId };
}

export async function deleteAssignmentEntry(id: string): Promise<void> {
  const path = `assignments/${id}`;
  try {
    await deleteDoc(doc(db, 'assignments', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function updateSubjectSettings(
  subjectId: string,
  patch: { target_attendance?: number; quiz_status?: string }
): Promise<void> {
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.target_attendance === 'number') {
    cleanPatch.target_attendance = Math.max(50, Math.min(95, patch.target_attendance));
  }
  if (typeof patch.quiz_status === 'string') {
    cleanPatch.quiz_status = patch.quiz_status.trim().slice(0, 80);
  }
  const path = `subjects/${subjectId}`;
  try {
    await updateDoc(doc(db, 'subjects', subjectId), cleanPatch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
