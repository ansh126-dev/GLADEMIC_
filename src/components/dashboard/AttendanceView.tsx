import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Edit3,
  History,
  Info,
  Lock,
  Search,
  ShieldCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useGlademic } from '../../context/GlademicContext';
import { OFFICIAL_COURSE_CATALOG } from '../../data/initialAcademicData';
import { FIREBASE_PROJECT_INFO } from '../../lib/firebase';
import type { AttendanceEntity, AttendanceStatus } from '../../types/academic';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';
import { NoAssignedStudentState } from '../common/NoAssignedStudentState';
import { UserAvatar } from '../common/UserAvatar';

const SESSION_SLOTS = ['Session 1', 'Session 2', 'Lab Session', 'Extra Class'] as const;

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatShortTimestamp(iso: string): string {
  if (!iso) return 'Recorded';
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso.slice(0, 16);
    return dt.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso.slice(0, 16);
  }
}

function classesNeededFor75(present: number, total: number): number {
  if (total === 0) return 0;
  if ((present / total) * 100 >= 75) return 0;
  const needed = Math.ceil((0.75 * total - present) / 0.25);
  return Math.max(1, needed);
}

export function AttendanceView() {
  const {
    role,
    students,
    activeStudent,
    mentorProfile,
    subjectEntities,
    attendanceEntities,
    activeSubjectViews,
    globalSearch,
    rulesUpdateRequired,
    profileLoading,
    retryMentorSync,
    openSubjectDetails,
    submitMentorAttendanceBatch,
    correctMentorAttendanceRecord,
  } = useGlademic();

  const [mentorPortalTab, setMentorPortalTab] = useState<'cohort' | 'student-view'>('cohort');

  const activeStudentAttendance = useMemo(() => {
    if (!activeStudent) return [];
    return attendanceEntities.filter(
      (rec) => rec.owner_id === activeStudent.id || rec.studentId === activeStudent.id
    );
  }, [attendanceEntities, activeStudent]);

  if (role === 'mentor') {
    return (
      <div className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm bg-[#E5DEC9]/90 dark:bg-[#132440] border border-[#DCD5C8] dark:border-[#304563] rounded-md p-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMentorPortalTab('cohort')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-label text-label-md transition-colors ${
                mentorPortalTab === 'cohort'
                  ? 'bg-[#172D50] text-white dark:bg-[#76A9E0] dark:text-[#0B1426] font-semibold shadow-xs'
                  : 'text-[#172D50] hover:bg-[#172D50]/10 dark:text-[#DCE5F2] dark:hover:bg-[#1A3152]'
              }`}
            >
              <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
              <span>Cohort Roll-Call &amp; Logs</span>
            </button>
            <button
              type="button"
              onClick={() => setMentorPortalTab('student-view')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-label text-label-md transition-colors ${
                mentorPortalTab === 'student-view'
                  ? 'bg-[#172D50] text-white dark:bg-[#76A9E0] dark:text-[#0B1426] font-semibold shadow-xs'
                  : 'text-[#172D50] hover:bg-[#172D50]/10 dark:text-[#DCE5F2] dark:hover:bg-[#1A3152]'
              }`}
            >
              <CalendarCheck className="w-4 h-4" aria-hidden="true" />
              <span>
                Student Portal View
                {activeStudent ? ` · ${activeStudent.name}` : ''}
              </span>
            </button>
          </div>
          {mentorPortalTab === 'student-view' && activeStudent && (
            <span className="font-label text-label-sm text-[#667386] dark:text-[#BAC8D9] px-2">
              Viewing exact Student Attendance screen for {activeStudent.rollNo}
            </span>
          )}
        </div>

        {mentorPortalTab === 'cohort' ? (
          <MentorAttendancePortal
            students={students}
            mentorUid={mentorProfile?.id || ''}
            subjectEntities={subjectEntities}
            attendanceEntities={attendanceEntities}
            globalSearch={globalSearch}
            rulesUpdateRequired={rulesUpdateRequired}
            profileLoading={profileLoading}
            retryMentorSync={retryMentorSync}
            submitMentorAttendanceBatch={submitMentorAttendanceBatch}
            correctMentorAttendanceRecord={correctMentorAttendanceRecord}
          />
        ) : !activeStudent ? (
          <NoAssignedStudentState />
        ) : (
          <StudentAttendancePortal
            activeSubjectViews={activeSubjectViews}
            attendanceEntities={activeStudentAttendance}
            globalSearch={globalSearch}
            openSubjectDetails={openSubjectDetails}
            studentName={activeStudent.name}
            isMentorInspecting
          />
        )}
      </div>
    );
  }

  return (
    <StudentAttendancePortal
      activeSubjectViews={activeSubjectViews}
      attendanceEntities={attendanceEntities}
      globalSearch={globalSearch}
      openSubjectDetails={openSubjectDetails}
    />
  );
}

interface MentorPortalProps {
  students: ReturnType<typeof useGlademic>['students'];
  mentorUid: string;
  subjectEntities: ReturnType<typeof useGlademic>['subjectEntities'];
  attendanceEntities: AttendanceEntity[];
  globalSearch: string;
  rulesUpdateRequired: boolean;
  profileLoading: boolean;
  retryMentorSync: () => Promise<void>;
  submitMentorAttendanceBatch: ReturnType<typeof useGlademic>['submitMentorAttendanceBatch'];
  correctMentorAttendanceRecord: ReturnType<typeof useGlademic>['correctMentorAttendanceRecord'];
}

function MentorAttendancePortal({
  students,
  mentorUid,
  subjectEntities,
  attendanceEntities,
  globalSearch,
  rulesUpdateRequired,
  profileLoading,
  retryMentorSync,
  submitMentorAttendanceBatch,
  correctMentorAttendanceRecord,
}: MentorPortalProps) {
  const [selectedCourseCode, setSelectedCourseCode] = useState<string>(
    OFFICIAL_COURSE_CATALOG[0].courseCode
  );
  const [attendanceDate, setAttendanceDate] = useState<string>(() => getTodayIso());
  const [sessionSlot, setSessionSlot] = useState<string>('Session 1');
  const [topicNote, setTopicNote] = useState<string>('');
  const [rosterSearch, setRosterSearch] = useState<string>('');
  const [draftStatuses, setDraftStatuses] = useState<Record<string, AttendanceStatus>>({});

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState('');
  const [errorBanner, setErrorBanner] = useState('');

  // History filters & editing state
  const [historyCourseFilter, setHistoryCourseFilter] = useState<string>('ALL');
  const [historyStudentFilter, setHistoryStudentFilter] = useState<string>('ALL');
  const [historyDateFilter, setHistoryDateFilter] = useState<string>('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState<'ALL' | AttendanceStatus>('ALL');

  const [editingRecord, setEditingRecord] = useState<AttendanceEntity | null>(null);
  const [editNextStatus, setEditNextStatus] = useState<AttendanceStatus>('Present');
  const [editReason, setEditReason] = useState<string>('');
  const [editNote, setEditNote] = useState<string>('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Record<string, boolean>>({});

  const selectedCourse = useMemo(
    () =>
      OFFICIAL_COURSE_CATALOG.find((c) => c.courseCode === selectedCourseCode) ||
      OFFICIAL_COURSE_CATALOG[0],
    [selectedCourseCode]
  );

  const studentMap = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
  );

  const subjectNameByCourseCode = useMemo(
    () => new Map(OFFICIAL_COURSE_CATALOG.map((c) => [c.courseCode, c.name])),
    []
  );

  const getCourseCodeForRecord = (rec: AttendanceEntity): string => {
    if (rec.courseCode) return rec.courseCode;
    const sub = subjectEntities.find((s) => s.id === rec.subject_id);
    return sub?.course_code || '';
  };

  // Records already saved for selected (course, date, session) — enforces duplicate lock
  const existingForCurrentSlot = useMemo(() => {
    const map = new Map<string, AttendanceEntity>();
    for (const rec of attendanceEntities) {
      const code = getCourseCodeForRecord(rec);
      if (
        code === selectedCourseCode &&
        rec.date === attendanceDate &&
        rec.session === sessionSlot
      ) {
        map.set(rec.studentId || rec.owner_id, rec);
      }
    }
    return map;
  }, [attendanceEntities, selectedCourseCode, attendanceDate, sessionSlot, subjectEntities]);

  const filteredRoster = useMemo(() => {
    const q = (rosterSearch || globalSearch).trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        (s.section || '').toLowerCase().includes(q)
    );
  }, [students, rosterSearch, globalSearch]);

  const pendingRosterStudents = useMemo(
    () => students.filter((s) => !existingForCurrentSlot.has(s.id)),
    [students, existingForCurrentSlot]
  );

  const getStudentDraftStatus = (studentId: string): AttendanceStatus =>
    draftStatuses[studentId] || 'Present';

  const handleBulkSelect = (status: AttendanceStatus) => {
    const next: Record<string, AttendanceStatus> = { ...draftStatuses };
    for (const stu of pendingRosterStudents) {
      next[stu.id] = status;
    }
    setDraftStatuses(next);
  };

  const pendingCounts = useMemo(() => {
    let present = 0;
    let absent = 0;
    for (const stu of pendingRosterStudents) {
      if (getStudentDraftStatus(stu.id) === 'Present') present += 1;
      else absent += 1;
    }
    return {
      present,
      absent,
      total: pendingRosterStudents.length,
      alreadySubmitted: students.length - pendingRosterStudents.length,
    };
  }, [pendingRosterStudents, draftStatuses, students.length]);

  const cohortStats = useMemo(() => {
    const conductedForCourse = attendanceEntities.filter(
      (a) => getCourseCodeForRecord(a) === selectedCourseCode
    );
    const totalAll = attendanceEntities.length;
    const presentAll = attendanceEntities.filter((a) => a.status === 'Present').length;
    const overallPct = totalAll > 0 ? Math.round((presentAll / totalAll) * 100) : null;
    const todaySessions = new Set(
      attendanceEntities
        .filter((a) => a.date === attendanceDate)
        .map((a) => `${getCourseCodeForRecord(a)}__${a.session}`)
    ).size;

    return {
      studentCount: students.length,
      conductedForCourse: conductedForCourse.length,
      overallPct,
      todaySessions,
    };
  }, [attendanceEntities, selectedCourseCode, attendanceDate, students.length, subjectEntities]);

  const handleConfirmSubmit = async () => {
    setErrorBanner('');
    setFeedbackBanner('');
    setSubmitting(true);
    try {
      const entries = pendingRosterStudents.map((stu) => ({
        studentId: stu.id,
        status: getStudentDraftStatus(stu.id),
      }));

      const result = await submitMentorAttendanceBatch({
        courseCode: selectedCourseCode,
        date: attendanceDate,
        session: sessionSlot,
        defaultNote: topicNote,
        entries,
      });

      setConfirmOpen(false);
      if (result.createdRecords.length > 0 && result.skippedDuplicates.length > 0) {
        setFeedbackBanner(
          `Saved attendance for ${result.createdRecords.length} student(s) (${selectedCourseCode} · ${attendanceDate} · ${sessionSlot}). Skipped ${result.skippedDuplicates.length} duplicate entry(s).`
        );
      } else if (result.createdRecords.length > 0) {
        setFeedbackBanner(
          `Attendance successfully submitted for ${result.createdRecords.length} student(s) in ${selectedCourseCode} (${attendanceDate} · ${sessionSlot}).`
        );
      } else {
        setFeedbackBanner(
          `All selected students already have submitted attendance for ${selectedCourseCode} on ${attendanceDate} (${sessionSlot}). Use Edit History below for authorized corrections.`
        );
      }
      setTopicNote('');
    } catch (err) {
      setConfirmOpen(false);
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to submit class attendance.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (rec: AttendanceEntity) => {
    setEditingRecord(rec);
    setEditNextStatus(rec.status === 'Present' ? 'Absent' : 'Present');
    setEditReason('');
    setEditNote(rec.note);
    setErrorBanner('');
  };

  const handleSaveCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;
    if (!editReason.trim()) {
      setErrorBanner('Please enter a brief reason for correcting this attendance record.');
      return;
    }
    setSavingEdit(true);
    setErrorBanner('');
    setFeedbackBanner('');
    try {
      await correctMentorAttendanceRecord({
        record: editingRecord,
        nextStatus: editNextStatus,
        reason: editReason.trim(),
        note: editNote,
      });
      const stu = studentMap.get(editingRecord.studentId || editingRecord.owner_id);
      setFeedbackBanner(
        `Corrected attendance for ${stu?.name || 'student'} (${getCourseCodeForRecord(
          editingRecord
        )} · ${editingRecord.date}) to ${editNextStatus}. Edit history recorded.`
      );
      setEditingRecord(null);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to save attendance correction.'
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const filteredHistory = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return attendanceEntities.filter((rec) => {
      const code = getCourseCodeForRecord(rec);
      const stu = studentMap.get(rec.studentId || rec.owner_id);
      if (historyCourseFilter !== 'ALL' && code !== historyCourseFilter) return false;
      if (
        historyStudentFilter !== 'ALL' &&
        (rec.studentId || rec.owner_id) !== historyStudentFilter
      ) {
        return false;
      }
      if (historyDateFilter && rec.date !== historyDateFilter) return false;
      if (historyStatusFilter !== 'ALL' && rec.status !== historyStatusFilter) {
        return false;
      }
      if (!q) return true;
      const subName = subjectNameByCourseCode.get(code) || '';
      return (
        code.toLowerCase().includes(q) ||
        subName.toLowerCase().includes(q) ||
        (stu?.name || '').toLowerCase().includes(q) ||
        (stu?.rollNo || '').toLowerCase().includes(q) ||
        rec.note.toLowerCase().includes(q)
      );
    });
  }, [
    attendanceEntities,
    historyCourseFilter,
    historyStudentFilter,
    historyDateFilter,
    historyStatusFilter,
    globalSearch,
    studentMap,
    subjectNameByCourseCode,
    subjectEntities,
  ]);

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-[#172D50] dark:text-[#F2F5FA]">
            Mentor Attendance Management
          </h1>
          <p className="font-body text-body-md text-[#667386] dark:text-[#BAC8D9]">
            Select subject, date, and session to mark student attendance or audit previously submitted logs
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#24466F] text-white border border-[#7CA9DB]/40 dark:bg-[#1A3152] dark:text-[#A6C8EF] dark:border-[#304563] font-label text-label-sm self-start md:self-auto">
          <ShieldCheck className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
          <span>Teacher-Controlled Authority</span>
        </span>
      </section>

      {/* Summary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch">
        <article className="glademic-card glademic-card-primary h-full border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-2">
          <CardAmbientBackdrop variant={0} />
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9]">
              Enrolled Cohort
            </span>
            <Users className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
          </div>
          <div>
            <p className="font-headline text-display-lg text-white dark:text-[#F2F5FA] tabular-nums">
              {cohortStats.studentCount}
            </p>
            <p className="font-body text-xs text-[#A9C6E5] dark:text-[#9CB3CF]">
              Assigned students in cohort
            </p>
          </div>
        </article>

        <article className="glademic-card glademic-card-secondary h-full border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-2">
          <CardAmbientBackdrop variant={1} />
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9]">
              Cohort Avg Attendance
            </span>
            <CalendarCheck className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
          </div>
          <div>
            <p className="font-headline text-display-lg text-white dark:text-[#F2F5FA] tabular-nums">
              {cohortStats.overallPct !== null ? `${cohortStats.overallPct}%` : '—'}
            </p>
            <p className="font-body text-xs text-[#A9C6E5] dark:text-[#9CB3CF]">
              {cohortStats.overallPct !== null
                ? 'Across conducted classes'
                : 'No attendance marked yet'}
            </p>
          </div>
        </article>

        <article className="glademic-card glademic-card-primary h-full border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-2">
          <CardAmbientBackdrop variant={2} />
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9]">
              {selectedCourse.courseCode} Entries
            </span>
            <ClipboardCheck className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
          </div>
          <div>
            <p className="font-headline text-display-lg text-white dark:text-[#F2F5FA] tabular-nums">
              {cohortStats.conductedForCourse}
            </p>
            <p className="font-body text-xs text-[#A9C6E5] dark:text-[#9CB3CF] truncate">
              {selectedCourse.name}
            </p>
          </div>
        </article>

        <article className="glademic-card glademic-card-secondary h-full border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-2">
          <CardAmbientBackdrop variant={3} />
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9]">
              Sessions on {attendanceDate}
            </span>
            <Clock className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
          </div>
          <div>
            <p className="font-headline text-display-lg text-white dark:text-[#F2F5FA] tabular-nums">
              {cohortStats.todaySessions}
            </p>
            <p className="font-body text-xs text-[#A9C6E5] dark:text-[#9CB3CF]">
              Slot batches submitted
            </p>
          </div>
        </article>
      </section>

      {/* Banners */}
      {errorBanner && (
        <div
          role="alert"
          className="p-gutter-sm rounded-md bg-[#C65353]/90 text-white border border-[#FFB4B4]/40 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <p className="font-body text-body-sm">{errorBanner}</p>
          </div>
          <button
            type="button"
            onClick={() => setErrorBanner('')}
            className="font-label text-label-sm hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {feedbackBanner && (
        <div
          role="status"
          className="p-gutter-sm rounded-md bg-[#24466F] text-white border border-[#A9C6E5]/40 dark:bg-[#1A3152] dark:text-[#A6C8EF] dark:border-[#76A9E0]/35 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
            <p className="font-body text-body-sm">{feedbackBanner}</p>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner('')}
            className="font-label text-label-sm hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Attendance Marking Control Workspace */}
      <section className="glademic-card glademic-card-primary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <CardAmbientBackdrop variant={4} />
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-gutter-sm border-b border-[#A9C6E5]/25 dark:border-[#304563]">
          <div>
            <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
              Mark Class Attendance
            </h2>
            <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              Duplicate prevention is enforced per student, subject, date, and session slot
            </p>
          </div>
          <span className="font-mono text-xs text-[#A9C6E5] dark:text-[#76A9E0]">
            {selectedCourse.courseCode} · {selectedCourse.subjectType} · {selectedCourse.facultyName}
          </span>
        </header>

        {/* Selection Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-5">
            <label
              htmlFor="mentor-att-subject"
              className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1"
            >
              Subject (All 8 Official Courses)
            </label>
            <select
              id="mentor-att-subject"
              value={selectedCourseCode}
              onChange={(e) => setSelectedCourseCode(e.target.value)}
              className="w-full rounded border glademic-card-input px-3 py-2 font-body text-body-sm"
            >
              {OFFICIAL_COURSE_CATALOG.map((course) => (
                <option
                  key={course.courseCode}
                  value={course.courseCode}
                  className="bg-[#193558] dark:bg-white dark:text-[#172D50]"
                >
                  {course.courseCode} — {course.name} ({course.subjectType})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="mentor-att-date"
              className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1"
            >
              Attendance Date
            </label>
            <input
              id="mentor-att-date"
              type="date"
              value={attendanceDate}
              onChange={(e) => setAttendanceDate(e.target.value)}
              className="w-full rounded border glademic-card-input px-3 py-2 font-body text-body-sm"
            />
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="mentor-att-session"
              className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1"
            >
              Class Session
            </label>
            <select
              id="mentor-att-session"
              value={sessionSlot}
              onChange={(e) => setSessionSlot(e.target.value)}
              className="w-full rounded border glademic-card-input px-3 py-2 font-body text-body-sm"
            >
              {SESSION_SLOTS.map((slot) => (
                <option
                  key={slot}
                  value={slot}
                  className="bg-[#193558] dark:bg-white dark:text-[#172D50]"
                >
                  {slot}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="mentor-att-note"
              className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1"
            >
              Lecture Topic / Note
            </label>
            <input
              id="mentor-att-note"
              type="text"
              maxLength={160}
              value={topicNote}
              onChange={(e) => setTopicNote(e.target.value)}
              placeholder="Optional topic covered"
              className="w-full rounded border glademic-card-input px-3 py-2 font-body text-body-sm"
            />
          </div>
        </div>

        {/* Enrolled Student Roster */}
        {students.length === 0 ? (
          <div className="p-gutter-lg rounded glademic-card-nested border border-dashed flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-title text-title-md text-white dark:text-[#F2F5FA]">
                  {rulesUpdateRequired
                    ? 'Student roster blocked by live Firestore rules'
                    : 'No students registered via the Student Portal yet'}
                </p>
                <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9] mt-1">
                  {rulesUpdateRequired
                    ? `Publish the updated firestore.rules to database ${FIREBASE_PROJECT_INFO.databaseId} in Firebase Console (project ${FIREBASE_PROJECT_INFO.projectId}) so unassigned Student Portal accounts become visible here.`
                    : 'Every student who registers or logs in through the Student Portal will automatically appear in this roster across all 8 subjects.'}
                </p>
              </div>
            </div>
            {rulesUpdateRequired && (
              <button
                type="button"
                disabled={profileLoading}
                onClick={() => void retryMentorSync()}
                className="px-3.5 py-2 rounded bg-[#F2C97D] hover:bg-[#F7D794] text-[#172D50] font-label text-label-sm font-semibold shrink-0 disabled:opacity-60"
              >
                {profileLoading ? 'Checking...' : 'Retry Sync'}
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Search & Select-All Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="relative flex-1 max-w-sm">
                <Search
                  className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  placeholder="Filter enrolled students..."
                  aria-label="Filter enrolled students"
                  className="w-full pl-9 pr-3 py-1.5 rounded border glademic-card-input font-body text-body-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={pendingRosterStudents.length === 0}
                  onClick={() => handleBulkSelect('Present')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#7CA9DB]/25 hover:bg-[#7CA9DB]/40 text-white border border-[#A9C6E5]/45 dark:bg-[#E6F0FA] dark:hover:bg-[#D5E6F7] dark:text-[#172D50] dark:border-[#7CA9DB]/50 font-label text-label-sm font-medium transition-colors disabled:opacity-45"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mark All Present</span>
                </button>
                <button
                  type="button"
                  disabled={pendingRosterStudents.length === 0}
                  onClick={() => handleBulkSelect('Absent')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#C65353]/30 hover:bg-[#C65353]/45 text-white border border-[#FFB4B4]/40 dark:bg-[#FEE2E2] dark:hover:bg-[#FECACA] dark:text-[#991B1B] dark:border-[#F87171]/50 font-label text-label-sm font-medium transition-colors disabled:opacity-45"
                >
                  <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mark All Absent</span>
                </button>
              </div>
            </div>

            {/* Student Rows */}
            <div className="divide-y divide-[#A9C6E5]/20 dark:divide-[#304563] border border-[#A9C6E5]/20 dark:border-[#304563] rounded-md overflow-hidden">
              {filteredRoster.map((stu) => {
                const existingRec = existingForCurrentSlot.get(stu.id);
                const draftStatus = getStudentDraftStatus(stu.id);
                const courseSummary = stu.subjects.find(
                  (sub) => sub.courseCode === selectedCourseCode
                );
                const attTotal = courseSummary?.total ?? 0;
                const attPresent = courseSummary?.present ?? 0;
                const attPct = attTotal > 0 ? Math.round((attPresent / attTotal) * 100) : null;

                return (
                  <div
                    key={stu.id}
                    className="p-gutter-sm sm:px-gutter-md bg-[#172D50]/25 dark:bg-[#DCE5F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar src={stu.avatarUrl} name={stu.name} sizeClass="w-9 h-9 text-xs" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-title text-title-sm text-white dark:text-[#F2F5FA] truncate">
                            {stu.name}
                          </p>
                          <span className="font-mono text-xs text-[#A9C6E5] dark:text-[#76A9E0]">
                            {stu.rollNo}
                          </span>
                          {attPct !== null && attPct < 75 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#C65353]/85 text-white text-[11px] font-label">
                              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                              {attPct}% (&lt;75%)
                            </span>
                          )}
                        </div>
                        <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9] tabular-nums">
                          {stu.section || 'B.Tech Cohort'} ·{' '}
                          {attPct !== null
                            ? `${selectedCourseCode}: ${attPct}% (${attPresent}/${attTotal})`
                            : `${selectedCourseCode}: No classes recorded yet`}
                        </p>
                      </div>
                    </div>

                    {existingRec ? (
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-sm font-semibold ${
                            existingRec.status === 'Present'
                              ? 'bg-[#7CA9DB]/25 text-[#A9C6E5] border border-[#A9C6E5]/40 dark:bg-[#E6F0FA] dark:text-[#172D50] dark:border-[#7CA9DB]/50'
                              : 'bg-[#C65353]/85 text-white border border-[#FFB4B4]/40'
                          }`}
                        >
                          <Lock className="w-3 h-3" aria-hidden="true" />
                          <span>Submitted: {existingRec.status}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => openEditModal(existingRec)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded glademic-card-nested border font-label text-label-sm text-white dark:text-[#172D50] hover:bg-[#365F8B] dark:hover:bg-[#E2ECF7] transition-colors"
                        >
                          <Edit3 className="w-3 h-3" aria-hidden="true" />
                          <span>Correct</span>
                        </button>
                      </div>
                    ) : (
                      <div
                        role="group"
                        aria-label={`Attendance status for ${stu.name}`}
                        className="inline-flex items-center gap-1.5 shrink-0"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setDraftStatuses((prev) => ({ ...prev, [stu.id]: 'Present' }))
                          }
                          aria-pressed={draftStatus === 'Present'}
                          className={`px-3.5 py-1.5 rounded font-label text-label-sm font-semibold transition-colors ${
                            draftStatus === 'Present'
                              ? 'bg-[#7CA9DB] text-[#172D50] dark:bg-[#172D50] dark:text-white shadow-xs'
                              : 'glademic-card-nested border text-[#DCE5F2] dark:text-[#475569] hover:text-white dark:hover:text-[#172D50]'
                          }`}
                        >
                          Present
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftStatuses((prev) => ({ ...prev, [stu.id]: 'Absent' }))
                          }
                          aria-pressed={draftStatus === 'Absent'}
                          className={`px-3.5 py-1.5 rounded font-label text-label-sm font-semibold transition-colors ${
                            draftStatus === 'Absent'
                              ? 'bg-[#C65353] text-white dark:text-white border border-[#FFB4B4]/50 shadow-xs'
                              : 'glademic-card-nested border text-[#DCE5F2] dark:text-[#475569] hover:text-white dark:hover:text-[#172D50]'
                          }`}
                        >
                          Absent
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Submit Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9] tabular-nums">
                {pendingCounts.total > 0 ? (
                  <>
                    Ready to submit for <strong>{pendingCounts.total}</strong> student(s):{' '}
                    <span className="text-[#A9C6E5] dark:text-[#A6C8EF] font-medium">
                      {pendingCounts.present} Present
                    </span>{' '}
                    ·{' '}
                    <span className="text-[#FFB4B4] dark:text-[#FCA5A5] font-medium">
                      {pendingCounts.absent} Absent
                    </span>
                    {pendingCounts.alreadySubmitted > 0
                      ? ` (${pendingCounts.alreadySubmitted} already submitted for this slot)`
                      : ''}
                  </>
                ) : (
                  `All ${students.length} enrolled student(s) already have attendance submitted for ${selectedCourseCode} (${attendanceDate} · ${sessionSlot}).`
                )}
              </p>

              <button
                type="button"
                disabled={pendingCounts.total === 0 || submitting}
                onClick={() => {
                  setErrorBanner('');
                  setConfirmOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-[#A9C6E5] hover:bg-white dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-md font-semibold transition-colors disabled:opacity-45 shrink-0"
              >
                <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                <span>Submit Attendance</span>
              </button>
            </div>
          </>
        )}
      </section>

      {/* Submitted Attendance Records & Audit History */}
      <section className="glademic-card glademic-card-secondary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <CardAmbientBackdrop variant={5} />
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-gutter-sm border-b border-[#A9C6E5]/25 dark:border-[#304563]">
          <div>
            <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
              Submitted Attendance Records &amp; Edit History
            </h2>
            <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              Authorized corrections maintain an immutable audit trail of every status change
            </p>
          </div>
          <span className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF] tabular-nums">
            {filteredHistory.length} record(s)
          </span>
        </header>

        {/* History Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <select
            aria-label="Filter logs by subject"
            value={historyCourseFilter}
            onChange={(e) => setHistoryCourseFilter(e.target.value)}
            className="rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm"
          >
            <option value="ALL" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">
              All 8 Subjects
            </option>
            {OFFICIAL_COURSE_CATALOG.map((c) => (
              <option
                key={c.courseCode}
                value={c.courseCode}
                className="bg-[#193558] dark:bg-white dark:text-[#172D50]"
              >
                {c.courseCode} — {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter logs by student"
            value={historyStudentFilter}
            onChange={(e) => setHistoryStudentFilter(e.target.value)}
            className="rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm"
          >
            <option value="ALL" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">
              All Enrolled Students
            </option>
            {students.map((s) => (
              <option
                key={s.id}
                value={s.id}
                className="bg-[#193558] dark:bg-white dark:text-[#172D50]"
              >
                {s.name} ({s.rollNo})
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label="Filter logs by date"
            value={historyDateFilter}
            onChange={(e) => setHistoryDateFilter(e.target.value)}
            className="rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm"
          />

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter logs by status"
              value={historyStatusFilter}
              onChange={(e) =>
                setHistoryStatusFilter(e.target.value as 'ALL' | AttendanceStatus)
              }
              className="flex-1 rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm"
            >
              <option value="ALL" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">
                All Statuses
              </option>
              <option value="Present" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">
                Present
              </option>
              <option value="Absent" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">
                Absent
              </option>
            </select>
            {(historyCourseFilter !== 'ALL' ||
              historyStudentFilter !== 'ALL' ||
              historyDateFilter ||
              historyStatusFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setHistoryCourseFilter('ALL');
                  setHistoryStudentFilter('ALL');
                  setHistoryDateFilter('');
                  setHistoryStatusFilter('ALL');
                }}
                className="px-2.5 py-1.5 rounded glademic-card-nested border font-label text-label-sm text-white dark:text-[#172D50] hover:bg-[#172D50]/70 dark:hover:bg-[#E2ECF7]"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="p-gutter-lg rounded glademic-card-nested border border-dashed text-center">
            <p className="font-title text-title-md text-white dark:text-[#F2F5FA]">
              No submitted attendance logs match these filters
            </p>
            <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9] mt-1">
              Submit class attendance above to inspect records and correction trails here.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5 max-h-[540px] overflow-y-auto pr-1">
            {filteredHistory.map((rec) => {
              const code = getCourseCodeForRecord(rec);
              const subName = subjectNameByCourseCode.get(code) || 'Subject';
              const stu = studentMap.get(rec.studentId || rec.owner_id);
              const isExpanded = Boolean(expandedHistoryIds[rec.id]);

              return (
                <article
                  key={rec.id}
                  className="p-gutter-sm rounded glademic-card-nested border flex flex-col gap-2"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-[#A9C6E5] dark:text-[#76A9E0]">
                          {rec.date} · {rec.session}
                        </span>
                        <span className="font-mono text-xs font-semibold text-white">
                          {code}
                        </span>
                        <span className="font-title text-title-sm text-white dark:text-[#F2F5FA] truncate">
                          {subName}
                        </span>
                      </div>
                      <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9]">
                        Student: <strong className="text-white">{stu?.name || rec.studentId}</strong>
                        {stu?.rollNo ? ` (${stu.rollNo})` : ''} · Marked by {rec.markedByName}
                        {rec.note ? ` · Note: ${rec.note}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-label-sm font-semibold ${
                          rec.status === 'Present'
                            ? 'bg-[#7CA9DB]/25 text-[#A9C6E5] border border-[#A9C6E5]/40 dark:bg-[#E6F0FA] dark:text-[#172D50] dark:border-[#7CA9DB]/50'
                            : 'bg-[#C65353]/85 text-white border border-[#FFB4B4]/40'
                        }`}
                      >
                        {rec.status}
                      </span>

                      {rec.editHistory.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedHistoryIds((prev) => ({
                              ...prev,
                              [rec.id]: !prev[rec.id],
                            }))
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#D69A38]/25 text-[#F7D794] border border-[#F2C97D]/40 dark:bg-[#FEF3C7] dark:text-[#92400E] dark:border-[#F59E0B]/40 font-label text-label-sm hover:bg-[#D69A38]/35 dark:hover:bg-[#FDE68A] transition-colors"
                        >
                          <History className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {rec.editHistory.length} Edit{rec.editHistory.length > 1 ? 's' : ''}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openEditModal(rec)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#A9C6E5] hover:bg-white dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-sm font-semibold transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Correct</span>
                      </button>
                    </div>
                  </div>

                  {isExpanded && rec.editHistory.length > 0 && (
                    <div className="mt-1 pt-2 border-t border-[#A9C6E5]/20 dark:border-[#304563] flex flex-col gap-1.5">
                      <p className="font-label text-label-sm text-[#F2C97D]">
                        Audit Correction Trail
                      </p>
                      {rec.editHistory.map((ev, idx) => (
                        <div
                          key={`${rec.id}-hist-${idx}`}
                          className="text-xs font-body text-[#DCE5F2] dark:text-[#BAC8D9] flex flex-wrap items-center justify-between gap-2 bg-[#172D50]/35 dark:bg-[#E8F0FA] px-2.5 py-1.5 rounded"
                        >
                          <span>
                            Changed <strong>{ev.previousStatus}</strong> →{' '}
                            <strong>{ev.newStatus}</strong> by {ev.editedByName} · Reason:{' '}
                            <em className="text-white">{ev.reason}</em>
                          </span>
                          <span className="font-mono text-[11px] text-[#A9C6E5]">
                            {formatShortTimestamp(ev.editedAtIso)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Pre-Submit Confirmation Modal */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-att-title"
          className="fixed inset-0 z-50 bg-[#0B1426]/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md glademic-card glademic-card-primary border rounded-md p-gutter-lg shadow-2xl flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="confirm-att-title"
                  className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]"
                >
                  Confirm Attendance Submission
                </h3>
                <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9] mt-1">
                  Please verify session details before saving to Firestore.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                aria-label="Close confirmation dialog"
                className="text-[#DCE5F2] hover:text-white"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-gutter-sm rounded glademic-card-nested border flex flex-col gap-1.5 text-sm">
              <p className="text-white font-title text-title-sm">
                {selectedCourse.courseCode} — {selectedCourse.name}
              </p>
              <p className="text-[#DCE5F2] font-body text-xs">
                Date: <strong className="text-white">{attendanceDate}</strong> · Slot:{' '}
                <strong className="text-white">{sessionSlot}</strong>
              </p>
              {topicNote.trim() && (
                <p className="text-[#DCE5F2] font-body text-xs">
                  Topic: <strong className="text-white">{topicNote.trim()}</strong>
                </p>
              )}
              <div className="flex items-center gap-3 pt-1 font-label text-label-sm">
                <span className="text-[#A9C6E5]">
                  Present: <strong>{pendingCounts.present}</strong>
                </span>
                <span className="text-[#FFB4B4]">
                  Absent: <strong>{pendingCounts.absent}</strong>
                </span>
                <span className="text-[#DCE5F2]">
                  Total: <strong>{pendingCounts.total}</strong>
                </span>
              </div>
            </div>

            <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9]">
              Once submitted, students&apos; dashboards will update automatically in real time. Duplicate records for this slot are blocked, and future adjustments require a logged correction reason.
            </p>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmOpen(false)}
                className="px-4 py-2 rounded glademic-card-nested border text-white dark:text-[#172D50] font-label text-label-sm hover:bg-[#365F8B] dark:hover:bg-[#E2ECF7]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConfirmSubmit()}
                className="px-4 py-2 rounded bg-[#A9C6E5] hover:bg-white dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-sm font-semibold transition-colors disabled:opacity-60"
              >
                {submitting ? 'Saving...' : 'Confirm & Save Attendance'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Authorized Attendance Correction Modal */}
      {editingRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-att-title"
          className="fixed inset-0 z-50 bg-[#0B1426]/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveCorrection}
            className="w-full max-w-md glademic-card glademic-card-primary border rounded-md p-gutter-lg shadow-2xl flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="edit-att-title"
                  className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]"
                >
                  Authorized Attendance Correction
                </h3>
                <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9] mt-1">
                  {studentMap.get(editingRecord.studentId || editingRecord.owner_id)?.name ||
                    'Student'}{' '}
                  · {getCourseCodeForRecord(editingRecord)} · {editingRecord.date} (
                  {editingRecord.session})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                aria-label="Close correction dialog"
                className="text-[#DCE5F2] hover:text-white"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <span className="block font-label text-label-sm text-[#DCE5F2] mb-1">
                  Updated Attendance Status (Previously: {editingRecord.status})
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(['Present', 'Absent'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setEditNextStatus(st)}
                      className={`py-2 rounded font-label text-label-sm font-semibold transition-colors ${
                        editNextStatus === st
                          ? st === 'Present'
                            ? 'bg-[#7CA9DB] text-[#172D50] dark:bg-[#172D50] dark:text-white'
                            : 'bg-[#C65353] text-white dark:text-white border border-[#FFB4B4]/50'
                          : 'glademic-card-nested border text-[#DCE5F2] dark:text-[#475569] hover:text-white dark:hover:text-[#172D50]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-att-reason"
                  className="block font-label text-label-sm text-[#DCE5F2] mb-1"
                >
                  Reason for Correction (Recorded in Audit History)
                </label>
                <input
                  id="edit-att-reason"
                  type="text"
                  required
                  maxLength={140}
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  placeholder="e.g. Late arrival verified / Lab roster update"
                  className="w-full rounded border glademic-card-input px-3 py-2 font-body text-body-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-att-note"
                  className="block font-label text-label-sm text-[#DCE5F2] mb-1"
                >
                  Session Note (Optional)
                </label>
                <input
                  id="edit-att-note"
                  type="text"
                  maxLength={160}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  className="w-full rounded border glademic-card-input px-3 py-2 font-body text-body-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditingRecord(null)}
                className="px-4 py-2 rounded glademic-card-nested border text-white dark:text-[#172D50] font-label text-label-sm hover:bg-[#365F8B] dark:hover:bg-[#E2ECF7]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-4 py-2 rounded bg-[#A9C6E5] hover:bg-white dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-sm font-semibold transition-colors disabled:opacity-60"
              >
                {savingEdit ? 'Saving...' : 'Save Correction'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

interface StudentPortalProps {
  activeSubjectViews: ReturnType<typeof useGlademic>['activeSubjectViews'];
  attendanceEntities: AttendanceEntity[];
  globalSearch: string;
  openSubjectDetails: (subjectId: string) => void;
  studentName?: string;
  isMentorInspecting?: boolean;
}

function StudentAttendancePortal({
  activeSubjectViews,
  attendanceEntities,
  globalSearch,
  openSubjectDetails,
  studentName,
  isMentorInspecting = false,
}: StudentPortalProps) {
  const [courseFilter, setCourseFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AttendanceStatus>('ALL');

  const summary = useMemo(() => {
    const totalConducted = activeSubjectViews.reduce(
      (sum, v) => sum + v.totalAttendance,
      0
    );
    const totalPresent = activeSubjectViews.reduce(
      (sum, v) => sum + v.presentCount,
      0
    );
    const totalMissed = totalConducted - totalPresent;
    const overallPct =
      totalConducted > 0 ? Math.round((totalPresent / totalConducted) * 100) : null;

    const below75Subjects = activeSubjectViews.filter(
      (v) => v.totalAttendance > 0 && (v.attendancePercentage ?? 0) < 75
    );

    return {
      totalConducted,
      totalPresent,
      totalMissed,
      overallPct,
      below75Subjects,
    };
  }, [activeSubjectViews]);

  const subjectById = useMemo(
    () => new Map(activeSubjectViews.map((v) => [v.subject.id, v.subject])),
    [activeSubjectViews]
  );

  const subjectByCourseCode = useMemo(
    () => new Map(activeSubjectViews.map((v) => [v.subject.course_code, v.subject])),
    [activeSubjectViews]
  );

  const filteredLogs = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return attendanceEntities.filter((rec) => {
      const matchedSub =
        subjectById.get(rec.subject_id) ||
        (rec.courseCode ? subjectByCourseCode.get(rec.courseCode) : undefined);
      const code = rec.courseCode || matchedSub?.course_code || '';
      const name = matchedSub?.name || '';
      if (courseFilter !== 'ALL' && code !== courseFilter) return false;
      if (statusFilter !== 'ALL' && rec.status !== statusFilter) return false;
      if (!q) return true;
      return (
        code.toLowerCase().includes(q) ||
        name.toLowerCase().includes(q) ||
        rec.markedByName.toLowerCase().includes(q) ||
        rec.note.toLowerCase().includes(q) ||
        rec.date.toLowerCase().includes(q)
      );
    });
  }, [
    attendanceEntities,
    courseFilter,
    statusFilter,
    globalSearch,
    subjectById,
    subjectByCourseCode,
  ]);

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-[#172D50] dark:text-[#F2F5FA]">
            {isMentorInspecting && studentName
              ? `${studentName} · Student Attendance`
              : 'My Attendance'}
          </h1>
          <p className="font-body text-body-md text-[#667386] dark:text-[#BAC8D9]">
            {isMentorInspecting
              ? "Inspecting student's official teacher-verified attendance, 75% recovery calculator, and date-wise log"
              : 'Official teacher-verified attendance across all 8 GLA University subjects · Updates live'}
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#24466F] text-white border border-[#7CA9DB]/40 dark:bg-[#1A3152] dark:text-[#A6C8EF] dark:border-[#304563] font-label text-label-sm self-start md:self-auto">
          <Lock className="w-3.5 h-3.5 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
          <span>
            {isMentorInspecting ? 'Student Portal Mirror · Live' : 'Teacher-Controlled · Read-Only'}
          </span>
        </span>
      </section>

      {/* Below 75% Warning Alert */}
      {summary.below75Subjects.length > 0 && (
        <section
          role="alert"
          className="p-gutter-md rounded-md bg-[#C65353]/90 text-white border border-[#FFB4B4]/50 shadow-sm flex flex-col gap-2"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 shrink-0 text-[#F7D794]" aria-hidden="true" />
            <h2 className="font-headline text-title-md">
              Attendance Warning: {summary.below75Subjects.length} subject
              {summary.below75Subjects.length > 1 ? 's' : ''} below 75% minimum requirement
            </h2>
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs font-body">
            {summary.below75Subjects.map((v) => {
              const needed = classesNeededFor75(v.presentCount, v.totalAttendance);
              return (
                <li
                  key={v.subject.id}
                  className="bg-[#0B1426]/25 border border-white/20 rounded px-3 py-2 flex items-center justify-between gap-2"
                >
                  <span className="truncate">
                    <strong className="font-mono">{v.subject.course_code}</strong> ·{' '}
                    {v.subject.name}
                  </span>
                  <span className="font-label shrink-0 tabular-nums">
                    {v.attendancePercentage}% · Attend next {needed} class
                    {needed > 1 ? 'es' : ''}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* 4 Summary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch">
        <article className="glademic-card glademic-card-primary h-full border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-2">
          <CardAmbientBackdrop variant={0} />
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9]">
              Overall Attendance
            </span>
            <CalendarCheck className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
          </div>
          <div>
            <p className="font-headline text-display-lg text-white dark:text-[#F2F5FA] tabular-nums">
              {summary.overallPct !== null ? `${summary.overallPct}%` : '—'}
            </p>
            <p
              className={`font-body text-xs mt-1 ${
                summary.overallPct === null
                  ? 'text-[#A9C6E5] dark:text-[#9CB3CF]'
                  : summary.overallPct >= 75
                  ? 'text-[#A9C6E5] dark:text-[#A6C8EF]'
                  : 'text-[#FFB4B4]'
              }`}
            >
              {summary.overallPct === null
                ? 'No classes conducted yet'
                : summary.overallPct >= 75
                ? 'Meets 75% GLA threshold'
                : 'Below 75% minimum threshold'}
            </p>
          </div>
        </article>

        <article className="glademic-card glademic-card-secondary h-full border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-2">
          <CardAmbientBackdrop variant={1} />
          <span className="font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9]">
            Classes Conducted
          </span>
          <div>
            <p className="font-headline text-display-lg text-white dark:text-[#F2F5FA] tabular-nums">
              {summary.totalConducted}
            </p>
            <p className="font-body text-xs text-[#A9C6E5] dark:text-[#9CB3CF]">
              Across {activeSubjectViews.length} enrolled subjects
            </p>
          </div>
        </article>

        <article className="glademic-card glademic-card-primary h-full border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-2">
          <CardAmbientBackdrop variant={2} />
          <span className="font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9]">
            Classes Attended
          </span>
          <div>
            <p className="font-headline text-display-lg text-white dark:text-[#F2F5FA] tabular-nums">
              {summary.totalPresent}
            </p>
            <p className="font-body text-xs text-[#A9C6E5] dark:text-[#9CB3CF]">
              Verified Present sessions
            </p>
          </div>
        </article>

        <article className="glademic-card glademic-card-secondary h-full border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-2">
          <CardAmbientBackdrop variant={3} />
          <span className="font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9]">
            Classes Missed
          </span>
          <div>
            <p className="font-headline text-display-lg text-white dark:text-[#F2F5FA] tabular-nums">
              {summary.totalMissed}
            </p>
            <p className="font-body text-xs text-[#A9C6E5] dark:text-[#9CB3CF]">
              Marked Absent by faculty
            </p>
          </div>
        </article>
      </section>

      {/* Subject-Wise Attendance Breakdown (8 Official Subjects) */}
      <section className="glademic-card glademic-card-primary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <CardAmbientBackdrop variant={4} />
        <header className="flex flex-wrap items-center justify-between gap-2 pb-gutter-sm border-b border-[#A9C6E5]/25 dark:border-[#304563]">
          <div>
            <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
              Subject-Wise Attendance Breakdown
            </h2>
            <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              Percentage = (Classes Attended ÷ Classes Conducted) × 100
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {activeSubjectViews.map((v) => {
            const hasClasses = v.totalAttendance > 0;
            const pct = v.attendancePercentage ?? 0;
            const isBelow75 = hasClasses && pct < 75;

            return (
              <article
                key={v.subject.id}
                className={`p-gutter-md rounded glademic-card-nested border flex flex-col gap-3 ${
                  isBelow75 ? 'border-[#C65353]/80' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#A9C6E5] dark:text-[#76A9E0]">
                        {v.subject.course_code}
                      </span>
                      <span className="font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                        · {v.subject.subject_type}
                      </span>
                    </div>
                    <h3 className="font-title text-title-md text-white dark:text-[#F2F5FA] mt-0.5 truncate">
                      {v.subject.name}
                    </h3>
                    <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9]">
                      Faculty: {v.faculty.name}
                    </p>
                  </div>

                  <span
                    className={`font-headline text-headline-sm tabular-nums shrink-0 ${
                      !hasClasses
                        ? 'text-[#DCE5F2]'
                        : isBelow75
                        ? 'text-[#FFB4B4]'
                        : 'text-[#A9C6E5] dark:text-[#A6C8EF]'
                    }`}
                  >
                    {hasClasses ? `${pct}%` : '—'}
                  </span>
                </div>

                <div
                  className="w-full h-2 rounded-full bg-[#172D50]/70 dark:bg-[#E2EBF5] overflow-hidden"
                  role="progressbar"
                  aria-valuenow={hasClasses ? pct : 0}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${v.subject.name} attendance ${pct}%`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      !hasClasses
                        ? 'bg-[#172D50]/45 dark:bg-[#CBD8E8]'
                        : isBelow75
                        ? 'bg-[#C65353]'
                        : 'bg-[#7CA9DB] dark:bg-[#24466F]'
                    }`}
                    style={{ width: `${hasClasses ? pct : 0}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-3 font-body text-[#DCE5F2] dark:text-[#BAC8D9] tabular-nums">
                    <span>Conducted: {v.totalAttendance}</span>
                    <span>Attended: {v.presentCount}</span>
                    <span>Missed: {v.missedCount}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isBelow75 && (
                      <span className="inline-flex items-center gap-1 text-[#FFB4B4] font-label font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        Below 75%
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => openSubjectDetails(v.subject.id)}
                      className="font-label text-label-sm text-[#A9C6E5] hover:text-white hover:underline"
                    >
                      Details →
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Date-Wise Present/Absent Attendance History (Strictly Read-Only) */}
      <section className="glademic-card glademic-card-secondary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <CardAmbientBackdrop variant={5} />
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-gutter-sm border-b border-[#A9C6E5]/25 dark:border-[#304563]">
          <div>
            <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
              Date-Wise Attendance Records
            </h2>
            <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              Chronological Present &amp; Absent class sessions verified by faculty
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter attendance log by subject"
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm"
            >
              <option value="ALL" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">
                All 8 Subjects
              </option>
              {OFFICIAL_COURSE_CATALOG.map((c) => (
                <option
                  key={c.courseCode}
                  value={c.courseCode}
                  className="bg-[#193558] dark:bg-white dark:text-[#172D50]"
                >
                  {c.courseCode} — {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter attendance log by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | AttendanceStatus)
              }
              className="rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm"
            >
              <option value="ALL" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">
                All Statuses
              </option>
              <option value="Present" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">
                Present Only
              </option>
              <option value="Absent" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">
                Absent Only
              </option>
            </select>
          </div>
        </header>

        {filteredLogs.length === 0 ? (
          <div className="p-gutter-lg rounded glademic-card-nested border border-dashed text-center">
            <p className="font-title text-title-md text-white dark:text-[#F2F5FA]">
              No attendance records logged yet
            </p>
            <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9] mt-1">
              {isMentorInspecting
                ? `No class attendance has been recorded for ${studentName || 'this student'} yet.`
                : 'Once your class mentor marks attendance, every class session will appear here automatically.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#A9C6E5]/25 dark:border-[#304563] font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                  <th className="py-2 pr-3">Date &amp; Slot</th>
                  <th className="py-2 px-3">Subject</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Marked By</th>
                  <th className="py-2 pl-3">Topic / Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#A9C6E5]/20 dark:divide-[#304563] font-body text-body-sm">
                {filteredLogs.map((rec) => {
                  const matchedSub =
                    subjectById.get(rec.subject_id) ||
                    (rec.courseCode
                      ? subjectByCourseCode.get(rec.courseCode)
                      : undefined);
                  const code = rec.courseCode || matchedSub?.course_code || '';
                  const subName = matchedSub?.name || 'Course Session';

                  return (
                    <tr key={rec.id} className="hover:bg-[#172D50]/25 dark:hover:bg-[#F1F6FC]">
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <p className="font-mono text-xs text-white dark:text-[#F2F5FA] tabular-nums">
                          {rec.date}
                        </p>
                        <p className="font-label text-[11px] text-[#A9C6E5]">
                          {rec.session}
                        </p>
                      </td>
                      <td className="py-2.5 px-3">
                        <p className="font-mono text-xs text-[#A9C6E5] dark:text-[#76A9E0]">
                          {code}
                        </p>
                        <p className="text-xs text-white dark:text-[#F2F5FA] truncate max-w-[220px]">
                          {subName}
                        </p>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-label-sm font-semibold ${
                            rec.status === 'Present'
                              ? 'bg-[#7CA9DB]/25 text-[#A9C6E5] border border-[#A9C6E5]/40 dark:bg-[#E6F0FA] dark:text-[#172D50] dark:border-[#7CA9DB]/50'
                              : 'bg-[#C65353]/85 text-white border border-[#FFB4B4]/40'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#DCE5F2] dark:text-[#BAC8D9] whitespace-nowrap">
                        {rec.markedByName}
                      </td>
                      <td className="py-2.5 pl-3 text-xs text-[#DCE5F2] dark:text-[#BAC8D9]">
                        <span>{rec.note || '—'}</span>
                        {rec.editHistory.length > 0 && (
                          <span className="ml-2 inline-flex items-center gap-1 text-[#F2C97D]">
                            <History className="w-3 h-3" aria-hidden="true" />
                            Edited ({rec.editHistory.length})
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
