import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Edit3,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { useGlademic } from '../../context/GlademicContext';
import type { AssignmentStatus } from '../../types/academic';
import { MaterialIcon } from '../common/MaterialIcon';
import { NoAssignedStudentState } from '../common/NoAssignedStudentState';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

type FilterTab = 'all' | AssignmentStatus;

export function AssignmentsView() {
  const {
    role,
    students,
    activeStudent,
    activeSubjectViews,
    globalSearch,
    addAssignment,
    addAssignmentForCohort,
    updateAssignmentRecord,
    toggleAssignmentStatus,
    deleteAssignment,
  } = useGlademic();

  const isMentor = role === 'mentor';

  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [showForm, setShowForm] = useState(true);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState<string>(
    activeSubjectViews[0]?.subject.id || ''
  );
  const [kind, setKind] = useState<'assignment' | 'quiz'>('assignment');
  const [due, setDue] = useState(() => new Date().toISOString().slice(0, 10));
  const [targetScope, setTargetScope] = useState<'active' | 'cohort'>('active');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editKind, setEditKind] = useState<'assignment' | 'quiz'>('assignment');
  const [editDue, setEditDue] = useState('');
  const [editCompleted, setEditCompleted] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (
      activeSubjectViews.length > 0 &&
      (!subjectId || !activeSubjectViews.some((v) => v.subject.id === subjectId))
    ) {
      setSubjectId(activeSubjectViews[0].subject.id);
    }
  }, [subjectId, activeSubjectViews]);

  const counts = useMemo(() => {
    const list = activeStudent?.assignments ?? [];
    const all = list.length;
    const pending = list.filter((a) => a.status === 'Pending').length;
    const overdue = list.filter((a) => a.status === 'Overdue').length;
    const completed = list.filter((a) => a.status === 'Completed').length;
    return { all, pending, overdue, completed };
  }, [activeStudent?.assignments]);

  const filteredAssignments = useMemo(() => {
    const list = activeStudent?.assignments ?? [];
    const q = globalSearch.trim().toLowerCase();
    return list.filter((item) => {
      if (activeFilter !== 'all' && item.status !== activeFilter) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.subject.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeStudent?.assignments, activeFilter, globalSearch]);

  if (!activeStudent) {
    return <NoAssignedStudentState />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMentor || !title.trim() || !subjectId) return;
    setSaving(true);
    setErrorMsg('');
    setFeedback('');
    try {
      if (targetScope === 'cohort' && students.length > 1) {
        const selectedView = activeSubjectViews.find(
          (v) => v.subject.id === subjectId
        );
        const courseCode = selectedView?.subject.course_code || '';
        if (!courseCode) {
          throw new Error('Selected course code could not be resolved for cohort assignment.');
        }
        const assignedCount = await addAssignmentForCohort(
          title,
          courseCode,
          due,
          kind
        );
        setFeedback(
          `${kind === 'quiz' ? 'Quiz' : 'Assignment'} assigned to ${assignedCount} student(s) in your cohort.`
        );
      } else {
        await addAssignment(title, subjectId, due, kind);
        setFeedback(
          `${kind === 'quiz' ? 'Quiz' : 'Assignment'} added for ${activeStudent.name}.`
        );
      }
      setTitle('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save assignment record.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (item: (typeof filteredAssignments)[number]) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditKind(item.kind === 'quiz' ? 'quiz' : 'assignment');
    setEditDue(item.due);
    setEditCompleted(Boolean(item.completed || item.status === 'Completed'));
    setErrorMsg('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMentor || !editingId || !editTitle.trim()) return;
    setSavingEdit(true);
    setErrorMsg('');
    setFeedback('');
    try {
      await updateAssignmentRecord(editingId, {
        title: editTitle,
        due_at: editDue,
        kind: editKind,
        completed: editCompleted,
      });
      setEditingId(null);
      setFeedback('Coursework record updated in Cloud Firestore.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to update coursework record.'
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggle = async (assignmentId: string) => {
    if (!isMentor) return;
    setErrorMsg('');
    try {
      await toggleAssignmentStatus(assignmentId);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to update completion status.'
      );
    }
  };

  const handleDelete = async (assignmentId: string) => {
    if (!isMentor) return;
    setErrorMsg('');
    setFeedback('');
    try {
      await deleteAssignment(assignmentId);
      setFeedback('Coursework record removed from Cloud Firestore.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to delete coursework record.'
      );
    }
  };

  const handleAddButtonClick = () => {
    if (!isMentor) return;
    setShowForm(true);
    window.setTimeout(() => titleInputRef.current?.focus(), 50);
  };

  const tabs: Array<{ key: FilterTab; label: string }> = [
    { key: 'all', label: `All (${counts.all})` },
    { key: 'Pending', label: `Pending (${counts.pending})` },
    { key: 'Overdue', label: `Overdue (${counts.overdue})` },
    { key: 'Completed', label: `Completed (${counts.completed})` },
  ];

  return (
    <>
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-headline text-headline-lg text-[#172D50] dark:text-[#F2F5FA]">
              {isMentor ? 'Mentor Assignment Management' : 'My Assignments & Quizzes'}
            </h1>
            {isMentor ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#24466F] text-[#DCE5F2] border border-[#7CA9DB]/35 dark:bg-[#1A3152] dark:text-[#A6C8EF] dark:border-[#304563] font-label text-label-sm">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Mentor-Controlled Authority
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#24466F] text-[#DCE5F2] border border-[#7CA9DB]/35 dark:bg-[#1A3152] dark:text-[#A6C8EF] dark:border-[#304563] font-label text-label-sm">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                Mentor-Controlled · Read-Only
              </span>
            )}
          </div>
          <p className="font-body text-body-md text-[#667386] dark:text-[#BAC8D9] mt-0.5">
            {isMentor
              ? `Create, edit, and verify coursework & quizzes for ${activeStudent.name} or your assigned cohort.`
              : 'Read-only coursework & quiz schedule managed by your class mentor across all 8 official GLA subjects.'}
          </p>
        </div>
        {isMentor && (
          <button
            type="button"
            onClick={handleAddButtonClick}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-[#172D50] hover:bg-[#24466F] dark:bg-[#76A9E0] dark:hover:bg-[#A6C8EF] text-white dark:text-[#0B1426] font-label text-label-lg font-semibold transition-colors duration-150 shrink-0 self-start sm:self-auto whitespace-nowrap"
          >
            <MaterialIcon name="add" className="text-title-lg" />
            <span>Add Coursework</span>
          </button>
        )}
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="p-gutter-sm rounded-md bg-[#C65353]/90 text-white border border-[#FFB4B4]/40 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <p className="font-body text-body-sm">{errorMsg}</p>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="p-gutter-sm rounded-md bg-[#24466F] text-white border border-[#A9C6E5]/35 dark:bg-[#1A3152] dark:text-[#A6C8EF] dark:border-[#76A9E0]/35 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
            <p className="font-body text-body-sm">{feedback}</p>
          </div>
          <button
            type="button"
            onClick={() => setFeedback('')}
            className="font-label text-label-sm hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Mentor-Only Create New Assignment / Quiz Form Card */}
      {isMentor && showForm && (
        <section className="glademic-card glademic-card-primary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <CardAmbientBackdrop variant={0} />
          <div className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                Create Assignment or Quiz
              </h2>
              <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9]">
                Assign to the inspected student or publish across every student linked to your cohort.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="font-label text-label-sm text-[#A9C6E5] hover:text-white dark:text-[#76A9E0] dark:hover:text-[#A6C8EF]"
            >
              Hide
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-end"
          >
            <div className="md:col-span-3">
              <label
                htmlFor="a-title"
                className="block font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9] mb-gutter-xs"
              >
                Title
              </label>
              <input
                ref={titleInputRef}
                id="a-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Karnaugh Map Sheet"
                className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-sm font-body text-body-md"
              />
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="a-subject"
                className="block font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9] mb-gutter-xs"
              >
                Official Subject
              </label>
              <select
                id="a-subject"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-sm font-body text-body-md"
              >
                {activeSubjectViews.map((v) => (
                  <option key={v.subject.id} value={v.subject.id} className="bg-[#193558] dark:bg-white text-white dark:text-[#172D50]">
                    {v.subject.course_code} · {v.subject.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="a-scope"
                className="block font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9] mb-gutter-xs"
              >
                Assign To
              </label>
              <select
                id="a-scope"
                value={targetScope}
                onChange={(e) =>
                  setTargetScope(e.target.value === 'cohort' ? 'cohort' : 'active')
                }
                className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-sm font-body text-body-md"
              >
                <option value="active" className="bg-[#193558] dark:bg-white text-white dark:text-[#172D50]">
                  {activeStudent.name}
                </option>
                {students.length > 1 && (
                  <option value="cohort" className="bg-[#193558] dark:bg-white text-white dark:text-[#172D50]">
                    All Assigned ({students.length})
                  </option>
                )}
              </select>
            </div>

            <div className="md:col-span-1">
              <label
                htmlFor="a-kind"
                className="block font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9] mb-gutter-xs"
              >
                Type
              </label>
              <select
                id="a-kind"
                value={kind}
                onChange={(e) =>
                  setKind(e.target.value === 'quiz' ? 'quiz' : 'assignment')
                }
                className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-sm font-body text-body-md"
              >
                <option value="assignment" className="bg-[#193558] dark:bg-white text-white dark:text-[#172D50]">Task</option>
                <option value="quiz" className="bg-[#193558] dark:bg-white text-white dark:text-[#172D50]">Quiz</option>
              </select>
            </div>

            <div className="md:col-span-3 flex items-end gap-gutter-sm">
              <div className="flex-1">
                <label
                  htmlFor="a-due"
                  className="block font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9] mb-gutter-xs"
                >
                  Due Date
                </label>
                <input
                  id="a-due"
                  type="date"
                  required
                  value={due}
                  onChange={(e) => setDue(e.target.value)}
                  className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-sm font-body text-body-md"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="px-gutter-md py-gutter-sm rounded bg-[#7CA9DB] hover:bg-[#A9C6E5] dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-md font-semibold transition-colors duration-150 shrink-0 whitespace-nowrap disabled:opacity-60"
              >
                {saving ? 'Saving' : 'Save'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Filter Tabs */}
      <section className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-xs">
          {tabs.map((tab) => {
            const active = activeFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveFilter(tab.key)}
                className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors duration-150 tabular-nums whitespace-nowrap ${
                  active
                    ? 'bg-[#172D50] dark:bg-[#76A9E0] text-white dark:text-[#0B1426] font-semibold'
                    : 'bg-[#24466F] border border-[#A9C6E5]/30 text-[#DCE5F2] hover:bg-[#365F8B] hover:text-white dark:bg-[#1A3152] dark:border-[#304563] dark:text-[#BAC8D9] dark:hover:bg-[#25466D]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Assignments List */}
      <section className="glademic-card glademic-card-secondary border rounded-md shadow-sm divide-y divide-[#A9C6E5]/20 dark:divide-[#304563]">
        <CardAmbientBackdrop variant={4} />
        {filteredAssignments.length === 0 ? (
          <div className="p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <p className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
              No assignments in this view
            </p>
            <p className="font-body text-body-md text-[#DCE5F2] dark:text-[#BAC8D9]">
              {isMentor
                ? 'Add a new assignment or quiz above, or switch status filters to view other coursework.'
                : 'Coursework assigned by your class mentor will appear here automatically.'}
            </p>
          </div>
        ) : (
          filteredAssignments.map((item) => {
            const isCompleted = item.status === 'Completed';
            const isEditing = isMentor && editingId === item.id;
            const badgeCls = isCompleted
              ? 'bg-[#7CA9DB]/25 text-[#DCE5F2] border border-[#A9C6E5]/35 dark:bg-[#E6F0FA] dark:text-[#172D50] dark:border-[#7CA9DB]/50'
              : item.status === 'Overdue'
              ? 'bg-[#C65353]/85 text-white border border-[#FFB4B4]/40'
              : 'bg-[#D69A38]/25 text-[#F7D794] border border-[#F2C97D]/40 dark:bg-[#FEF3C7] dark:text-[#92400E] dark:border-[#F59E0B]/40';

            if (isEditing) {
              return (
                <form
                  key={item.id}
                  onSubmit={handleSaveEdit}
                  className="p-gutter-md grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end bg-[#172D50]/35 dark:bg-[#F1F6FC]"
                >
                  <div className="sm:col-span-5">
                    <label className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#475569] mb-1">
                      Title
                    </label>
                    <input
                      type="text"
                      required
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#475569] mb-1">
                      Type
                    </label>
                    <select
                      value={editKind}
                      onChange={(e) =>
                        setEditKind(e.target.value === 'quiz' ? 'quiz' : 'assignment')
                      }
                      className="w-full rounded border glademic-card-input px-2 py-1.5 font-body text-body-sm"
                    >
                      <option value="assignment" className="bg-[#193558] dark:bg-white text-white dark:text-[#172D50]">Assignment</option>
                      <option value="quiz" className="bg-[#193558] dark:bg-white text-white dark:text-[#172D50]">Quiz</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-label text-label-sm text-[#DCE5F2] dark:text-[#475569] mb-1">
                      Due Date
                    </label>
                    <input
                      type="date"
                      required
                      value={editDue}
                      onChange={(e) => setEditDue(e.target.value)}
                      className="w-full rounded border glademic-card-input px-2 py-1.5 font-body text-xs"
                    />
                  </div>
                  <div className="sm:col-span-3 flex items-center justify-end gap-2">
                    <label className="inline-flex items-center gap-1.5 font-label text-label-sm text-white dark:text-[#172D50] mr-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editCompleted}
                        onChange={(e) => setEditCompleted(e.target.checked)}
                        className="rounded accent-[#7CA9DB] dark:accent-[#172D50]"
                      />
                      <span>Done</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-2.5 py-1.5 rounded glademic-card-nested border text-white dark:text-[#172D50] font-label text-label-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingEdit}
                      className="px-3 py-1.5 rounded bg-[#7CA9DB] hover:bg-[#A9C6E5] dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-sm font-semibold disabled:opacity-60"
                    >
                      {savingEdit ? 'Saving' : 'Save'}
                    </button>
                  </div>
                </form>
              );
            }

            return (
              <div
                key={item.id}
                className="p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md hover:bg-[#172D50]/25 dark:hover:bg-[#F1F6FC] transition-colors duration-150"
              >
                <div className="flex items-start gap-gutter-sm min-w-0">
                  {isMentor ? (
                    <input
                      type="checkbox"
                      checked={isCompleted}
                      onChange={() => void handleToggle(item.id)}
                      aria-label={`Mark ${item.title} completed`}
                      className="mt-1 rounded border-[#A9C6E5]/50 accent-[#7CA9DB] dark:accent-[#172D50] shrink-0"
                    />
                  ) : isCompleted ? (
                    <CheckCircle2
                      className="w-4 h-4 mt-1 text-[#A9C6E5] dark:text-[#76A9E0] shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <Clock
                      className={`w-4 h-4 mt-1 shrink-0 ${
                        item.status === 'Overdue'
                          ? 'text-[#FFB4B4] dark:text-[#FCA5A5]'
                          : 'text-[#F2C97D]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`font-title text-title-md ${
                        isCompleted
                          ? 'line-through text-[#A9C6E5]/75 dark:text-[#8E9FB8]'
                          : 'text-white dark:text-[#F2F5FA]'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                      {item.kind === 'quiz' ? 'Quiz' : 'Assignment'} · {item.subject} · Due {item.due}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-gutter-sm shrink-0">
                  <span
                    className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${badgeCls}`}
                  >
                    {item.status}
                  </span>
                  {isMentor && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(item)}
                        aria-label={`Edit ${item.title}`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded border border-[#A9C6E5]/30 dark:border-[#CBD8E8] text-[#DCE5F2] dark:text-[#475569] hover:bg-[#365F8B] hover:text-white dark:hover:bg-[#E2ECF7] dark:hover:text-[#172D50] transition-colors duration-150"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        aria-label={`Delete ${item.title}`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded border border-[#A9C6E5]/30 dark:border-[#CBD8E8] text-[#DCE5F2] dark:text-[#475569] hover:bg-[#C65353]/85 hover:text-white dark:hover:bg-[#C65353] dark:hover:text-white hover:border-[#FFB4B4]/40 transition-colors duration-150"
                      >
                        <MaterialIcon name="delete" className="text-title-md" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </section>
    </>
  );
}
