import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { OFFICIAL_COURSE_CATALOG } from '../data/initialAcademicData';
import type {
  AssignmentEntity,
  AssignmentItem,
  AttendanceEntity,
  FacultyRecord,
  MarkEntity,
  MentorProfile,
  StudentRecord,
  SubjectEntity,
  SubjectItem,
  UserRole,
} from '../types/academic';
import {
  computeSubjectViews,
  ensureAssignedStudentsSubjectsForMentor,
  ensureStudentSubjectsEnrolled,
  fetchAcademicRecordsForMentor,
  fetchAcademicRecordsForStudent,
  toLegacyAssignmentItems,
  toLegacySubjectItems,
} from './academicRepository';
import {
  auth,
  db,
  FIREBASE_CONSTRAINTS,
  FIREBASE_PROJECT_INFO,
  handleFirestoreError,
  isPermissionDeniedError,
  OperationType,
} from './firebase';

export interface StudentRegistrationInput {
  name: string;
  rollNo: string;
  email: string;
  password: string;
  branch?: string;
  section?: string;
}

export interface MentorRegistrationInput {
  name: string;
  facultyId: string;
  email: string;
  password: string;
  department?: string;
  assignedSection?: string;
}

export function buildDefaultSubjects(): SubjectItem[] {
  return OFFICIAL_COURSE_CATALOG.map((course, idx) => {
    const isLab = course.subjectType === 'Practical';
    return {
      id: `sub-${idx + 1}`,
      courseCode: course.courseCode,
      subjectType: course.subjectType,
      facultyId: course.facultyId,
      facultyName: course.facultyName,
      facultyPhoto: '',
      targetAttendance: 75,
      quizStatus: '',
      name: course.name,
      present: 0,
      total: 0,
      marks: 0,
      maxMarks: isLab ? 50 : 100,
      note: `${course.courseCode} · ${course.subjectType} · ${course.facultyName}`,
    };
  });
}

export function normalizeStudentDoc(uid: string, raw: Record<string, unknown>): StudentRecord {
  const subjects =
    Array.isArray(raw.subjects) && raw.subjects.length > 0
      ? (raw.subjects as SubjectItem[])
      : buildDefaultSubjects();
  const assignments = Array.isArray(raw.assignments)
    ? (raw.assignments as AssignmentItem[])
    : [];
  const weeklyHours =
    Array.isArray(raw.weeklyHours) && raw.weeklyHours.length === 7
      ? raw.weeklyHours.map((h) => (typeof h === 'number' ? h : 0))
      : [0, 0, 0, 0, 0, 0, 0];

  return {
    id: uid,
    uid,
    name: typeof raw.name === 'string' ? raw.name : 'Student',
    rollNo: typeof raw.rollNo === 'string' ? raw.rollNo : '',
    email: typeof raw.email === 'string' ? raw.email : '',
    program: typeof raw.program === 'string' && raw.program ? raw.program : 'B.Tech 1st Year · GLA',
    avatarUrl: typeof raw.avatarUrl === 'string' ? raw.avatarUrl : '',
    contactNumber: typeof raw.contactNumber === 'string' ? raw.contactNumber : '',
    dateOfBirth: typeof raw.dateOfBirth === 'string' ? raw.dateOfBirth : '',
    gender: typeof raw.gender === 'string' ? raw.gender : '',
    address: typeof raw.address === 'string' ? raw.address : '',
    branch: typeof raw.branch === 'string' ? raw.branch : '',
    section: typeof raw.section === 'string' ? raw.section : 'B.Tech Sem I Cohort',
    year: typeof raw.year === 'string' && raw.year ? raw.year : '1st Year',
    semester: typeof raw.semester === 'string' && raw.semester ? raw.semester : 'Semester I',
    batch: typeof raw.batch === 'string' && raw.batch ? raw.batch : '2026',
    mentorName: typeof raw.mentorName === 'string' ? raw.mentorName : 'Assigned Class Mentor',
    assignedMentorId: typeof raw.assignedMentorId === 'string' ? raw.assignedMentorId : '',
    attendanceTarget:
      typeof raw.attendanceTarget === 'number' ? raw.attendanceTarget : 75,
    subjects,
    assignments,
    weeklyHours,
  };
}

export function normalizeMentorDoc(uid: string, raw: Record<string, unknown>): MentorProfile {
  return {
    id: uid,
    uid,
    name: typeof raw.name === 'string' ? raw.name : 'Class Mentor',
    facultyId: typeof raw.facultyId === 'string' ? raw.facultyId : '',
    email: typeof raw.email === 'string' ? raw.email : '',
    designation:
      typeof raw.designation === 'string' && raw.designation ? raw.designation : 'Class Mentor',
    avatarUrl: typeof raw.avatarUrl === 'string' ? raw.avatarUrl : '',
    contactNumber: typeof raw.contactNumber === 'string' ? raw.contactNumber : '',
    department: typeof raw.department === 'string' ? raw.department : '',
    officeRoom: typeof raw.officeRoom === 'string' ? raw.officeRoom : '',
    officeHours:
      typeof raw.officeHours === 'string' && raw.officeHours
        ? raw.officeHours
        : 'Thursday · 2:00 PM',
    specialization: typeof raw.specialization === 'string' ? raw.specialization : '',
    qualifications: typeof raw.qualifications === 'string' ? raw.qualifications : '',
    experience: typeof raw.experience === 'string' ? raw.experience : '',
    session: typeof raw.session === 'string' && raw.session ? raw.session : '2026 · Semester I',
    assignedSection:
      typeof raw.assignedSection === 'string' && raw.assignedSection
        ? raw.assignedSection
        : 'B.Tech Sem I Cohort',
    studentBatch: typeof raw.studentBatch === 'string' && raw.studentBatch ? raw.studentBatch : '2026',
  };
}

export async function resolveLoginIdentifier(
  role: UserRole,
  identifier: string
): Promise<string> {
  const trimmed = identifier.trim();
  if (trimmed.includes('@')) {
    return trimmed.toLowerCase();
  }

  const response = await fetch('/api/auth/lookup-identifier', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role, identifier: trimmed }),
  });

  const data = (await response.json()) as { email?: string; error?: string };
  if (!response.ok || !data.email) {
    throw new Error(
      data.error || 'Unable to look up that ID. Please sign in with your registered email.'
    );
  }
  return data.email.toLowerCase();
}

export function mapFirebaseAuthError(error: unknown): string {
  const projectHint = `project "${FIREBASE_PROJECT_INFO.projectId}" (database "${FIREBASE_PROJECT_INFO.databaseId}")`;
  if (error && typeof error === 'object' && 'code' in error) {
    const code = String((error as { code?: string }).code);
    const rawMsg =
      'message' in error && typeof (error as { message?: unknown }).message === 'string'
        ? (error as { message: string }).message
        : '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Invalid email or password. Please check your credentials and try again.';
      case 'auth/email-already-in-use':
        return 'An account with this email address already exists. Please sign in instead.';
      case 'auth/weak-password':
        return 'Password is too weak. Please use at least 6 characters.';
      case 'auth/invalid-email':
        return 'Please enter a valid university email address.';
      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please wait a few minutes or reset your password.';
      case 'auth/operation-not-allowed':
        return `Email/Password sign-in is not enabled yet in Firebase Console for ${projectHint}. Use "Continue with Google" below, or enable Email/Password under Authentication → Sign-in method.`;
      case 'auth/unauthorized-domain':
        return `This domain is not authorized for Firebase sign-in on ${projectHint}. Add this hostname in Firebase Console → Authentication → Settings → Authorized domains.`;
      case 'auth/popup-blocked':
        return 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
      case 'auth/popup-closed-by-user':
      case 'auth/cancelled-popup-request':
        return 'Google sign-in was closed before completion. Please try again.';
      case 'auth/network-request-failed':
        return 'Network error while connecting to Firebase Authentication. Please check your connection or disable any blockers and try again.';
      case 'auth/requires-recent-login':
        return 'For security, please sign out and sign back in before changing your password.';
      case 'permission-denied':
      case 'firestore/permission-denied':
        return `Firestore permission denied on ${projectHint}. Ensure firestore.rules are published to database "${FIREBASE_PROJECT_INFO.databaseId}".`;
      case 'not-found':
      case 'firestore/not-found':
        return `Firestore database "${FIREBASE_PROJECT_INFO.databaseId}" was not found on project "${FIREBASE_PROJECT_INFO.projectId}".`;
      default:
        if (code.startsWith('auth/')) {
          return `Firebase Authentication error (${code}). ${rawMsg || 'Please try again.'}`;
        }
        break;
    }
  }
  if (error instanceof Error) {
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        path?: string;
        operationType?: string;
      };
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.includes('Missing or insufficient permissions')) {
          return `Firestore permission denied while performing ${parsed.operationType || 'operation'} on "${parsed.path || 'database'}" in ${projectHint}. Please confirm firestore.rules are published to "${FIREBASE_PROJECT_INFO.databaseId}".`;
        }
        return parsed.error;
      }
    } catch {
      // Message is already plain text
    }
    if (error.message.includes('Missing or insufficient permissions')) {
      return `Firestore permission denied on ${projectHint}. Ensure firestore.rules are published to "${FIREBASE_PROJECT_INFO.databaseId}".`;
    }
    return error.message;
  }
  return 'Authentication failed. Please try again.';
}

export interface AuthenticatedAcademicBundle {
  role: UserRole | null;
  student: StudentRecord | null;
  mentor: MentorProfile | null;
  assignedStudents: StudentRecord[];
  subjects: SubjectEntity[];
  attendance: AttendanceEntity[];
  marks: MarkEntity[];
  assignments: AssignmentEntity[];
  facultyMap: Record<string, FacultyRecord>;
  rulesUpdateRequired?: boolean;
}

export async function fetchAuthenticatedUserProfile(
  user: User
): Promise<AuthenticatedAcademicBundle> {
  const studentPath = `students/${user.uid}`;
  let studentSnap;
  try {
    studentSnap = await getDoc(doc(db, 'students', user.uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, studentPath);
  }

  if (studentSnap.exists()) {
    const student = normalizeStudentDoc(
      user.uid,
      studentSnap.data() as Record<string, unknown>
    );

    await ensureStudentSubjectsEnrolled(
      user.uid,
      student.assignedMentorId || '',
      student.attendanceTarget ?? 75
    );
    const records = await fetchAcademicRecordsForStudent(user.uid);
    const views = computeSubjectViews(
      records.subjects,
      records.attendance,
      records.marks,
      records.assignments,
      records.facultyMap
    );

    const hydratedStudent: StudentRecord = {
      ...student,
      subjects:
        views.length > 0 ? toLegacySubjectItems(views) : student.subjects,
      assignments: toLegacyAssignmentItems(records.assignments, records.subjects),
    };

    return {
      role: 'student',
      student: hydratedStudent,
      mentor: null,
      assignedStudents: [],
      subjects: records.subjects,
      attendance: records.attendance,
      marks: records.marks,
      assignments: records.assignments,
      facultyMap: records.facultyMap,
    };
  }

  const mentorPath = `mentors/${user.uid}`;
  let mentorSnap;
  try {
    mentorSnap = await getDoc(doc(db, 'mentors', user.uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, mentorPath);
  }

  if (mentorSnap.exists()) {
    const mentor = normalizeMentorDoc(user.uid, mentorSnap.data() as Record<string, unknown>);
    let assignedStudents: StudentRecord[] = [];
    let studentsRuleFallback = false;
    try {
      const q = query(collection(db, 'students'), limit(200));
      const snap = await getDocs(q);
      assignedStudents = snap.docs
        .map((d) => normalizeStudentDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.name.localeCompare(b.name));
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        studentsRuleFallback = true;
        try {
          const fallbackQ = query(
            collection(db, 'students'),
            where('assignedMentorId', '==', user.uid),
            limit(50)
          );
          const fallbackSnap = await getDocs(fallbackQ);
          assignedStudents = fallbackSnap.docs
            .map((d) => normalizeStudentDoc(d.id, d.data() as Record<string, unknown>))
            .sort((a, b) => a.name.localeCompare(b.name));
        } catch (fallbackErr) {
          handleFirestoreError(fallbackErr, OperationType.LIST, 'students');
        }
      } else {
        handleFirestoreError(err, OperationType.LIST, 'students');
      }
    }

    await ensureAssignedStudentsSubjectsForMentor(user.uid, assignedStudents);

    const records = await fetchAcademicRecordsForMentor(user.uid);
    const hydratedStudents = assignedStudents.map((stu) => {
      const stuSubjects = records.subjects.filter((s) => s.owner_id === stu.id);
      if (stuSubjects.length === 0) return stu;
      const stuAttendance = records.attendance.filter((a) => a.owner_id === stu.id);
      const stuMarks = records.marks.filter((m) => m.owner_id === stu.id);
      const stuAssignments = records.assignments.filter((a) => a.owner_id === stu.id);
      const views = computeSubjectViews(
        stuSubjects,
        stuAttendance,
        stuMarks,
        stuAssignments,
        records.facultyMap
      );
      return {
        ...stu,
        subjects: toLegacySubjectItems(views),
        assignments: toLegacyAssignmentItems(stuAssignments, stuSubjects),
      };
    });

    return {
      role: 'mentor',
      student: null,
      mentor,
      assignedStudents: hydratedStudents,
      subjects: records.subjects,
      attendance: records.attendance,
      marks: records.marks,
      assignments: records.assignments,
      facultyMap: records.facultyMap,
      rulesUpdateRequired: studentsRuleFallback || records.rulesUpdateRequired,
    };
  }

  return {
    role: null,
    student: null,
    mentor: null,
    assignedStudents: [],
    subjects: [],
    attendance: [],
    marks: [],
    assignments: [],
    facultyMap: {},
    rulesUpdateRequired: false,
  };
}

export async function signInWithRole(
  expectedRole: UserRole,
  identifier: string,
  password: string,
  rememberMe: boolean
): Promise<User> {
  const email = await resolveLoginIdentifier(expectedRole, identifier);
  await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);

  const cred = await signInWithEmailAndPassword(auth, email, password);
  let profile: AuthenticatedAcademicBundle;
  try {
    profile = await fetchAuthenticatedUserProfile(cred.user);
  } catch (err) {
    await signOut(auth).catch(() => {});
    throw err;
  }

  if (!profile.role) {
    await signOut(auth);
    throw new Error(
      expectedRole === 'student'
        ? 'No student profile record was found for this email. Switch to "Create Account" to register as a Student.'
        : 'No mentor profile record was found for this email. Switch to "Create Account" to register as a Mentor.'
    );
  }

  if (profile.role !== expectedRole) {
    await signOut(auth);
    throw new Error(
      expectedRole === 'student'
        ? 'This account is registered as a Class Mentor. Please use the Mentor Portal to sign in.'
        : 'This account is registered as a Student. Please use the Student Portal to sign in.'
    );
  }

  return cred.user;
}

async function createStudentProfileDocument(
  user: User,
  input: {
    name: string;
    rollNo: string;
    email?: string;
    branch?: string;
    section?: string;
  },
  rollbackAuthUserOnFail: boolean
): Promise<User> {
  const name = input.name.trim().slice(0, FIREBASE_CONSTRAINTS.nameMax);
  const rollNo = input.rollNo.trim().toUpperCase().slice(0, FIREBASE_CONSTRAINTS.rollNoMax);
  const branch = (input.branch || '').trim().slice(0, 100);
  const section = (input.section || 'B.Tech Sem I Cohort').trim().slice(0, 80);
  const canonicalEmail = (user.email || input.email || '').trim();

  if (!canonicalEmail) {
    throw new Error('Your account does not have an email address associated with it.');
  }

  try {
    if (!user.displayName && name) {
      await updateProfile(user, { displayName: name });
    }
  } catch {
    // Non-fatal display name update failure
  }

  const path = `students/${user.uid}`;
  const payload = {
    uid: user.uid,
    role: 'student',
    name,
    rollNo,
    email: canonicalEmail,
    program: 'B.Tech 1st Year · GLA',
    branch,
    section,
    year: '1st Year',
    semester: 'Semester I',
    batch: '2026',
    mentorName: 'Assigned Class Mentor',
    assignedMentorId: '',
    avatarUrl: user.photoURL ? user.photoURL.slice(0, FIREBASE_CONSTRAINTS.avatarMaxLength) : '',
    contactNumber: '',
    dateOfBirth: '',
    gender: '',
    address: '',
    attendanceTarget: 75,
    subjects: buildDefaultSubjects(),
    assignments: [],
    weeklyHours: [0, 0, 0, 0, 0, 0, 0],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'students', user.uid), payload);
  } catch (err) {
    if (rollbackAuthUserOnFail) {
      await user.delete().catch(() => {});
    }
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  await ensureStudentSubjectsEnrolled(user.uid, '', 75);
  return user;
}

async function createMentorProfileDocument(
  user: User,
  input: {
    name: string;
    facultyId: string;
    email?: string;
    department?: string;
    assignedSection?: string;
  },
  rollbackAuthUserOnFail: boolean
): Promise<User> {
  const name = input.name.trim().slice(0, FIREBASE_CONSTRAINTS.nameMax);
  const facultyId = input.facultyId.trim().toUpperCase().slice(0, FIREBASE_CONSTRAINTS.facultyIdMax);
  const department = (input.department || '').trim().slice(0, FIREBASE_CONSTRAINTS.departmentMax);
  const assignedSection = (input.assignedSection || 'B.Tech Sem I Cohort').trim().slice(0, 100);
  const canonicalEmail = (user.email || input.email || '').trim();

  if (!canonicalEmail) {
    throw new Error('Your account does not have an email address associated with it.');
  }

  try {
    if (!user.displayName && name) {
      await updateProfile(user, { displayName: name });
    }
  } catch {
    // Non-fatal display name update failure
  }

  const path = `mentors/${user.uid}`;
  const payload = {
    uid: user.uid,
    role: 'mentor',
    name,
    facultyId,
    email: canonicalEmail,
    designation: 'Class Mentor',
    avatarUrl: user.photoURL ? user.photoURL.slice(0, FIREBASE_CONSTRAINTS.avatarMaxLength) : '',
    contactNumber: '',
    department,
    officeRoom: '',
    officeHours: 'Thursday · 2:00 PM',
    specialization: '',
    qualifications: '',
    experience: '',
    session: '2026 · Semester I',
    assignedSection,
    studentBatch: '2026',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'mentors', user.uid), payload);
  } catch (err) {
    if (rollbackAuthUserOnFail) {
      await user.delete().catch(() => {});
    }
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return user;
}

export async function registerStudentAccount(
  input: StudentRegistrationInput,
  rememberMe: boolean
): Promise<User> {
  const email = input.email.trim().toLowerCase().slice(0, FIREBASE_CONSTRAINTS.emailMax);
  await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);

  let user: User;
  let createdFreshAuth = false;

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, input.password);
    user = cred.user;
    createdFreshAuth = true;
    try {
      await sendEmailVerification(user);
    } catch {
      // Non-fatal verification email failure
    }
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code !== 'auth/email-already-in-use') {
      throw err;
    }

    // Recover orphaned Auth accounts created when a previous registration failed before Firestore write
    let existingCred;
    try {
      existingCred = await signInWithEmailAndPassword(auth, email, input.password);
    } catch {
      throw new Error(
        'An account with this email address already exists. Please switch to "Sign In" to access your account.'
      );
    }

    user = existingCred.user;
    const [existingStu, existingMen] = await Promise.all([
      getDoc(doc(db, 'students', user.uid)).catch((readErr) =>
        handleFirestoreError(readErr, OperationType.GET, `students/${user.uid}`)
      ),
      getDoc(doc(db, 'mentors', user.uid)).catch((readErr) =>
        handleFirestoreError(readErr, OperationType.GET, `mentors/${user.uid}`)
      ),
    ]);

    if (existingStu.exists()) {
      await signOut(auth).catch(() => {});
      throw new Error('A Student account with this email already exists. Please switch to "Sign In".');
    }
    if (existingMen.exists()) {
      await signOut(auth).catch(() => {});
      throw new Error(
        'This email is already registered as a Class Mentor. Please use the Mentor Portal to sign in.'
      );
    }
  }

  return createStudentProfileDocument(user, { ...input, email }, createdFreshAuth);
}

export async function registerMentorAccount(
  input: MentorRegistrationInput,
  rememberMe: boolean
): Promise<User> {
  const email = input.email.trim().toLowerCase().slice(0, FIREBASE_CONSTRAINTS.emailMax);
  await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);

  let user: User;
  let createdFreshAuth = false;

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, input.password);
    user = cred.user;
    createdFreshAuth = true;
    try {
      await sendEmailVerification(user);
    } catch {
      // Non-fatal verification email failure
    }
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code !== 'auth/email-already-in-use') {
      throw err;
    }

    let existingCred;
    try {
      existingCred = await signInWithEmailAndPassword(auth, email, input.password);
    } catch {
      throw new Error(
        'An account with this email address already exists. Please switch to "Sign In" to access your account.'
      );
    }

    user = existingCred.user;
    const [existingStu, existingMen] = await Promise.all([
      getDoc(doc(db, 'students', user.uid)).catch((readErr) =>
        handleFirestoreError(readErr, OperationType.GET, `students/${user.uid}`)
      ),
      getDoc(doc(db, 'mentors', user.uid)).catch((readErr) =>
        handleFirestoreError(readErr, OperationType.GET, `mentors/${user.uid}`)
      ),
    ]);

    if (existingMen.exists()) {
      await signOut(auth).catch(() => {});
      throw new Error('A Mentor account with this email already exists. Please switch to "Sign In".');
    }
    if (existingStu.exists()) {
      await signOut(auth).catch(() => {});
      throw new Error(
        'This email is already registered as a Student. Please use the Student Portal to sign in.'
      );
    }
  }

  return createMentorProfileDocument(user, { ...input, email }, createdFreshAuth);
}

export async function signInWithGoogleRole(
  expectedRole: UserRole,
  rememberMe: boolean
): Promise<{ user: User; needsProfileCompletion: boolean }> {
  await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  const cred = await signInWithPopup(auth, provider);

  let profile: AuthenticatedAcademicBundle;
  try {
    profile = await fetchAuthenticatedUserProfile(cred.user);
  } catch (err) {
    await signOut(auth).catch(() => {});
    throw err;
  }

  if (profile.role && profile.role !== expectedRole) {
    await signOut(auth);
    throw new Error(
      expectedRole === 'student'
        ? 'This Google account is registered as a Class Mentor. Please use the Mentor Portal to sign in.'
        : 'This Google account is registered as a Student. Please use the Student Portal to sign in.'
    );
  }

  return {
    user: cred.user,
    needsProfileCompletion: !profile.role,
  };
}

export async function completeGoogleStudentProfile(input: {
  name: string;
  rollNo: string;
  branch?: string;
  section?: string;
}): Promise<User> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Google sign-in session expired. Please click "Continue with Google" again.');
  }
  const existingMentor = await getDoc(doc(db, 'mentors', user.uid)).catch((err) =>
    handleFirestoreError(err, OperationType.GET, `mentors/${user.uid}`)
  );
  if (existingMentor.exists()) {
    await signOut(auth).catch(() => {});
    throw new Error('This Google account is already registered as a Class Mentor.');
  }
  return createStudentProfileDocument(user, input, false);
}

export async function completeGoogleMentorProfile(input: {
  name: string;
  facultyId: string;
  department?: string;
  assignedSection?: string;
}): Promise<User> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Google sign-in session expired. Please click "Continue with Google" again.');
  }
  const existingStudent = await getDoc(doc(db, 'students', user.uid)).catch((err) =>
    handleFirestoreError(err, OperationType.GET, `students/${user.uid}`)
  );
  if (existingStudent.exists()) {
    await signOut(auth).catch(() => {});
    throw new Error('This Google account is already registered as a Student.');
  }
  return createMentorProfileDocument(user, input, false);
}

export async function sendAccountPasswordReset(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Please enter your registered university email address first.');
  }
  await sendPasswordResetEmail(auth, cleanEmail);
}

export async function changeCurrentUserPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('No authenticated email account found.');
  }
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, newPassword);
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export async function persistStudentDocPatch(
  studentUid: string,
  patch: Record<string, unknown>
): Promise<void> {
  const path = `students/${studentUid}`;
  try {
    await updateDoc(doc(db, 'students', studentUid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function persistMentorDocPatch(
  mentorUid: string,
  patch: Record<string, unknown>
): Promise<void> {
  const path = `mentors/${mentorUid}`;
  try {
    await updateDoc(doc(db, 'mentors', mentorUid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
