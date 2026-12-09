import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Edit3,
  FlaskConical,
  History,
  Loader2,
  Lock,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useGlademic } from '../../context/GlademicContext';
import { fetchSingleSubjectDetails } from '../../lib/academicRepository';
import type {
  AssignmentEntity,
  AttendanceEntity,
  FacultyRecord,
  MarkEntity,
  SubjectEntity,
} from '../../types/academic';
import { UserAvatar } from '../common/UserAvatar';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

export function SubjectDetailView() {
  const {
    role,
    firebaseUser,
    activeStudent,
    activeSubjectViews,
    selectedSubjectId,
    setRoute,
    submitMentorAttendanceBatch,
    correctMentorAttendanceRecord,
    addMarkRecord,
    updateMarkRecord,
    removeMarkRecord,
    addAssignment,
    toggleAssignmentStatus,
    deleteAssignment,
    updateSubjectTarget,
  } = useGlademic();

  const contextView = useMemo(
    () =>
      activeSubjectViews.find((v) => v.subject.id === selectedSubjectId) ||
      activeSubjectViews[0] ||
      null,
    [activeSubjectViews, selectedSubjectId]
  );

  const isMentorCatalogPreview =
    role === 'mentor' && !activeStudent && Boolean(contextView);

  const [remoteLoading, setRemoteLoading] = useState(false);
  const [remoteError, setRemoteError] = useState('');
  const [actionFeedback, setActionFeedback] = useState('');
  const [actionError, setActionError] = useState('');
  const [remoteSnapshot, setRemoteSnapshot] = useState<{
    subject: SubjectEntity;
    faculty: FacultyRecord;
    attendance: AttendanceEntity[];
    marks: MarkEntity[];
    assignments: AssignmentEntity[];
  } | null>(null);

  // Forms state
  const [attDate, setAttDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [attSession, setAttSession] = useState('Session 1');
  const [attPresent, setAttPresent] = useState(true);
  const [attNote, setAttNote] = useState('');
  const [savingAtt, setSavingAtt] = useState(false);
  const [correctingRec, setCorrectingRec] = useState<AttendanceEntity | null>(null);
  const [correctReason, setCorrectReason] = useState('');
  const [savingCorrection, setSavingCorrection] = useState(false);

  const [markTitle, setMarkTitle] = useState('');
  const [markScore, setMarkScore] = useState('');
  const [markMax, setMarkMax] = useState('100');
  const [markDate, setMarkDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [savingMark, setSavingMark] = useState(false);

  const [editingMark, setEditingMark] = useState<MarkEntity | null>(null);
  const [editMarkTitle, setEditMarkTitle] = useState('');
  const [editMarkScore, setEditMarkScore] = useState('');
  const [editMarkMax, setEditMarkMax] = useState('100');
  const [editMarkDate, setEditMarkDate] = useState('');
  const [savingMarkEdit, setSavingMarkEdit] = useState(false);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskKind, setTaskKind] = useState<'assignment' | 'quiz'>('assignment');
  const [taskDue, setTaskDue] = useState(() => new Date().toISOString().slice(0, 10));
  const [savingTask, setSavingTask] = useState(false);

  const [targetInput, setTargetInput] = useState<number>(
    contextView?.subject.target_attendance ?? 75
  );
  const [quizStatusInput, setQuizStatusInput] = useState<string>(
    contextView?.subject.quiz_status ?? ''
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'completed'>('all');

  useEffect(() => {
    if (contextView) {
      setTargetInput(contextView.subject.target_attendance);
      setQuizStatusInput(contextView.subject.quiz_status);
      setMarkMax(contextView.subject.subject_type === 'Practical' ? '50' : '100');
    }
  }, [contextView?.subject.id]);

  // Fetch authoritative single-subject details by subject.id from Firestore
  useEffect(() => {
    let cancelled = false;
    const targetId = selectedSubjectId || contextView?.subject.id;
    if (!targetId || !firebaseUser?.uid || !role || isMentorCatalogPreview) {
      setRemoteSnapshot(null);
      return;
    }

    setRemoteLoading(true);
    setRemoteError('');

    fetchSingleSubjectDetails(targetId, role, firebaseUser.uid)
      .then((res) => {
        if (cancelled) return;
        if (res.subject && res.faculty) {
          setRemoteSnapshot({
            subject: res.subject,
            faculty: res.faculty,
            attendance: res.attendance,
            marks: res.marks,
            assignments: res.assignments,
          });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setRemoteError(
          err instanceof Error ? err.message : 'Unable to refresh subject details from Firestore.'
        );
      })
      .finally(() => {
        if (!cancelled) setRemoteLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedSubjectId, firebaseUser?.uid, role, isMentorCatalogPreview]);

  // Prefer live context view once loaded (it stays instantly synchronized after edits) and merge remoteSnapshot when contextView is unavailable
  const activeData = useMemo(() => {
    if (contextView) {
      return {
        subject: contextView.subject,
        faculty: contextView.faculty,
        attendanceRecords: contextView.attendanceRecords,
        marksRecords: contextView.marksRecords,
        assignmentRecords: contextView.assignmentRecords,
      };
    }
    if (remoteSnapshot) {
      return {
        subject: remoteSnapshot.subject,
        faculty: remoteSnapshot.faculty,
        attendanceRecords: remoteSnapshot.attendance,
        marksRecords: remoteSnapshot.marks,
        assignmentRecords: remoteSnapshot.assignments,
      };
    }
    return null;
  }, [contextView, remoteSnapshot]);

  const metrics = useMemo(() => {
    if (!activeData) return null;
    const presentCount = activeData.attendanceRecords.filter((a) => a.present).length;
    const totalAttendance = activeData.attendanceRecords.length;
    const attendancePercentage =
      totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : null;
    const targetMet =
      attendancePercentage !== null
        ? attendancePercentage >= activeData.subject.target_attendance
        : null;

    const totalObtained = activeData.marksRecords.reduce((s, m) => s + m.score, 0);
    const totalMaximum = activeData.marksRecords.reduce((s, m) => s + m.maximum, 0);
    const marksPercentage =
      activeData.marksRecords.length > 0 && totalMaximum > 0
        ? Math.round((totalObtained / totalMaximum) * 100)
        : null;

    const pendingTasks = activeData.assignmentRecords.filter((a) => !a.completed);
    const completedTasks = activeData.assignmentRecords.filter((a) => a.completed);

    return {
      presentCount,
      totalAttendance,
      attendancePercentage,
      targetMet,
      totalObtained,
      totalMaximum,
      marksPercentage,
      pendingTasks,
      completedTasks,
    };
  }, [activeData]);

  const visibleTasks = useMemo(() => {
    if (!activeData) return [];
    return activeData.assignmentRecords.filter((task) => {
      if (taskFilter === 'pending') return !task.completed;
      if (taskFilter === 'completed') return task.completed;
      return true;
    });
  }, [activeData, taskFilter]);

  if (!activeData || !metrics) {
    return (
      <section className="glademic-card glademic-card-primary border rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
        <CardAmbientBackdrop variant={0} />
        {remoteLoading ? (
          <>
            <Loader2 className="w-7 h-7 animate-spin text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
            <p className="font-body text-body-md text-[#DCE5F2] dark:text-[#BAC8D9]">
              Loading subject academic details...
            </p>
          </>
        ) : (
          <>
            <p className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
              Subject record unavailable
            </p>
            <button
              type="button"
              onClick={() => setRoute('subjects')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#7CA9DB] hover:bg-[#A9C6E5] dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-md font-semibold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Academic Details</span>
            </button>
          </>
        )}
      </section>
    );
  }

  const { subject, faculty, attendanceRecords, marksRecords } = activeData;
  const isMentorEditor =
    role === 'mentor' && !isMentorCatalogPreview && Boolean(subject.owner_id);
  const canEditAttendance = isMentorEditor;

  const handleAddAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditAttendance) return;
    setActionError('');
    setActionFeedback('');
    setSavingAtt(true);
    try {
      const result = await submitMentorAttendanceBatch({
        courseCode: subject.course_code,
        date: attDate,
        session: attSession,
        defaultNote: attNote,
        entries: [
          {
            studentId: subject.owner_id,
            status: attPresent ? 'Present' : 'Absent',
            note: attNote,
          },
        ],
      });
      if (result.skippedDuplicates.length > 0) {
        setActionError(
          `Attendance for ${attDate} (${attSession}) already exists. Use Correct below to record an authorized edit.`
        );
      } else {
        setAttNote('');
        setActionFeedback('Attendance record saved to Cloud Firestore.');
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to log attendance.');
    } finally {
      setSavingAtt(false);
    }
  };

  const handleConfirmCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditAttendance || !correctingRec) return;
    if (!correctReason.trim()) {
      setActionError('Please enter a reason for correcting this attendance entry.');
      return;
    }
    setSavingCorrection(true);
    setActionError('');
    setActionFeedback('');
    try {
      const nextStatus = correctingRec.status === 'Present' ? 'Absent' : 'Present';
      await correctMentorAttendanceRecord({
        record: correctingRec,
        nextStatus,
        reason: correctReason.trim(),
      });
      setCorrectingRec(null);
      setCorrectReason('');
      setActionFeedback(
        `Attendance updated to ${nextStatus} with edit history recorded.`
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update attendance record.'
      );
    } finally {
      setSavingCorrection(false);
    }
  };

  const handleAddMark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMentorEditor) return;
    const scoreNum = Number(markScore);
    const maxNum = Number(markMax);
    if (!markTitle.trim() || Number.isNaN(scoreNum) || Number.isNaN(maxNum) || maxNum <= 0) {
      setActionError('Enter an assessment title, valid score, and positive maximum marks.');
      return;
    }
    if (scoreNum < 0 || scoreNum > maxNum) {
      setActionError(`Obtained score must be between 0 and ${maxNum}.`);
      return;
    }

    setActionError('');
    setActionFeedback('');
    setSavingMark(true);
    try {
      await addMarkRecord(subject.id, {
        title: markTitle,
        score: scoreNum,
        maximum: maxNum,
        recorded_at: markDate,
      });
      setMarkTitle('');
      setMarkScore('');
      setActionFeedback('Assessment mark saved to Cloud Firestore.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save assessment mark.');
    } finally {
      setSavingMark(false);
    }
  };

  const handleConfirmMarkEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMentorEditor || !editingMark) return;
    const scoreNum = Number(editMarkScore);
    const maxNum = Number(editMarkMax);
    if (!editMarkTitle.trim() || Number.isNaN(scoreNum) || Number.isNaN(maxNum) || maxNum <= 0) {
      setActionError('Enter an assessment title, valid score, and positive maximum marks.');
      return;
    }
    if (scoreNum < 0 || scoreNum > maxNum) {
      setActionError(`Obtained score must be between 0 and ${maxNum}.`);
      return;
    }

    setActionError('');
    setActionFeedback('');
    setSavingMarkEdit(true);
    try {
      await updateMarkRecord(editingMark.id, {
        title: editMarkTitle,
        score: scoreNum,
        maximum: maxNum,
        recorded_at: editMarkDate,
      });
      setEditingMark(null);
      setActionFeedback('Assessment mark updated in Cloud Firestore.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update assessment mark.');
    } finally {
      setSavingMarkEdit(false);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMentorEditor || !taskTitle.trim()) return;
    setActionError('');
    setActionFeedback('');
    setSavingTask(true);
    try {
      await addAssignment(taskTitle, subject.id, taskDue, taskKind);
      setTaskTitle('');
      setActionFeedback(
        `${taskKind === 'quiz' ? 'Quiz' : 'Assignment'} added to Cloud Firestore.`
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to create task.');
    } finally {
      setSavingTask(false);
    }
  };

  const handleSaveSubjectSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMentorEditor) return;
    setActionError('');
    setActionFeedback('');
    setSavingSettings(true);
    try {
      await updateSubjectTarget(subject.id, targetInput, quizStatusInput);
      setActionFeedback('Subject target attendance & quiz status updated.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update subject settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Top Breadcrumb + Subject Identity Header */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setRoute('subjects')}
            className="inline-flex items-center gap-1.5 font-label text-label-md text-[#24466F] dark:text-[#76A9E0] hover:underline self-start"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Academic Details</span>
          </button>

          {remoteLoading && (
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-[#667386] dark:text-[#BAC8D9]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>Syncing live Firestore record...</span>
            </span>
          )}
        </div>

        <div className="glademic-card glademic-card-primary border rounded-md p-gutter-lg shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-lg">
          <CardAmbientBackdrop variant={4} />
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm font-semibold tracking-wider text-[#A9C6E5] dark:text-[#76A9E0]">
                {subject.course_code}
              </span>
              <span
                className={`inline-flex items-center gap-1 font-label text-label-sm font-medium ${
                  subject.subject_type === 'Practical'
                    ? 'text-[#A9C6E5] dark:text-[#A6C8EF]'
                    : 'text-[#DCE5F2] dark:text-[#BAC8D9]'
                }`}
              >
                {subject.subject_type === 'Practical' ? (
                  <FlaskConical className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{subject.subject_type} Course</span>
              </span>
              {subject.quiz_status && (
                <span className="font-label text-label-sm text-[#F2C97D]">
                  · Quiz Status: {subject.quiz_status}
                </span>
              )}
            </div>

            <h1 className="font-headline text-headline-lg text-white dark:text-[#F2F5FA]">
              {subject.name}
            </h1>
            <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              GLA University · {activeStudent ? `${activeStudent.name} (${activeStudent.rollNo})` : 'Curriculum Faculty Record'}
            </p>
          </div>

          {/* Resolved Faculty Card */}
          <div className="flex items-center gap-3.5 p-gutter-md rounded-md glademic-card-nested border shrink-0">
            <UserAvatar
              src={faculty.photoUrl}
              name={faculty.name}
              sizeClass="w-14 h-14 text-base"
            />
            <div>
              <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                Assigned Faculty
              </p>
              <p className="font-title text-title-md text-white dark:text-[#F2F5FA]">
                {faculty.name}
              </p>
              <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9]">
                {faculty.designation} · {faculty.department}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feedback & Errors */}
      {(remoteError || actionError) && (
        <div
          role="alert"
          className="p-gutter-sm rounded-md bg-[#C65353]/90 text-white border border-[#FFB4B4]/40 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <p className="font-body text-body-sm">{actionError || remoteError}</p>
        </div>
      )}

      {actionFeedback && (
        <div
          role="status"
          className="p-gutter-sm rounded-md bg-[#24466F] text-white border border-[#A9C6E5]/35 dark:bg-[#1A3152] dark:text-[#A6C8EF] dark:border-[#76A9E0]/35 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
            <p className="font-body text-body-sm">{actionFeedback}</p>
          </div>
          <button
            type="button"
            onClick={() => setActionFeedback('')}
            className="font-label text-label-sm hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {isMentorCatalogPreview && (
        <div
          role="status"
          className="glademic-card glademic-card-secondary p-gutter-sm rounded-md border font-body text-body-sm text-white dark:text-[#F2F5FA]"
        >
          Viewing official course &amp; faculty information. Once a student signs in via the Student Portal, you can record or inspect their attendance, assessment marks, and assignments here.
        </div>
      )}

      {/* Academic Performance Overview KPI Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
        <article className="glademic-card glademic-card-primary border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-3">
          <CardAmbientBackdrop variant={0} />
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9]">
              Attendance Status
            </span>
            <CalendarCheck className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
          </div>
          <div>
            <p className="font-headline text-headline-md text-white dark:text-[#F2F5FA] tabular-nums">
              {metrics.attendancePercentage !== null
                ? `${metrics.attendancePercentage}%`
                : 'No attendance data'}
            </p>
            <div className="w-full h-2 rounded-full bg-[#172D50]/65 dark:bg-[#E2EBF5] overflow-hidden my-2">
              <div
                className={`h-full rounded-full ${
                  metrics.attendancePercentage === null
                    ? 'bg-[#172D50]/45 dark:bg-[#CBD8E8]'
                    : metrics.targetMet
                    ? 'bg-[#7CA9DB] dark:bg-[#24466F]'
                    : 'bg-[#C65353]'
                }`}
                style={{ width: `${metrics.attendancePercentage ?? 0}%` }}
              />
            </div>
            <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9] tabular-nums">
              {metrics.attendancePercentage !== null ? (
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    metrics.targetMet
                      ? 'text-[#A9C6E5] dark:text-[#A6C8EF]'
                      : 'text-[#FFB4B4] dark:text-[#FCA5A5]'
                  }`}
                >
                  {metrics.targetMet ? (
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {metrics.targetMet
                      ? `Target achieved (${metrics.presentCount}/${metrics.totalAttendance})`
                      : `Below ${subject.target_attendance}% target (${metrics.presentCount}/${metrics.totalAttendance})`}
                  </span>
                </span>
              ) : (
                `Target threshold: ${subject.target_attendance}%`
              )}
            </p>
          </div>
        </article>

        <article className="glademic-card glademic-card-secondary border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-3">
          <CardAmbientBackdrop variant={1} />
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9]">
              Academic Performance (Marks)
            </span>
            <Award className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
          </div>
          <div>
            <p className="font-headline text-headline-md text-white dark:text-[#F2F5FA] tabular-nums">
              {metrics.marksPercentage !== null
                ? `${metrics.marksPercentage}%`
                : 'No marks available'}
            </p>
            <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9] mt-2 tabular-nums">
              {metrics.marksPercentage !== null
                ? `Total Obtained: ${metrics.totalObtained} / ${metrics.totalMaximum} across ${marksRecords.length} assessment(s)`
                : 'Assessments recorded in Firestore will appear here automatically.'}
            </p>
          </div>
        </article>

        <article className="glademic-card glademic-card-primary border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-3">
          <CardAmbientBackdrop variant={2} />
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9]">
              Assignments &amp; Quizzes
            </span>
            <ClipboardList className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
          </div>
          <div>
            <p className="font-headline text-headline-md text-white dark:text-[#F2F5FA] tabular-nums">
              {metrics.pendingTasks.length} Pending · {metrics.completedTasks.length} Done
            </p>
            <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9] mt-2 tabular-nums">
              {activeData.assignmentRecords.length} total coursework item(s) tracked for {subject.course_code}
            </p>
          </div>
        </article>
      </section>

      {/* Main 12-Col Detail Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left 6 Cols: Attendance History & Target Settings */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          <section className="glademic-card glademic-card-primary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={3} />
            <header className="flex flex-wrap items-center justify-between gap-2 pb-gutter-sm border-b border-[#A9C6E5]/25 dark:border-[#304563]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                    Attendance History
                  </h2>
                  {!canEditAttendance && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#172D50]/70 text-[#A9C6E5] border border-[#A9C6E5]/30 dark:bg-[#EEF4FB] dark:text-[#172D50] dark:border-[#C5D8EE] font-label text-[11px]">
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      Teacher-Controlled · Read-Only
                    </span>
                  )}
                </div>
                <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9]">
                  Calculated dynamically from teacher-verified class sessions
                </p>
              </div>
              <span className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF] tabular-nums">
                {attendanceRecords.length} record(s)
              </span>
            </header>

            {canEditAttendance && (
              <form
                onSubmit={handleAddAttendance}
                className="p-gutter-sm rounded glademic-card-nested border grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
              >
                <div className="sm:col-span-3">
                  <label
                    htmlFor="att-date"
                    className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1"
                  >
                    Session Date
                  </label>
                  <input
                    id="att-date"
                    type="date"
                    required
                    value={attDate}
                    onChange={(e) => setAttDate(e.target.value)}
                    className="w-full rounded border glademic-card-input px-2 py-1.5 font-body text-xs"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label
                    htmlFor="att-session"
                    className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1"
                  >
                    Slot
                  </label>
                  <select
                    id="att-session"
                    value={attSession}
                    onChange={(e) => setAttSession(e.target.value)}
                    className="w-full rounded border glademic-card-input px-2 py-1.5 font-body text-xs"
                  >
                    <option value="Session 1" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">Session 1</option>
                    <option value="Session 2" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">Session 2</option>
                    <option value="Lab Session" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">Lab Session</option>
                    <option value="Extra Class" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">Extra Class</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="att-status"
                    className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1"
                  >
                    Status
                  </label>
                  <select
                    id="att-status"
                    value={attPresent ? 'present' : 'absent'}
                    onChange={(e) => setAttPresent(e.target.value === 'present')}
                    className="w-full rounded border glademic-card-input px-2 py-1.5 font-body text-xs"
                  >
                    <option value="present" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">Present</option>
                    <option value="absent" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">Absent</option>
                  </select>
                </div>
                <div className="sm:col-span-4 flex items-end gap-2">
                  <div className="flex-1">
                    <label
                      htmlFor="att-note"
                      className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1"
                    >
                      Topic / Note
                    </label>
                    <input
                      id="att-note"
                      type="text"
                      value={attNote}
                      onChange={(e) => setAttNote(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded border glademic-card-input px-2 py-1.5 font-body text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingAtt}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#7CA9DB] hover:bg-[#A9C6E5] dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-sm font-semibold transition-colors disabled:opacity-60 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{savingAtt ? 'Saving' : 'Log'}</span>
                  </button>
                </div>
              </form>
            )}

            {canEditAttendance && correctingRec && (
              <form
                onSubmit={handleConfirmCorrection}
                className="p-gutter-sm rounded glademic-card-nested border border-[#F2C97D]/45 flex flex-col gap-2"
              >
                <p className="font-label text-label-sm text-[#F2C97D]">
                  Correct {correctingRec.date} ({correctingRec.session}) from {correctingRec.status} →{' '}
                  {correctingRec.status === 'Present' ? 'Absent' : 'Present'}
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    required
                    maxLength={140}
                    value={correctReason}
                    onChange={(e) => setCorrectReason(e.target.value)}
                    placeholder="Reason for correction (audit log)"
                    className="flex-1 rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setCorrectingRec(null);
                        setCorrectReason('');
                      }}
                      className="px-3 py-1.5 rounded glademic-card-nested border text-white dark:text-[#172D50] dark:hover:bg-[#E2ECF7] font-label text-label-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingCorrection}
                      className="px-3 py-1.5 rounded bg-[#A9C6E5] dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-sm font-semibold disabled:opacity-60"
                    >
                      {savingCorrection ? 'Saving' : 'Save Correction'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {attendanceRecords.length === 0 ? (
              <div className="p-gutter-lg rounded glademic-card-nested border border-dashed text-center">
                <p className="font-title text-title-md text-white dark:text-[#F2F5FA]">
                  No attendance data
                </p>
                <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9] mt-1">
                  {canEditAttendance
                    ? `Log class attendance sessions above to compute attendance percentage against the ${subject.target_attendance}% target.`
                    : `Attendance recorded by your course mentor will appear here automatically against the ${subject.target_attendance}% target.`}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#A9C6E5]/25 dark:border-[#304563] font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                      <th className="py-2 pr-3">Date &amp; Slot</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3">Marked By / Note</th>
                      {canEditAttendance && <th className="py-2 pl-3 text-right">Correction</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#A9C6E5]/20 dark:divide-[#304563] font-body text-body-sm">
                    {attendanceRecords.map((rec) => (
                      <tr key={rec.id} className="hover:bg-[#172D50]/25 dark:hover:bg-[#F1F6FC]">
                        <td className="py-2.5 pr-3 whitespace-nowrap">
                          <p className="font-mono text-xs text-white dark:text-[#F2F5FA] tabular-nums">
                            {rec.date}
                          </p>
                          <p className="font-label text-[11px] text-[#A9C6E5]">
                            {rec.session}
                          </p>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`font-label text-label-sm font-semibold ${
                              rec.status === 'Present'
                                ? 'text-[#A9C6E5] dark:text-[#A6C8EF]'
                                : 'text-[#FFB4B4] dark:text-[#FCA5A5]'
                            }`}
                          >
                            {rec.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-xs text-[#DCE5F2] dark:text-[#BAC8D9]">
                          <p className="truncate max-w-[190px]">
                            {rec.markedByName}
                            {rec.note ? ` · ${rec.note}` : ''}
                          </p>
                          {rec.editHistory.length > 0 && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#F2C97D]">
                              <History className="w-3 h-3" aria-hidden="true" />
                              Edited ({rec.editHistory.length})
                            </span>
                          )}
                        </td>
                        {canEditAttendance && (
                          <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setCorrectingRec(rec);
                                setCorrectReason('');
                              }}
                              className="inline-flex items-center gap-1 font-label text-label-sm text-[#A9C6E5] hover:text-white dark:text-[#76A9E0] dark:hover:text-[#A6C8EF] hover:underline"
                            >
                              <Edit3 className="w-3 h-3" aria-hidden="true" />
                              <span>Correct</span>
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Subject Settings (Target Attendance & Quiz Status — Mentor Only) */}
          {isMentorEditor && (
            <section className="glademic-card glademic-card-secondary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <CardAmbientBackdrop variant={1} />
              <header className="pb-gutter-sm border-b border-[#A9C6E5]/25 dark:border-[#304563]">
                <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                  Course Target &amp; Quiz Status
                </h2>
              </header>
              <form
                onSubmit={handleSaveSubjectSettings}
                className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
              >
                <div className="sm:col-span-4">
                  <label
                    htmlFor="sub-target"
                    className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1"
                  >
                    Target Attendance (%)
                  </label>
                  <input
                    id="sub-target"
                    type="number"
                    min={50}
                    max={95}
                    value={targetInput}
                    onChange={(e) => setTargetInput(Number(e.target.value))}
                    className="w-full rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm tabular-nums"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label
                    htmlFor="sub-quiz-status"
                    className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1"
                  >
                    Quiz Status Note
                  </label>
                  <input
                    id="sub-quiz-status"
                    type="text"
                    value={quizStatusInput}
                    onChange={(e) => setQuizStatusInput(e.target.value)}
                    placeholder="e.g. Quiz 2 Upcoming"
                    className="w-full rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#A9C6E5] hover:bg-white dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-sm font-semibold transition-colors disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{savingSettings ? 'Saving' : 'Update'}</span>
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>

        {/* Right 6 Cols: Marks & Assignments/Quizzes */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          {/* Marks & Assessment Performance */}
          <section className="glademic-card glademic-card-secondary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={5} />
            <header className="flex flex-wrap items-center justify-between gap-2 pb-gutter-sm border-b border-[#A9C6E5]/25 dark:border-[#304563]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                    Assessment Marks
                  </h2>
                  {!isMentorEditor && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#172D50]/70 text-[#A9C6E5] border border-[#A9C6E5]/30 dark:bg-[#EEF4FB] dark:text-[#172D50] dark:border-[#C5D8EE] font-label text-[11px]">
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      Mentor-Controlled · Read-Only
                    </span>
                  )}
                </div>
                <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9]">
                  {metrics.marksPercentage !== null
                    ? `Obtained: ${metrics.totalObtained} / ${metrics.totalMaximum} (${metrics.marksPercentage}%)`
                    : 'No marks available'}
                </p>
              </div>
              <span className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF] tabular-nums">
                {marksRecords.length} entry(s)
              </span>
            </header>

            {isMentorEditor && (
              <form
                onSubmit={handleAddMark}
                className="p-gutter-sm rounded glademic-card-nested border grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
              >
                <div className="sm:col-span-5">
                  <label
                    htmlFor="mrk-title"
                    className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1"
                  >
                    Assessment Title
                  </label>
                  <input
                    id="mrk-title"
                    type="text"
                    required
                    value={markTitle}
                    onChange={(e) => setMarkTitle(e.target.value)}
                    placeholder="e.g. Mid-Term Exam"
                    className="w-full rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="mrk-score"
                    className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1"
                  >
                    Score
                  </label>
                  <input
                    id="mrk-score"
                    type="number"
                    required
                    min={0}
                    step="0.5"
                    value={markScore}
                    onChange={(e) => setMarkScore(e.target.value)}
                    placeholder="0"
                    className="w-full rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm tabular-nums"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="mrk-max"
                    className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1"
                  >
                    Max
                  </label>
                  <input
                    id="mrk-max"
                    type="number"
                    required
                    min={1}
                    max={1000}
                    value={markMax}
                    onChange={(e) => setMarkMax(e.target.value)}
                    className="w-full rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm tabular-nums"
                  />
                </div>
                <div className="sm:col-span-3 flex items-end gap-2">
                  <div className="flex-1 hidden sm:block">
                    <label
                      htmlFor="mrk-date"
                      className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1"
                    >
                      Date
                    </label>
                    <input
                      id="mrk-date"
                      type="date"
                      value={markDate}
                      onChange={(e) => setMarkDate(e.target.value)}
                      className="w-full rounded border glademic-card-input px-2 py-1.5 font-body text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingMark}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-[#7CA9DB] hover:bg-[#A9C6E5] dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-sm font-semibold transition-colors disabled:opacity-60 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{savingMark ? 'Saving' : 'Add'}</span>
                  </button>
                </div>
              </form>
            )}

            {isMentorEditor && editingMark && (
              <form
                onSubmit={handleConfirmMarkEdit}
                className="p-gutter-sm rounded glademic-card-nested border border-[#F2C97D]/45 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
              >
                <div className="sm:col-span-4">
                  <label className="block font-label text-label-sm text-[#F2C97D] mb-1">
                    Edit Title
                  </label>
                  <input
                    type="text"
                    required
                    value={editMarkTitle}
                    onChange={(e) => setEditMarkTitle(e.target.value)}
                    className="w-full rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1">
                    Score
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.5"
                    value={editMarkScore}
                    onChange={(e) => setEditMarkScore(e.target.value)}
                    className="w-full rounded border glademic-card-input px-2 py-1.5 font-body text-body-sm tabular-nums"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1">
                    Max
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={1000}
                    value={editMarkMax}
                    onChange={(e) => setEditMarkMax(e.target.value)}
                    className="w-full rounded border glademic-card-input px-2 py-1.5 font-body text-body-sm tabular-nums"
                  />
                </div>
                <div className="sm:col-span-4 flex items-center justify-end gap-2">
                  <input
                    type="date"
                    value={editMarkDate}
                    onChange={(e) => setEditMarkDate(e.target.value)}
                    className="flex-1 rounded border glademic-card-input px-2 py-1.5 font-body text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setEditingMark(null)}
                    className="px-2.5 py-1.5 rounded glademic-card-nested border text-white dark:text-[#172D50] font-label text-label-sm shrink-0"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingMarkEdit}
                    className="px-2.5 py-1.5 rounded bg-[#A9C6E5] dark:bg-[#172D50] text-[#172D50] dark:text-white font-label text-label-sm font-semibold disabled:opacity-60 shrink-0"
                  >
                    {savingMarkEdit ? 'Saving' : 'Save'}
                  </button>
                </div>
              </form>
            )}

            {marksRecords.length === 0 ? (
              <div className="p-gutter-lg rounded glademic-card-nested border border-dashed text-center">
                <p className="font-title text-title-md text-white dark:text-[#F2F5FA]">
                  No marks available
                </p>
                <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9] mt-1">
                  {isMentorEditor
                    ? `Add assessment marks above for ${subject.name}.`
                    : `Assessment scores recorded by your course mentor for ${subject.name} will appear here automatically.`}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#A9C6E5]/25 dark:border-[#304563] font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                      <th className="py-2 pr-3">Assessment</th>
                      <th className="py-2 px-3 text-right">Score</th>
                      <th className="py-2 px-3 text-right">Percent</th>
                      {isMentorEditor && <th className="py-2 pl-3 text-right">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#A9C6E5]/20 dark:divide-[#304563] font-body text-body-sm">
                    {marksRecords.map((mrk) => {
                      const pct = Math.round((mrk.score / mrk.maximum) * 100);
                      return (
                        <tr key={mrk.id} className="hover:bg-[#172D50]/25 dark:hover:bg-[#F1F6FC]">
                          <td className="py-2.5 pr-3">
                            <p className="font-medium text-white dark:text-[#F2F5FA]">{mrk.title}</p>
                            {mrk.recorded_at && (
                              <p className="font-mono text-xs text-[#DCE5F2] dark:text-[#BAC8D9]">
                                {mrk.recorded_at}
                              </p>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right text-white dark:text-[#F2F5FA] tabular-nums whitespace-nowrap">
                            {mrk.score} / {mrk.maximum}
                          </td>
                          <td className="py-2.5 px-3 text-right font-medium text-[#A9C6E5] dark:text-[#A6C8EF] tabular-nums whitespace-nowrap">
                            {pct}%
                          </td>
                          {isMentorEditor && (
                            <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMark(mrk);
                                    setEditMarkTitle(mrk.title);
                                    setEditMarkScore(String(mrk.score));
                                    setEditMarkMax(String(mrk.maximum));
                                    setEditMarkDate(mrk.recorded_at || '');
                                  }}
                                  aria-label={`Edit ${mrk.title}`}
                                  className="text-[#A9C6E5] dark:text-[#475569] hover:text-white dark:hover:text-[#172D50]"
                                >
                                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void removeMarkRecord(mrk.id)}
                                  aria-label={`Delete ${mrk.title}`}
                                  className="text-[#DCE5F2] dark:text-[#475569] hover:text-[#FFB4B4] dark:hover:text-[#B91C1C]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Assignments & Quizzes List */}
          <section className="glademic-card glademic-card-primary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={2} />
            <header className="flex flex-wrap items-center justify-between gap-2 pb-gutter-sm border-b border-[#A9C6E5]/25 dark:border-[#304563]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                    Assignments &amp; Quizzes
                  </h2>
                  {!isMentorEditor && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#172D50]/70 text-[#A9C6E5] border border-[#A9C6E5]/30 dark:bg-[#EEF4FB] dark:text-[#172D50] dark:border-[#C5D8EE] font-label text-[11px]">
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      Mentor-Controlled · Read-Only
                    </span>
                  )}
                </div>
                <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9]">
                  {metrics.pendingTasks.length} pending · {metrics.completedTasks.length} completed
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {(['all', 'pending', 'completed'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTaskFilter(key)}
                    className={`px-2.5 py-1 rounded font-label text-label-sm capitalize transition-colors ${
                      taskFilter === key
                        ? 'bg-[#7CA9DB] dark:bg-[#172D50] text-[#172D50] dark:text-white font-semibold'
                        : 'glademic-card-nested border text-[#DCE5F2] dark:text-[#475569] hover:text-white dark:hover:text-[#172D50]'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </header>

            {isMentorEditor && (
              <form
                onSubmit={handleAddTask}
                className="p-gutter-sm rounded glademic-card-nested border grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
              >
                <div className="sm:col-span-5">
                  <label
                    htmlFor="task-title"
                    className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1"
                  >
                    Title
                  </label>
                  <input
                    id="task-title"
                    type="text"
                    required
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="e.g. Lab Sheet 3"
                    className="w-full rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label
                    htmlFor="task-kind"
                    className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1"
                  >
                    Type
                  </label>
                  <select
                    id="task-kind"
                    value={taskKind}
                    onChange={(e) =>
                      setTaskKind(e.target.value === 'quiz' ? 'quiz' : 'assignment')
                    }
                    className="w-full rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm"
                  >
                    <option value="assignment" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">Assignment</option>
                    <option value="quiz" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">Quiz</option>
                  </select>
                </div>
                <div className="sm:col-span-4 flex items-end gap-2">
                  <div className="flex-1">
                    <label
                      htmlFor="task-due"
                      className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] mb-1"
                    >
                      Due Date
                    </label>
                    <input
                      id="task-due"
                      type="date"
                      required
                      value={taskDue}
                      onChange={(e) => setTaskDue(e.target.value)}
                      className="w-full rounded border glademic-card-input px-2 py-1.5 font-body text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingTask}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#7CA9DB] hover:bg-[#A9C6E5] dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-sm font-semibold transition-colors disabled:opacity-60 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{savingTask ? 'Saving' : 'Add'}</span>
                  </button>
                </div>
              </form>
            )}

            {visibleTasks.length === 0 ? (
              <div className="p-gutter-lg rounded glademic-card-nested border border-dashed text-center">
                <p className="font-title text-title-md text-white dark:text-[#F2F5FA]">
                  No coursework tasks in this view
                </p>
                <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9] mt-1">
                  {isMentorEditor
                    ? `Assign tasks or quizzes above for ${subject.course_code}.`
                    : `Assignments and quizzes posted by your mentor for ${subject.course_code} will appear here.`}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#A9C6E5]/20 dark:divide-[#304563]">
                {visibleTasks.map((task) => (
                  <li
                    key={task.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    {isMentorEditor ? (
                      <label className="flex items-start gap-2.5 min-w-0 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={task.completed}
                          onChange={() => void toggleAssignmentStatus(task.id)}
                          className="mt-1 rounded border-[#A9C6E5]/50 accent-[#7CA9DB] dark:accent-[#172D50] shrink-0"
                        />
                        <div className="min-w-0">
                          <p
                            className={`font-title text-title-sm ${
                              task.completed
                                ? 'line-through text-[#A9C6E5]/75 dark:text-[#8E9FB8]'
                                : 'text-white dark:text-[#F2F5FA]'
                            }`}
                          >
                            {task.title}
                          </p>
                          <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9]">
                            {task.kind === 'quiz' ? 'Quiz' : 'Assignment'} · Due {task.due_at}
                          </p>
                        </div>
                      </label>
                    ) : (
                      <div className="flex items-start gap-2.5 min-w-0">
                        {task.completed ? (
                          <CheckCircle2
                            className="w-4 h-4 mt-0.5 text-[#A9C6E5] dark:text-[#76A9E0] shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <ClipboardList
                            className="w-4 h-4 mt-0.5 text-[#F2C97D] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0">
                          <p
                            className={`font-title text-title-sm ${
                              task.completed
                                ? 'line-through text-[#A9C6E5]/75 dark:text-[#8E9FB8]'
                                : 'text-white dark:text-[#F2F5FA]'
                            }`}
                          >
                            {task.title}
                          </p>
                          <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9]">
                            {task.kind === 'quiz' ? 'Quiz' : 'Assignment'} · Due {task.due_at}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-label text-label-sm font-medium ${
                          task.completed
                            ? 'text-[#A9C6E5] dark:text-[#A6C8EF]'
                            : 'text-[#F2C97D]'
                        }`}
                      >
                        {task.completed ? 'Completed' : 'Pending'}
                      </span>
                      {isMentorEditor && (
                        <button
                          type="button"
                          onClick={() => void deleteAssignment(task.id)}
                          aria-label={`Delete ${task.title}`}
                          className="text-[#DCE5F2] dark:text-[#475569] hover:text-[#FFB4B4] dark:hover:text-[#B91C1C]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
