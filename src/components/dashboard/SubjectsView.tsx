import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { useGlademic } from '../../context/GlademicContext';
import type { SubjectType } from '../../types/academic';
import { UserAvatar } from '../common/UserAvatar';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

type TypeFilter = 'all' | SubjectType;

export function SubjectsView() {
  const {
    role,
    activeStudent,
    activeSubjectViews,
    globalSearch,
    openSubjectDetails,
  } = useGlademic();

  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

  const counts = useMemo(() => {
    const theory = activeSubjectViews.filter(
      (v) => v.subject.subject_type === 'Theory'
    ).length;
    const practical = activeSubjectViews.filter(
      (v) => v.subject.subject_type === 'Practical'
    ).length;
    return {
      all: activeSubjectViews.length,
      theory,
      practical,
    };
  }, [activeSubjectViews]);

  const filteredViews = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return activeSubjectViews.filter((view) => {
      if (typeFilter !== 'all' && view.subject.subject_type !== typeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        view.subject.name.toLowerCase().includes(q) ||
        view.subject.course_code.toLowerCase().includes(q) ||
        view.faculty.name.toLowerCase().includes(q)
      );
    });
  }, [activeSubjectViews, typeFilter, globalSearch]);

  const filterTabs: Array<{ key: TypeFilter; label: string }> = [
    { key: 'all', label: `All Subjects (${counts.all})` },
    { key: 'Theory', label: `Theory (${counts.theory})` },
    { key: 'Practical', label: `Practical (${counts.practical})` },
  ];

  const isMentorCatalogPreview = role === 'mentor' && !activeStudent;

  return (
    <>
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-[#172D50] dark:text-[#F2F5FA]">
            Academic Details
          </h1>
          <p className="font-body text-body-md text-[#667386] dark:text-[#BAC8D9]">
            {activeStudent
              ? `${activeStudent.name} (${activeStudent.rollNo}) · GLA University B.Tech Semester I Coursework & Attendance`
              : 'GLA University B.Tech Semester I · Official 8-Subject Course & Faculty Directory'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
          {filterTabs.map((tab) => {
            const active = typeFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setTypeFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded font-label text-label-md transition-colors duration-150 whitespace-nowrap ${
                  active
                    ? 'bg-[#172D50] dark:bg-[#76A9E0] text-white dark:text-[#0B1426] font-semibold shadow-sm'
                    : 'bg-[#24466F] border border-[#A9C6E5]/30 text-[#DCE5F2] hover:bg-[#365F8B] hover:text-white dark:bg-[#1A3152] dark:border-[#304563] dark:text-[#BAC8D9] dark:hover:bg-[#25466D] dark:hover:text-[#F2F5FA]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {isMentorCatalogPreview && (
        <section
          role="status"
          className="glademic-card glademic-card-secondary border rounded-md p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
        >
          <CardAmbientBackdrop variant={2} />
          <div className="flex items-start gap-2.5">
            <Info
              className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <p className="font-body text-body-sm text-white dark:text-[#F2F5FA]">
              Showing the 8 official B.Tech Semester I courses and assigned faculty directory. Student-specific attendance and marks will appear once students sign in through the Student Portal.
            </p>
          </div>
        </section>
      )}

      {filteredViews.length === 0 ? (
        <section className="glademic-card glademic-card-primary border rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
          <CardAmbientBackdrop variant={0} />
          <p className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
            No matching subjects found
          </p>
          <p className="font-body text-body-md text-[#DCE5F2] dark:text-[#BAC8D9]">
            Clear your search input or switch subject type filters to view all 8 official GLA University courses.
          </p>
        </section>
      ) : (
        <section
          aria-label="Enrolled academic subjects"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch"
        >
          {filteredViews.map((view, idx) => {
            const {
              subject,
              faculty,
              presentCount,
              totalAttendance,
              attendancePercentage,
              targetMet,
              marksRecords,
              totalObtainedMarks,
              totalMaximumMarks,
              marksPercentage,
              pendingAssignments,
              pendingQuizzes,
            } = view;

            const hasAttendance = attendancePercentage !== null;
            const hasMarks = marksRecords.length > 0 && marksPercentage !== null;
            const totalPendingTasks = pendingAssignments.length + pendingQuizzes.length;

            const cardTierClass =
              idx % 2 === 0 ? 'glademic-card-primary' : 'glademic-card-secondary';

            const cardBorderClass =
              hasAttendance && targetMet === false
                ? 'border-[#C65353]/80'
                : 'hover:border-[#A9C6E5]/65 dark:hover:border-[#76A9E0]/65';

            const backdropVariant = (idx % 6) as 0 | 1 | 2 | 3 | 4 | 5;

            return (
              <article
                key={subject.id}
                className={`glademic-card ${cardTierClass} h-full border ${cardBorderClass} rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-md`}
              >
                <CardAmbientBackdrop variant={backdropVariant} />
                {/* Top: Course Code, Type, Title & Faculty */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold tracking-wider text-[#A9C6E5] dark:text-[#76A9E0]">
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
                        <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{subject.subject_type}</span>
                    </span>
                  </div>

                  <h2
                    className="font-title text-title-md text-white dark:text-[#F2F5FA] leading-snug line-clamp-2 min-h-[2.75rem]"
                    title={subject.name}
                  >
                    {subject.name}
                  </h2>

                  <div className="flex items-center gap-2.5 pt-2 border-t border-[#A9C6E5]/20 dark:border-[#304563]">
                    <UserAvatar
                      src={faculty.photoUrl}
                      name={faculty.name}
                      sizeClass="w-9 h-9 text-xs"
                    />
                    <div className="min-w-0">
                      <p className="font-title text-label-lg text-white dark:text-[#F2F5FA] truncate">
                        {faculty.name}
                      </p>
                      <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9] truncate">
                        {faculty.designation}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Middle: Attendance Progress & Target Status */}
                <div className="flex flex-col gap-3 pt-1">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                        Attendance
                      </span>
                      <span
                        className={`font-title text-label-lg tabular-nums ${
                          !hasAttendance
                            ? 'text-[#DCE5F2] dark:text-[#BAC8D9] font-normal text-xs'
                            : targetMet
                            ? 'text-[#A9C6E5] dark:text-[#A6C8EF]'
                            : 'text-[#FFB4B4] dark:text-[#FCA5A5]'
                        }`}
                      >
                        {hasAttendance ? `${attendancePercentage}%` : 'No attendance data'}
                      </span>
                    </div>

                    <div
                      className="w-full h-2 rounded-full bg-[#172D50]/65 dark:bg-[#E2EBF5] overflow-hidden"
                      role="progressbar"
                      aria-valuenow={hasAttendance ? attendancePercentage : 0}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${subject.name} attendance`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          !hasAttendance
                            ? 'bg-[#172D50]/45 dark:bg-[#CBD8E8]'
                            : targetMet
                            ? 'bg-[#7CA9DB] dark:bg-[#24466F]'
                            : 'bg-[#C65353]'
                        }`}
                        style={{
                          width: `${hasAttendance ? attendancePercentage : 0}%`,
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs">
                      {hasAttendance ? (
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            targetMet
                              ? 'text-[#A9C6E5] dark:text-[#A6C8EF]'
                              : 'text-[#FFB4B4] dark:text-[#FCA5A5]'
                          }`}
                        >
                          {targetMet ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Target achieved</span>
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Below target ({subject.target_attendance}%)</span>
                            </>
                          )}
                        </span>
                      ) : (
                        <span className="text-[#DCE5F2] dark:text-[#BAC8D9]">
                          Target {subject.target_attendance}%
                        </span>
                      )}

                      {hasAttendance && (
                        <span className="font-body text-[#DCE5F2] dark:text-[#BAC8D9] tabular-nums">
                          {presentCount}/{totalAttendance} classes
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Marks & Quiz/Assignment Pending Summary */}
                  <div className="pt-2.5 border-t border-[#A9C6E5]/20 dark:border-[#304563] flex flex-col gap-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#DCE5F2] dark:text-[#BAC8D9]">Marks</span>
                      <span
                        className={`font-medium tabular-nums ${
                          hasMarks ? 'text-white dark:text-[#F2F5FA]' : 'text-[#DCE5F2] dark:text-[#BAC8D9]'
                        }`}
                      >
                        {hasMarks
                          ? `${totalObtainedMarks} / ${totalMaximumMarks} (${marksPercentage}%)`
                          : 'No marks available'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[#DCE5F2] dark:text-[#BAC8D9]">
                        <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Coursework</span>
                      </span>
                      <span
                        className={`font-medium tabular-nums ${
                          totalPendingTasks > 0
                            ? 'text-[#F2C97D]'
                            : 'text-[#DCE5F2] dark:text-[#BAC8D9]'
                        }`}
                      >
                        {pendingQuizzes.length > 0 && pendingAssignments.length > 0
                          ? `${pendingAssignments.length} task · ${pendingQuizzes.length} quiz pending`
                          : pendingQuizzes.length > 0
                          ? `${pendingQuizzes.length} quiz pending`
                          : pendingAssignments.length > 0
                          ? `${pendingAssignments.length} assignment pending`
                          : subject.quiz_status
                          ? subject.quiz_status
                          : 'No pending tasks'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer: More Details CTA */}
                <button
                  type="button"
                  onClick={() => openSubjectDetails(subject.id)}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded bg-[#A9C6E5] hover:bg-white dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-md font-semibold transition-colors duration-150"
                >
                  <span>
                    {role === 'mentor' && activeStudent ? 'Manage Subject & Marks' : 'More Details'}
                  </span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </article>
            );
          })}
        </section>
      )}
    </>
  );
}
