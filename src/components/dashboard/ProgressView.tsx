import React, { useMemo } from 'react';
import { useGlademic } from '../../context/GlademicContext';
import { NoAssignedStudentState } from '../common/NoAssignedStudentState';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

export function ProgressView() {
  const {
    role,
    activeStudent,
    activeSubjectViews,
    attendanceTarget,
    globalSearch,
    openSubjectDetails,
  } = useGlademic();

  const stats = useMemo(() => {
    const subs = activeStudent?.subjects ?? [];
    const attViews = activeSubjectViews.filter((v) => v.attendancePercentage !== null);
    const avgAtt =
      attViews.length > 0
        ? Math.round(
            attViews.reduce((sum, v) => sum + (v.attendancePercentage ?? 0), 0) /
              attViews.length
          )
        : null;

    const markViews = activeSubjectViews.filter((v) => v.marksPercentage !== null);
    const avgMarks =
      markViews.length > 0
        ? Math.round(
            markViews.reduce((sum, v) => sum + (v.marksPercentage ?? 0), 0) /
              markViews.length
          )
        : null;

    const belowCount = activeSubjectViews.filter(
      (v) => v.attendancePercentage !== null && v.targetMet === false
    ).length;

    const weeklyHoursTotal = Number(
      (activeStudent?.weeklyHours ?? []).reduce((sum, h) => sum + h, 0).toFixed(1)
    );
    const totalAssignments = activeStudent?.assignments.length ?? 0;
    const completedAssignments = (activeStudent?.assignments ?? []).filter(
      (a) => a.status === 'Completed'
    ).length;
    const totalPresent = subs.reduce((sum, s) => sum + s.present, 0);
    const totalClasses = subs.reduce((sum, s) => sum + s.total, 0);

    return {
      avgAtt,
      avgMarks,
      belowCount,
      weeklyHoursTotal,
      totalAssignments,
      completedAssignments,
      totalPresent,
      totalClasses,
    };
  }, [activeStudent, activeSubjectViews]);

  const filteredViews = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return activeSubjectViews;
    return activeSubjectViews.filter(
      (v) =>
        v.subject.name.toLowerCase().includes(q) ||
        v.subject.course_code.toLowerCase().includes(q)
    );
  }, [activeSubjectViews, globalSearch]);

  if (!activeStudent) {
    return <NoAssignedStudentState />;
  }

  return (
    <>
      <section>
        <h1 className="font-headline text-headline-lg text-[#172D50] dark:text-[#F2F5FA]">
          {role === 'mentor'
            ? `Academic Progress · ${activeStudent.name}`
            : 'Academic Progress'}
        </h1>
        <p className="font-body text-body-md text-[#667386] dark:text-[#BAC8D9]">
          Attendance vs. {attendanceTarget}% target, assessment marks comparison, and semester trends across all 8 official subjects
        </p>
      </section>

      {/* Summary KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch">
        <article className="glademic-card glademic-card-primary h-full border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-sm">
          <CardAmbientBackdrop variant={0} />
          <span className="font-label text-label-lg text-[#DCE5F2] dark:text-[#BAC8D9]">
            Overall Attendance
          </span>
          <div className="flex items-center justify-between gap-2">
            <p className="font-headline text-display-lg text-white dark:text-[#F2F5FA] tabular-nums">
              {stats.avgAtt !== null ? `${stats.avgAtt}%` : '—'}
            </p>
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-[#172D50]/60 text-[#A9C6E5] border border-[#A9C6E5]/25 dark:bg-[#EEF4FB] dark:text-[#172D50] dark:border-[#C5D8EE] font-label text-label-sm tabular-nums whitespace-nowrap">
              {stats.avgAtt !== null ? `Target ${attendanceTarget}%` : 'No data'}
            </span>
          </div>
        </article>

        <article className="glademic-card glademic-card-secondary h-full border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-sm">
          <CardAmbientBackdrop variant={1} />
          <span className="font-label text-label-lg text-[#DCE5F2] dark:text-[#BAC8D9]">
            Average Marks
          </span>
          <div className="flex items-center justify-between gap-2">
            <p className="font-headline text-display-lg text-white dark:text-[#F2F5FA] tabular-nums">
              {stats.avgMarks !== null ? `${stats.avgMarks}%` : '—'}
            </p>
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-[#172D50]/60 text-[#A9C6E5] border border-[#A9C6E5]/25 dark:bg-[#EEF4FB] dark:text-[#172D50] dark:border-[#C5D8EE] font-label text-label-sm whitespace-nowrap">
              {stats.avgMarks !== null
                ? `${activeSubjectViews.length} Subjects`
                : 'No marks'}
            </span>
          </div>
        </article>

        <article className="glademic-card glademic-card-primary h-full border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-sm">
          <CardAmbientBackdrop variant={2} />
          <span className="font-label text-label-lg text-[#DCE5F2] dark:text-[#BAC8D9]">
            Below Target
          </span>
          <div className="flex items-center justify-between gap-2">
            <p className="font-headline text-display-lg text-white dark:text-[#F2F5FA] tabular-nums">
              {stats.belowCount}
            </p>
            <span
              className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${
                stats.belowCount > 0
                  ? 'bg-[#C65353]/85 text-white border border-[#FFB4B4]/40'
                  : 'bg-[#7CA9DB]/25 text-white border border-[#A9C6E5]/40 dark:bg-[#E6F0FA] dark:text-[#172D50] dark:border-[#7CA9DB]/50'
              }`}
            >
              {stats.belowCount > 0 ? 'Needs Focus' : 'All Clear'}
            </span>
          </div>
        </article>

        <article className="glademic-card glademic-card-secondary h-full border rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-sm">
          <CardAmbientBackdrop variant={3} />
          <span className="font-label text-label-lg text-[#DCE5F2] dark:text-[#BAC8D9]">
            Weekly Study Logged
          </span>
          <div className="flex items-center justify-between gap-2">
            <p className="font-headline text-display-lg text-white dark:text-[#F2F5FA] tabular-nums">
              {stats.weeklyHoursTotal}h
            </p>
            <span className="px-gutter-sm py-gutter-xs rounded-full bg-[#172D50]/60 text-[#A9C6E5] border border-[#A9C6E5]/25 dark:bg-[#EEF4FB] dark:text-[#172D50] dark:border-[#C5D8EE] font-label text-label-sm whitespace-nowrap">
              7-Day Window
            </span>
          </div>
        </article>
      </section>

      {/* Comparison Charts (8 Subjects) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Subject-wise Attendance Comparison */}
        <section className="glademic-card glademic-card-primary lg:col-span-6 border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <CardAmbientBackdrop variant={4} />
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                Subject-wise Attendance
              </h2>
              <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                Calculated dynamically from Firestore attendance logs
              </p>
            </div>
          </header>

          <div className="flex flex-col gap-gutter-sm">
            {filteredViews.map((v) => {
              const hasAtt = v.attendancePercentage !== null;
              const pct = v.attendancePercentage ?? 0;
              const isBelow = hasAtt && v.targetMet === false;

              return (
                <button
                  key={v.subject.id}
                  type="button"
                  onClick={() => openSubjectDetails(v.subject.id)}
                  className="text-left group"
                >
                  <div className="flex justify-between gap-gutter-sm mb-gutter-xs">
                    <span className="font-label text-label-sm text-white dark:text-[#F2F5FA] group-hover:text-[#A9C6E5] dark:group-hover:text-[#A6C8EF] truncate">
                      <span className="font-mono text-xs text-[#A9C6E5] dark:text-[#76A9E0] mr-1.5">
                        {v.subject.course_code}
                      </span>
                      {v.subject.name}
                    </span>
                    <span
                      className={`font-label text-label-sm tabular-nums shrink-0 ${
                        !hasAtt
                          ? 'text-[#DCE5F2] dark:text-[#BAC8D9]'
                          : isBelow
                          ? 'text-[#FFB4B4] dark:text-[#FCA5A5]'
                          : 'text-[#A9C6E5] dark:text-[#A6C8EF]'
                      }`}
                    >
                      {hasAtt
                        ? `${pct}% (${v.presentCount}/${v.totalAttendance})`
                        : 'No attendance data'}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#172D50]/65 dark:bg-[#E2EBF5] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        !hasAtt
                          ? 'bg-[#172D50]/45 dark:bg-[#CBD8E8]'
                          : isBelow
                          ? 'bg-[#C65353]'
                          : 'bg-[#7CA9DB] dark:bg-[#24466F]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Subject-wise Marks Comparison */}
        <section className="glademic-card glademic-card-secondary lg:col-span-6 border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <CardAmbientBackdrop variant={5} />
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                Marks Comparison
              </h2>
              <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                Assessment percentages across all 8 subjects
              </p>
            </div>
          </header>

          <div className="flex flex-col gap-gutter-sm">
            {filteredViews.map((v) => {
              const hasMarks = v.marksRecords.length > 0 && v.marksPercentage !== null;
              const marksPct = v.marksPercentage ?? 0;
              return (
                <button
                  key={v.subject.id}
                  type="button"
                  onClick={() => openSubjectDetails(v.subject.id)}
                  className="text-left group"
                >
                  <div className="flex justify-between gap-gutter-sm mb-gutter-xs">
                    <span className="font-label text-label-sm text-white dark:text-[#F2F5FA] group-hover:text-[#A9C6E5] dark:group-hover:text-[#24466F] truncate">
                      <span className="font-mono text-xs text-[#A9C6E5] dark:text-[#76A9E0] mr-1.5">
                        {v.subject.course_code}
                      </span>
                      {v.subject.name}
                    </span>
                    <span className="font-label text-label-sm tabular-nums text-white dark:text-[#F2F5FA] shrink-0">
                      {hasMarks
                        ? `${marksPct}% (${v.totalObtainedMarks}/${v.totalMaximumMarks})`
                        : 'No marks available'}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#172D50]/65 dark:bg-[#E2EBF5] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        !hasMarks
                          ? 'bg-[#172D50]/45 dark:bg-[#CBD8E8]'
                          : marksPct >= 88
                          ? 'bg-[#F2C97D] dark:bg-[#D69A38]'
                          : 'bg-[#A9C6E5] dark:bg-[#365F8B]'
                      }`}
                      style={{ width: `${marksPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Live Academic Record Summary */}
      <section className="glademic-card glademic-card-primary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <CardAmbientBackdrop variant={1} />
        <header className="flex items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
              Live Semester Summary
            </h2>
            <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              {role === 'mentor'
                ? `Computed directly from ${activeStudent.name}'s persisted Firestore academic records`
                : 'Computed directly from your persisted Firestore academic records'}
            </p>
          </div>
        </header>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
          <div className="p-gutter-md rounded glademic-card-nested border">
            <p className="font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              Classes Attended
            </p>
            <p className="font-headline text-headline-md text-white dark:text-[#F2F5FA] tabular-nums">
              {stats.totalPresent} / {stats.totalClasses}
            </p>
            <p className="font-body text-body-sm text-[#A9C6E5] dark:text-[#9CB3CF] tabular-nums">
              {stats.avgAtt !== null ? `${stats.avgAtt}% Avg Attendance` : 'No attendance data'}
            </p>
          </div>

          <div className="p-gutter-md rounded glademic-card-nested border">
            <p className="font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              Assessment Score
            </p>
            <p className="font-headline text-headline-md text-white dark:text-[#F2F5FA] tabular-nums">
              {stats.avgMarks !== null ? `${stats.avgMarks}%` : '—'}
            </p>
            <p className="font-body text-body-sm text-[#A9C6E5] dark:text-[#9CB3CF] tabular-nums">
              {stats.avgMarks !== null
                ? `Across ${activeSubjectViews.length} Subjects`
                : 'No marks available'}
            </p>
          </div>

          <div className="p-gutter-md rounded glademic-card-nested border">
            <p className="font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              Assignments Completed
            </p>
            <p className="font-headline text-headline-md text-white dark:text-[#F2F5FA] tabular-nums">
              {stats.completedAssignments} / {stats.totalAssignments}
            </p>
            <p className="font-body text-body-sm text-[#A9C6E5] dark:text-[#9CB3CF] tabular-nums">
              Coursework Progress
            </p>
          </div>

          <div className="p-gutter-md rounded bg-[#365F8B]/85 dark:bg-[#FEF7E6] border border-[#F2C97D]/45 dark:border-[#D69A38]/40">
            <p className="font-label text-label-sm text-[#F2C97D]">
              Study Focus Logged
            </p>
            <p className="font-headline text-headline-md text-white dark:text-[#F2F5FA] tabular-nums">
              {stats.weeklyHoursTotal} hrs
            </p>
            <p className="font-body text-body-sm text-[#F7D794] tabular-nums">
              This Week
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
