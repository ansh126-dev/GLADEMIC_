import React, { useMemo } from 'react';
import { useGlademic } from '../../context/GlademicContext';
import { MaterialIcon } from '../common/MaterialIcon';
import { NoAssignedStudentState } from '../common/NoAssignedStudentState';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'];

export function OverviewView() {
  const {
    role,
    activeStudent,
    activeSubjectViews,
    attendanceTarget,
    setRoute,
    openSubjectDetails,
    openStudySession,
    toggleAssignmentStatus,
    inProgressPriorities,
    togglePriorityInProgress,
    globalSearch,
  } = useGlademic();

  const metrics = useMemo(() => {
    const subs = activeStudent?.subjects ?? [];
    const assignments = activeStudent?.assignments ?? [];
    const attSubs = subs.filter((s) => s.total > 0);
    const avgAtt =
      attSubs.length > 0
        ? Math.round(
            attSubs.reduce((sum, s) => sum + (s.present / s.total) * 100, 0) /
              attSubs.length
          )
        : null;

    const markViews = activeSubjectViews.filter((v) => v.marksRecords.length > 0);
    const avgMarks =
      markViews.length > 0
        ? Math.round(
            markViews.reduce((sum, v) => sum + (v.marksPercentage ?? 0), 0) /
              markViews.length
          )
        : null;

    const pendingCount = assignments.filter((a) => a.status !== 'Completed').length;
    const completedCount = assignments.filter((a) => a.status === 'Completed').length;
    const overdueCount = assignments.filter((a) => a.status === 'Overdue').length;

    const belowTargetSubjects = subs.filter(
      (s) => s.total > 0 && Math.round((s.present / s.total) * 100) < (s.targetAttendance ?? attendanceTarget)
    );

    return {
      avgAtt,
      avgMarks,
      pendingCount,
      completedCount,
      overdueCount,
      belowTargetSubjects,
    };
  }, [activeStudent, activeSubjectViews, attendanceTarget]);

  const totalWeeklyHrs = useMemo(
    () =>
      (activeStudent?.weeklyHours ?? []).reduce((sum, h) => sum + h, 0).toFixed(1),
    [activeStudent?.weeklyHours]
  );

  const maxWeeklyBar = useMemo(
    () => Math.max(4.4, ...(activeStudent?.weeklyHours ?? [0])),
    [activeStudent?.weeklyHours]
  );

  const filteredSubjects = useMemo(() => {
    const subs = activeStudent?.subjects ?? [];
    const q = globalSearch.trim().toLowerCase();
    if (!q) return subs;
    return subs.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.courseCode || '').toLowerCase().includes(q) ||
        (s.facultyName || '').toLowerCase().includes(q)
    );
  }, [activeStudent?.subjects, globalSearch]);

  const topDeadlines = useMemo(() => {
    const assignments = activeStudent?.assignments ?? [];
    const incomplete = assignments.filter((a) => a.status !== 'Completed');
    const completed = assignments.filter((a) => a.status === 'Completed');
    return [...incomplete, ...completed].slice(0, 3);
  }, [activeStudent?.assignments]);

  const priorities = useMemo(() => {
    const subs = activeStudent?.subjects ?? [];
    const sorted = [...subs].sort((a, b) => {
      const aPct = a.total > 0 ? a.present / a.total : 1;
      const bPct = b.total > 0 ? b.present / b.total : 1;
      return aPct - bPct;
    });
    const durations = [60, 45, 30];
    return sorted.slice(0, 3).map((sub, idx) => {
      const pct = sub.total > 0 ? Math.round((sub.present / sub.total) * 100) : 0;
      const mins = durations[idx] ?? 30;
      return {
        key: `prio-${idx + 1}`,
        subject: sub.name,
        detail:
          sub.total > 0
            ? `Attendance ${pct}% · ${mins} min`
            : `No attendance data · ${mins} min`,
        minutes: mins,
        isAlert: sub.total > 0 && pct < (sub.targetAttendance ?? attendanceTarget),
      };
    });
  }, [activeStudent?.subjects, attendanceTarget]);

  if (!activeStudent) {
    return <NoAssignedStudentState />;
  }

  const attBuffer = metrics.avgAtt !== null ? metrics.avgAtt - attendanceTarget : null;
  const overdueAssignment = activeStudent.assignments.find(
    (a) => a.status === 'Overdue'
  );

  return (
    <>
      {/* Hero Greeting & Primary Action */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-[#172D50] dark:text-[#F2F5FA] text-balance">
            {role === 'mentor'
              ? `Mentor Overview · ${activeStudent.name}`
              : `Welcome, ${activeStudent.name}`}
          </h1>
          <p className="font-body text-body-md text-[#667386] dark:text-[#BAC8D9] text-pretty">
            {role === 'mentor'
              ? `Inspecting ${activeStudent.name} (${activeStudent.rollNo}) · B.Tech Semester I`
              : 'Your Academics. Your Growth. Your GLA Journey. · B.Tech Semester I'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={() => setRoute('progress')}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-[#365F8B] hover:bg-[#24466F] text-white dark:bg-[#1A3152] dark:hover:bg-[#25466D] dark:text-[#F2F5FA] border border-[#24466F]/25 dark:border-[#304563] font-label text-label-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CA9DB] transition-colors duration-150 whitespace-nowrap"
          >
            <MaterialIcon name="insights" className="text-title-lg" />
            <span>View Academic Progress</span>
          </button>

          <button
            type="button"
            onClick={() => openStudySession()}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-[#172D50] hover:bg-[#24466F] dark:bg-[#76A9E0] dark:hover:bg-[#A6C8EF] text-white dark:text-[#0B1426] font-label text-label-lg font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CA9DB] transition-colors duration-150 whitespace-nowrap"
          >
            <MaterialIcon name="play_arrow" className="text-title-lg" />
            <span>Start Study Session</span>
          </button>
        </div>
      </section>

      {/* 4 Key KPI Summary Cards */}
      <section
        aria-label="Academic summary metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch"
      >
        {/* KPI 1: Total Subjects (Primary Deep Blue) */}
        <article className="glademic-card glademic-card-primary h-full border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-md">
          <CardAmbientBackdrop variant={0} />
          <header className="flex items-start justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-md text-[#DCE5F2] dark:text-[#BAC8D9]">
                Total Subjects
              </h2>
              <p className="font-body text-body-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                B.Tech Sem I
              </p>
            </div>
            <div className="w-9 h-9 rounded bg-[#365F8B] dark:bg-[#EBF2FA] text-[#A9C6E5] dark:text-[#24466F] border border-[#A9C6E5]/25 dark:border-[#C5D8EE] flex items-center justify-center shrink-0">
              <MaterialIcon name="library_books" className="text-title-lg" />
            </div>
          </header>
          <div className="flex items-center justify-between gap-gutter-sm">
            <p className="font-headline text-display-lg text-white dark:text-[#F2F5FA] tabular-nums">
              {activeStudent.subjects.length}
            </p>
            <span className="font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] tabular-nums">
              Theory &amp; Lab
            </span>
          </div>
        </article>

        {/* KPI 2: Overall Attendance (Secondary Steel Blue) */}
        <article className="glademic-card glademic-card-secondary h-full border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-md">
          <CardAmbientBackdrop variant={1} />
          <header className="flex items-start justify-between gap-gutter-xs">
            <div>
              <h2 className="font-label text-label-lg text-[#DCE5F2] dark:text-[#BAC8D9]">
                Overall Attendance
              </h2>
              <p className="font-body text-body-sm text-[#A9C6E5] dark:text-[#9CB3CF] tabular-nums">
                Target {attendanceTarget}%
              </p>
            </div>
            <span
              role="status"
              className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm shrink-0 ${
                metrics.avgAtt === null
                  ? 'bg-[#172D50]/55 text-[#DCE5F2] border border-[#A9C6E5]/25 dark:bg-[#EEF4FB] dark:text-[#475569] dark:border-[#CBD8E8]'
                  : metrics.avgAtt >= attendanceTarget
                  ? 'bg-[#7CA9DB]/25 text-white border border-[#A9C6E5]/40 dark:bg-[#E6F0FA] dark:text-[#172D50] dark:border-[#7CA9DB]/50'
                  : 'bg-[#C65353]/85 text-white border border-[#FFB4B4]/40'
              }`}
            >
              {metrics.avgAtt === null
                ? 'No data'
                : metrics.avgAtt >= attendanceTarget
                ? 'On Track'
                : 'Below Target'}
            </span>
          </header>
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <p className="font-headline text-display-lg text-white dark:text-[#F2F5FA] tabular-nums">
                {metrics.avgAtt !== null ? `${metrics.avgAtt}%` : '—'}
              </p>
              {attBuffer !== null ? (
                <span
                  className={`font-label text-label-sm tabular-nums ${
                    attBuffer >= 0
                      ? 'text-[#A9C6E5] dark:text-[#A6C8EF]'
                      : 'text-[#FFB4B4] dark:text-[#FCA5A5]'
                  }`}
                >
                  {attBuffer >= 0 ? `+${attBuffer}% buffer` : `${attBuffer}% gap`}
                </span>
              ) : (
                <span className="font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                  No attendance data
                </span>
              )}
            </div>
            <div
              className="w-full h-2 rounded-full bg-[#172D50]/65 dark:bg-[#E2EBF5] overflow-hidden"
              role="progressbar"
              aria-valuenow={metrics.avgAtt ?? 0}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Overall attendance ${metrics.avgAtt ?? 0} percent`}
            >
              <div
                className={`h-full rounded-full ${
                  metrics.avgAtt === null
                    ? 'bg-[#172D50]/45 dark:bg-[#CBD8E8]'
                    : metrics.avgAtt >= attendanceTarget
                    ? 'bg-[#A9C6E5] dark:bg-[#24466F]'
                    : 'bg-[#C65353]'
                }`}
                style={{ width: `${metrics.avgAtt ?? 0}%` }}
              />
            </div>
          </div>
        </article>

        {/* KPI 3: Average Marks (Primary Deep Blue) */}
        <article className="glademic-card glademic-card-primary h-full border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-md">
          <CardAmbientBackdrop variant={2} />
          <header className="flex items-start justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-md text-[#DCE5F2] dark:text-[#BAC8D9]">
                Average Marks
              </h2>
              <p className="font-body text-body-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                8 Subjects Avg
              </p>
            </div>
            <div className="w-9 h-9 rounded bg-[#365F8B] dark:bg-[#EBF2FA] text-[#A9C6E5] dark:text-[#24466F] border border-[#A9C6E5]/25 dark:border-[#C5D8EE] flex items-center justify-center shrink-0">
              <MaterialIcon name="grade" className="text-title-lg" />
            </div>
          </header>
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <p className="font-headline text-display-lg text-white dark:text-[#F2F5FA] tabular-nums">
                {metrics.avgMarks !== null ? `${metrics.avgMarks}%` : '—'}
              </p>
              <span className="font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] tabular-nums">
                {metrics.avgMarks !== null ? 'B.Tech Sem I' : 'No marks available'}
              </span>
            </div>
            <div
              className="w-full h-2 rounded-full bg-[#172D50]/65 dark:bg-[#E2EBF5] overflow-hidden"
              role="progressbar"
              aria-valuenow={metrics.avgMarks ?? 0}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Average marks ${metrics.avgMarks ?? 0} percent`}
            >
              <div
                className={`h-full rounded-full ${
                  metrics.avgMarks === null
                    ? 'bg-[#172D50]/45 dark:bg-[#CBD8E8]'
                    : 'bg-[#7CA9DB] dark:bg-[#24466F]'
                }`}
                style={{ width: `${metrics.avgMarks ?? 0}%` }}
              />
            </div>
          </div>
        </article>

        {/* KPI 4: Pending Assignments (Secondary Steel Blue) */}
        <article className="glademic-card glademic-card-secondary h-full border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-md">
          <CardAmbientBackdrop variant={3} />
          <header className="flex items-start justify-between gap-gutter-xs">
            <div>
              <h2 className="font-label text-label-lg text-[#DCE5F2] dark:text-[#BAC8D9]">
                Pending Work
              </h2>
              <p className="font-body text-body-sm text-[#A9C6E5] dark:text-[#9CB3CF] tabular-nums">
                {metrics.completedCount} Completed
              </p>
            </div>
            <span
              role="status"
              className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm shrink-0 ${
                metrics.overdueCount > 0
                  ? 'bg-[#C65353]/85 text-white border border-[#FFB4B4]/40'
                  : 'bg-[#7CA9DB]/25 text-white border border-[#A9C6E5]/40 dark:bg-[#E6F0FA] dark:text-[#172D50] dark:border-[#7CA9DB]/50'
              }`}
            >
              {metrics.overdueCount > 0
                ? `${metrics.overdueCount} Overdue`
                : 'On Schedule'}
            </span>
          </header>
          <div className="flex items-center justify-between gap-gutter-sm">
            <p className="font-headline text-display-lg text-white dark:text-[#F2F5FA] tabular-nums">
              {metrics.pendingCount}
            </p>
            <button
              type="button"
              onClick={() => setRoute('assignments')}
              className="font-label text-label-md text-[#A9C6E5] hover:text-white dark:text-[#24466F] dark:hover:text-[#172D50] transition-colors duration-150"
            >
              Review queue →
            </button>
          </div>
        </article>
      </section>

      {/* Main 12-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left 7 Columns */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
          {/* Weekly Study Activity Card (Primary Deep Blue) */}
          <section className="glademic-card glademic-card-primary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={4} />
            <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                  Weekly Study Activity
                </h2>
                <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                  Focused study hours logged across all 8 subjects
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="font-headline text-headline-sm text-white dark:text-[#F2F5FA] tabular-nums">
                  {totalWeeklyHrs} hrs
                </p>
                <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#BAC8D9] tabular-nums">
                  {Number(totalWeeklyHrs) > 0 ? 'Logged this week' : 'Start a study session'}
                </p>
              </div>
            </header>

            <div className="pt-gutter-sm">
              <div className="grid grid-cols-7 gap-gutter-sm items-end h-44 pt-gutter-md border-b border-[#A9C6E5]/25 dark:border-[#304563] pb-gutter-sm">
                {activeStudent.weeklyHours.map((hrs, idx) => {
                  const pct = Math.min(100, Math.round((hrs / maxWeeklyBar) * 100));
                  const isToday = idx === 6;
                  const isPeak = idx === 3;
                  return (
                    <div
                      key={DAY_LABELS[idx]}
                      className="flex flex-col items-center justify-end h-full gap-gutter-xs"
                    >
                      <span
                        className={`font-label text-label-sm tabular-nums ${
                          isToday ? 'text-[#F2C97D] font-semibold' : 'text-[#DCE5F2] dark:text-[#BAC8D9]'
                        }`}
                      >
                        {hrs}h
                      </span>
                      <div
                        className={`w-full max-w-[36px] rounded-t transition-colors duration-150 ${
                          hrs === 0
                            ? 'bg-[#172D50]/50 dark:bg-[#E2EBF5]'
                            : isToday
                            ? 'bg-[#F2C97D] dark:bg-[#D69A38]'
                            : isPeak
                            ? 'bg-[#A9C6E5] hover:bg-white dark:bg-[#172D50] dark:hover:bg-[#24466F]'
                            : 'bg-[#7CA9DB]/80 hover:bg-[#A9C6E5] dark:bg-[#365F8B] dark:hover:bg-[#24466F]'
                        }`}
                        style={{ height: `${Math.max(12, pct)}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-7 gap-gutter-sm pt-gutter-xs text-center">
                {DAY_LABELS.map((day, idx) => (
                  <span
                    key={day}
                    className={`font-label text-label-sm ${
                      idx === 6 ? 'text-[#F2C97D] font-semibold' : 'text-[#DCE5F2] dark:text-[#BAC8D9]'
                    }`}
                  >
                    {day}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Subject-Wise Performance Overview (Secondary Steel Blue) */}
          <section className="glademic-card glademic-card-secondary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={5} />
            <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                  Subject-wise Performance
                </h2>
                <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                  All 8 official B.Tech subjects · Target attendance {attendanceTarget}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoute('subjects')}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded glademic-card-nested border text-white dark:text-[#172D50] hover:bg-[#172D50]/75 dark:hover:bg-[#E2ECF7] font-label text-label-md transition-colors duration-150 whitespace-nowrap"
              >
                <MaterialIcon name="tune" className="text-title-md" />
                <span>Academic Details</span>
              </button>
            </header>

            <div className="divide-y divide-[#A9C6E5]/20 dark:divide-[#304563]">
              {filteredSubjects.map((sub) => {
                const view = activeSubjectViews.find((v) => v.subject.id === sub.id);
                const hasAtt = sub.total > 0;
                const attPct = hasAtt ? Math.round((sub.present / sub.total) * 100) : 0;
                const hasMarks = (view?.marksRecords.length ?? 0) > 0 && sub.maxMarks > 0;
                const marksPct = hasMarks ? Math.round((sub.marks / sub.maxMarks) * 100) : 0;
                const effTarget = sub.targetAttendance ?? attendanceTarget;
                const isBelow = hasAtt && attPct < effTarget;
                const isBorderline = hasAtt && attPct === effTarget;

                return (
                  <div
                    key={sub.id}
                    className={`py-gutter-sm px-gutter-sm -mx-gutter-sm rounded flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md transition-colors duration-150 ${
                      isBelow
                        ? 'bg-[#C65353]/22 dark:bg-[#FEF2F2]'
                        : 'hover:bg-[#172D50]/28 dark:hover:bg-[#F1F6FC]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openSubjectDetails(sub.id)}
                      className="min-w-0 flex-1 text-left group"
                    >
                      <div className="flex items-center gap-gutter-sm flex-wrap">
                        {sub.courseCode && (
                          <span className="font-mono text-xs text-[#A9C6E5] dark:text-[#24466F]">
                            {sub.courseCode}
                          </span>
                        )}
                        <h3 className="font-title text-title-md text-white dark:text-[#172D50] group-hover:text-[#A9C6E5] dark:group-hover:text-[#24466F]">
                          {sub.name}
                        </h3>
                        {isBelow && (
                          <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-[#C65353]/85 text-white border border-[#FFB4B4]/40 font-label text-label-sm">
                            Below {effTarget}% Target
                          </span>
                        )}
                      </div>
                      <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9] tabular-nums">
                        {hasAtt ? `${sub.present} / ${sub.total} classes attended` : 'No attendance data'} · {sub.facultyName || sub.note}
                      </p>
                    </button>

                    <div className="flex flex-wrap items-center gap-gutter-md shrink-0">
                      <div className="w-28">
                        <div className="flex items-center justify-between mb-gutter-xs">
                          <span className="font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                            Attend.
                          </span>
                          <span
                            className={`font-label text-label-sm tabular-nums ${
                              !hasAtt
                                ? 'text-[#DCE5F2] dark:text-[#BAC8D9]'
                                : isBelow
                                ? 'text-[#FFB4B4] dark:text-[#FCA5A5]'
                                : isBorderline
                                ? 'text-[#F2C97D]'
                                : 'text-[#A9C6E5] dark:text-[#A6C8EF]'
                            }`}
                          >
                            {hasAtt ? `${attPct}% / ${effTarget}%` : 'No data'}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#172D50]/65 dark:bg-[#E2EBF5] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              !hasAtt
                                ? 'bg-[#172D50]/45 dark:bg-[#CBD8E8]'
                                : isBelow
                                ? 'bg-[#C65353]'
                                : isBorderline
                                ? 'bg-[#F2C97D] dark:bg-[#D69A38]'
                                : 'bg-[#7CA9DB] dark:bg-[#24466F]'
                            }`}
                            style={{ width: `${attPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="w-24">
                        <div className="flex items-center justify-between mb-gutter-xs">
                          <span className="font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                            Marks
                          </span>
                          <span className="font-label text-label-sm text-white dark:text-[#F2F5FA] tabular-nums">
                            {hasMarks ? `${marksPct}%` : 'No data'}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#172D50]/65 dark:bg-[#E2EBF5] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              !hasMarks
                                ? 'bg-[#172D50]/45 dark:bg-[#CBD8E8]'
                                : marksPct >= 88
                                ? 'bg-[#A9C6E5] dark:bg-[#172D50]'
                                : 'bg-[#7CA9DB] dark:bg-[#365F8B]'
                            }`}
                            style={{ width: `${marksPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right 5 Columns */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
          {/* Today's Study Priorities (Secondary Steel Blue) */}
          <section className="glademic-card glademic-card-secondary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={1} />
            <header className="flex items-start justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                  Today&apos;s Study Priorities
                </h2>
                <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                  Subjects requiring immediate attention
                </p>
              </div>
              <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-[#172D50]/60 text-[#A9C6E5] border border-[#A9C6E5]/25 dark:bg-[#EEF4FB] dark:text-[#172D50] dark:border-[#C5D8EE] font-label text-label-sm tabular-nums shrink-0">
                2h 15m plan
              </span>
            </header>

            <div className="flex flex-col gap-gutter-sm">
              {priorities.map((p, idx) => {
                const active = Boolean(inProgressPriorities[p.key]);
                return (
                  <div
                    key={p.key}
                    className="p-gutter-sm rounded glademic-card-nested border flex flex-col gap-gutter-xs"
                  >
                    <p className="font-title text-label-lg text-white dark:text-[#F2F5FA]">
                      {p.subject}
                    </p>
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <p
                        className={`font-body text-body-sm tabular-nums ${
                          p.isAlert
                            ? 'text-[#FFB4B4] dark:text-[#FCA5A5]'
                            : 'text-[#DCE5F2] dark:text-[#BAC8D9]'
                        }`}
                      >
                        {p.detail}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          togglePriorityInProgress(p.key);
                          if (!active) {
                            openStudySession(p.subject, p.minutes);
                          }
                        }}
                        className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded font-label text-label-sm transition-colors duration-150 shrink-0 whitespace-nowrap ${
                          active
                            ? 'bg-[#F2C97D] text-[#172D50] dark:bg-[#D69A38] dark:text-white font-semibold'
                            : idx === 0
                            ? 'bg-[#7CA9DB] text-[#172D50] hover:bg-[#A9C6E5] dark:bg-[#172D50] dark:text-white dark:hover:bg-[#24466F] font-semibold'
                            : 'bg-[#24466F] text-white border border-[#A9C6E5]/35 hover:bg-[#7CA9DB] hover:text-[#172D50] dark:bg-[#24466F] dark:text-white dark:border-[#24466F] dark:hover:bg-[#172D50]'
                        }`}
                      >
                        <MaterialIcon
                          name={active ? 'timer' : 'play_arrow'}
                          className="text-title-md"
                        />
                        <span>{active ? 'In Progress' : 'Start Studying'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Upcoming Deadlines (Primary Deep Blue) */}
          <section className="glademic-card glademic-card-primary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={3} />
            <header className="flex items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                  Upcoming Deadlines
                </h2>
                <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9] tabular-nums">
                  {role === 'mentor'
                    ? `${metrics.pendingCount} pending · Manage or mark completed`
                    : `${metrics.pendingCount} pending · Managed by your class mentor`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoute('assignments')}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded glademic-card-nested border text-white dark:text-[#172D50] hover:bg-[#365F8B] dark:hover:bg-[#E2ECF7] font-label text-label-md transition-colors duration-150 shrink-0 whitespace-nowrap"
              >
                <MaterialIcon
                  name={role === 'mentor' ? 'add' : 'arrow_forward'}
                  className="text-title-md"
                />
                <span>{role === 'mentor' ? 'Add Assignment' : 'View All'}</span>
              </button>
            </header>

            <ul className="flex flex-col gap-gutter-sm">
              {topDeadlines.map((item) => {
                const isDone = item.status === 'Completed';
                const badgeCls = isDone
                  ? 'bg-[#7CA9DB]/25 text-[#DCE5F2] border border-[#A9C6E5]/35 dark:bg-[#E6F0FA] dark:text-[#172D50] dark:border-[#7CA9DB]/50'
                  : item.status === 'Overdue'
                  ? 'bg-[#C65353]/85 text-white border border-[#FFB4B4]/40'
                  : item.due === 'Tomorrow'
                  ? 'bg-[#D69A38]/25 text-[#F7D794] border border-[#F2C97D]/40 dark:bg-[#FEF3C7] dark:text-[#92400E] dark:border-[#F59E0B]/40'
                  : 'bg-[#172D50]/60 text-[#DCE5F2] border border-[#A9C6E5]/25 dark:bg-[#EEF4FB] dark:text-[#172D50] dark:border-[#C5D8EE]';

                return (
                  <li
                    key={item.id}
                    className="p-gutter-sm rounded glademic-card-nested border flex items-center justify-between gap-gutter-sm"
                  >
                    {role === 'mentor' ? (
                      <label className="flex items-center gap-gutter-sm min-w-0 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isDone}
                          onChange={() => void toggleAssignmentStatus(item.id)}
                          className="rounded border-[#A9C6E5]/50 accent-[#7CA9DB] dark:accent-[#172D50] shrink-0"
                          aria-label={`Mark ${item.title} completed`}
                        />
                        <div className="min-w-0">
                          <p
                            className={`font-title text-title-md truncate ${
                              isDone
                                ? 'line-through text-[#A9C6E5]/75 dark:text-[#8E9FB8]'
                                : 'text-white dark:text-[#F2F5FA]'
                            }`}
                          >
                            {item.title}
                          </p>
                          <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9] truncate">
                            {item.subject}
                          </p>
                        </div>
                      </label>
                    ) : (
                      <div className="flex items-center gap-gutter-sm min-w-0">
                        <MaterialIcon
                          name={
                            isDone
                              ? 'check_circle'
                              : item.status === 'Overdue'
                              ? 'error'
                              : 'assignment'
                          }
                          className={`text-title-md shrink-0 ${
                            isDone
                              ? 'text-[#A9C6E5] dark:text-[#76A9E0]'
                              : item.status === 'Overdue'
                              ? 'text-[#FFB4B4] dark:text-[#FCA5A5]'
                              : 'text-[#F2C97D]'
                          }`}
                        />
                        <div className="min-w-0">
                          <p
                            className={`font-title text-title-md truncate ${
                              isDone
                                ? 'line-through text-[#A9C6E5]/75 dark:text-[#8E9FB8]'
                                : 'text-white dark:text-[#F2F5FA]'
                            }`}
                          >
                            {item.title}
                          </p>
                          <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9] truncate">
                            {item.subject}
                          </p>
                        </div>
                      </div>
                    )}
                    <span
                      className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm shrink-0 tabular-nums ${badgeCls}`}
                    >
                      {item.status === 'Completed'
                        ? 'Completed'
                        : item.status === 'Overdue'
                        ? 'Overdue'
                        : item.due}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* AI Study Recommendations Widget (Midnight Blue / Navy Card) */}
          <article className="glademic-card glademic-card-midnight border text-white rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={2} tone="navy" />
            <header className="flex items-start justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <div className="w-9 h-9 rounded bg-[#365F8B] dark:bg-[#172D50] text-[#A9C6E5] dark:text-white flex items-center justify-center shrink-0">
                  <MaterialIcon name="auto_awesome" className="text-title-lg" />
                </div>
                <div>
                  <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                    AI Study Recommendations
                  </h2>
                  <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#BAC8D9]">
                    {role === 'mentor'
                      ? `Live insights for ${activeStudent.name}`
                      : 'Live insights from your GLA record'}
                  </p>
                </div>
              </div>
            </header>

            <ul className="flex flex-col gap-gutter-sm">
              {metrics.belowTargetSubjects.length > 0 ? (
                <li className="p-gutter-sm rounded bg-[#24466F]/80 dark:bg-[#C3D2E3] border border-[#A9C6E5]/25 dark:border-[#A4B9D1] flex items-start gap-gutter-sm">
                  <MaterialIcon name="warning" className="text-[#F2C97D] text-title-lg shrink-0" />
                  <p className="font-body text-body-sm text-white dark:text-[#F2F5FA]">
                    {metrics.belowTargetSubjects[0].name} is at{' '}
                    {metrics.belowTargetSubjects[0].total > 0
                      ? Math.round(
                          (metrics.belowTargetSubjects[0].present /
                            metrics.belowTargetSubjects[0].total) *
                            100
                        )
                      : 0}
                    %. Attend upcoming classes to cross the {attendanceTarget}% target.
                  </p>
                </li>
              ) : (
                <li className="p-gutter-sm rounded bg-[#24466F]/80 dark:bg-[#C3D2E3] border border-[#A9C6E5]/25 dark:border-[#A4B9D1] flex items-start gap-gutter-sm">
                  <MaterialIcon name="check_circle" className="text-[#A9C6E5] dark:text-[#76A9E0] text-title-lg shrink-0" />
                  <p className="font-body text-body-sm text-white dark:text-[#F2F5FA]">
                    All 8 official subjects are meeting the {attendanceTarget}% attendance threshold.
                  </p>
                </li>
              )}

              <li className="p-gutter-sm rounded bg-[#24466F]/80 dark:bg-[#C3D2E3] border border-[#A9C6E5]/25 dark:border-[#A4B9D1] flex items-start gap-gutter-sm">
                <MaterialIcon name="schedule" className="text-[#A9C6E5] dark:text-[#76A9E0] text-title-lg shrink-0" />
                <p className="font-body text-body-sm text-white dark:text-[#F2F5FA]">
                  {overdueAssignment
                    ? `Submit the overdue ${overdueAssignment.title} for ${overdueAssignment.subject} today.`
                    : `All urgent overdue work is cleared. ${metrics.pendingCount} pending tasks remain.`}
                </p>
              </li>
            </ul>

            <footer className="pt-gutter-xs flex items-center justify-end">
              <button
                type="button"
                onClick={() => setRoute('assistant')}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-[#7CA9DB] text-[#172D50] font-label text-label-md font-semibold hover:bg-[#A9C6E5] dark:bg-[#172D50] dark:text-white dark:hover:bg-[#24466F] transition-colors duration-150 w-full sm:w-auto whitespace-nowrap"
              >
                <MaterialIcon name="chat" className="text-title-md" />
                <span>Open AI Study Assistant</span>
              </button>
            </footer>
          </article>
        </div>
      </div>
    </>
  );
}
