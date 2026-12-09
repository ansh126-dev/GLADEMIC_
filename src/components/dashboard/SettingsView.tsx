import React, { useState } from 'react';
import { useGlademic } from '../../context/GlademicContext';
import { MaterialIcon } from '../common/MaterialIcon';
import { ThemeToggle } from '../common/ThemeToggle';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

export function SettingsView() {
  const {
    role,
    activeStudent,
    mentorProfile,
    attendanceTarget,
    setAttendanceTarget,
    setRoute,
    logout,
    resetAcademicData,
  } = useGlademic();

  const [resetConfirmed, setResetConfirmed] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const weeklyTotalHours = (activeStudent?.weeklyHours ?? [])
    .reduce((sum, h) => sum + h, 0)
    .toFixed(1);

  const handleReset = async () => {
    setResetting(true);
    setResetError(null);
    try {
      await resetAcademicData();
      setResetConfirmed(true);
      window.setTimeout(() => setResetConfirmed(false), 2500);
    } catch (err) {
      setResetError(
        err instanceof Error ? err.message : 'Unable to reset academic records right now.'
      );
    } finally {
      setResetting(false);
    }
  };

  return (
    <>
      <section>
        <h1 className="font-headline text-headline-lg text-[#172D50] dark:text-[#F2F5FA]">
          Portal Settings
        </h1>
        <p className="font-body text-body-md text-[#667386] dark:text-[#BAC8D9]">
          {role === 'mentor'
            ? 'Inspect student portal configuration, preview warning thresholds, and manage your GLA mentor session.'
            : 'Configure academic thresholds, appearance theme, or manage your active GLA University session.'}
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <section className="glademic-card glademic-card-primary lg:col-span-7 border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-lg">
          <CardAmbientBackdrop variant={4} />
          <div className="flex flex-col gap-gutter-xs pb-gutter-md border-b border-[#A9C6E5]/25 dark:border-[#304563]">
            <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
              Academic Thresholds
            </h2>
            <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              {role === 'mentor' && activeStudent
                ? `Preview minimum attendance warnings while inspecting ${activeStudent.name} (student's saved target: ${activeStudent.attendanceTarget ?? 75}%).`
                : 'Adjust the minimum attendance warning threshold across Overview, My Subjects, and Academic Progress.'}
            </p>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <label
                htmlFor="attendance-target-slider"
                className="font-title text-title-md text-white dark:text-[#F2F5FA]"
              >
                Minimum Attendance Target
              </label>
              <span className="font-headline text-headline-sm text-[#A9C6E5] dark:text-[#76A9E0] tabular-nums">
                {attendanceTarget}%
              </span>
            </div>
            <input
              id="attendance-target-slider"
              type="range"
              min={65}
              max={90}
              step={5}
              value={attendanceTarget}
              onChange={(e) => setAttendanceTarget(Number(e.target.value))}
              className="w-full accent-[#7CA9DB] dark:accent-[#76A9E0] cursor-pointer"
            />
            <div className="flex justify-between font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9] tabular-nums">
              <span>65%</span>
              <span>75% (GLA Standard)</span>
              <span>90%</span>
            </div>
          </div>

          <div className="pt-gutter-md border-t border-[#A9C6E5]/25 dark:border-[#304563] flex flex-wrap items-center justify-between gap-gutter-md">
            <div>
              <h3 className="font-title text-title-md text-white dark:text-[#F2F5FA]">
                Appearance Theme
              </h3>
              <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                Switch between Light Mode and Dark Mode across the entire platform.
              </p>
            </div>
            <ThemeToggle />
          </div>

          {role === 'student' && activeStudent && (
            <div className="pt-gutter-md border-t border-[#A9C6E5]/25 dark:border-[#304563] flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <h3 className="font-title text-title-md text-white dark:text-[#F2F5FA]">
                  Reset Academic Progress
                </h3>
                <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                  Resets your weekly study hours and attendance warning threshold in your Firestore profile (mentor-controlled attendance, marks, and assignments remain preserved).
                </p>
              </div>
              <button
                type="button"
                disabled={resetting}
                onClick={handleReset}
                className="px-gutter-md py-gutter-sm rounded glademic-card-nested border text-white dark:text-[#172D50] font-label text-label-md hover:bg-[#365F8B] dark:hover:bg-[#E2ECF7] transition-colors duration-150 whitespace-nowrap disabled:opacity-60"
              >
                {resetting ? 'Resetting...' : 'Reset Academic Data'}
              </button>
            </div>
          )}

          {resetConfirmed && (
            <div
              role="status"
              className="p-gutter-sm rounded bg-[#7CA9DB]/20 border border-[#A9C6E5]/40 text-white dark:bg-[#EEF4FB] dark:border-[#7CA9DB]/50 dark:text-[#172D50] font-body text-body-sm"
            >
              Academic progress counters have been reset in Firestore.
            </div>
          )}

          {resetError && (
            <div
              role="alert"
              className="p-gutter-sm rounded bg-[#C65353]/85 border border-[#FFB4B4]/40 text-white font-body text-body-sm"
            >
              {resetError}
            </div>
          )}
        </section>

        <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
          <section className="glademic-card glademic-card-secondary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <CardAmbientBackdrop variant={2} />
            <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
              Active Session
            </h2>
            <div className="p-gutter-md rounded glademic-card-nested border flex flex-col gap-gutter-xs">
              <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                Signed-in Role
              </p>
              <p className="font-title text-title-lg text-white dark:text-[#F2F5FA]">
                {role === 'mentor'
                  ? `Class Mentor (${mentorProfile?.name || 'Faculty'})`
                  : `Student (${activeStudent?.name || 'GLA Student'})`}
              </p>
              <p className="font-mono text-mono-sm text-[#DCE5F2] dark:text-[#BAC8D9] break-all">
                {role === 'mentor'
                  ? `${mentorProfile?.email || ''} · ${mentorProfile?.facultyId || ''}`
                  : `${activeStudent?.email || ''} · ${activeStudent?.rollNo || ''}`}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void logout()}
              className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-[#A9C6E5] hover:bg-white dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-lg font-semibold transition-colors duration-150"
            >
              <MaterialIcon name="logout" className="text-title-md" />
              <span>Switch Role / Sign Out</span>
            </button>
          </section>

          {role === 'mentor' && (
            <section className="glademic-card glademic-card-primary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <CardAmbientBackdrop variant={1} />
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                  Inspected Student Settings
                </h2>
                {activeStudent && (
                  <span className="font-mono text-xs text-[#A9C6E5] dark:text-[#24466F]">
                    {activeStudent.rollNo}
                  </span>
                )}
              </div>

              {!activeStudent ? (
                <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                  No registered Student Portal accounts are loaded yet. Once a student signs in, their portal settings and weekly study logs will appear here.
                </p>
              ) : (
                <>
                  <div className="p-gutter-md rounded glademic-card-nested border flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-[#A9C6E5] dark:text-[#24466F]">
                        Student Account
                      </span>
                      <span className="font-title text-title-sm text-white dark:text-[#172D50]">
                        {activeStudent.name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-[#A9C6E5] dark:text-[#24466F]">
                        Saved Attendance Target
                      </span>
                      <span className="font-mono text-body-sm text-white dark:text-[#172D50] tabular-nums">
                        {activeStudent.attendanceTarget ?? 75}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-[#A9C6E5] dark:text-[#24466F]">
                        Weekly Study Logged
                      </span>
                      <span className="font-mono text-body-sm text-white dark:text-[#172D50] tabular-nums">
                        {weeklyTotalHours} hrs (7 days)
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-[#A9C6E5] dark:text-[#24466F]">
                        Cohort / Section
                      </span>
                      <span className="font-body text-body-sm text-[#DCE5F2] dark:text-[#475569]">
                        {activeStudent.section || activeStudent.branch || 'B.Tech Sem I'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRoute('student-profile')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-gutter-sm py-gutter-xs rounded bg-[#7CA9DB] hover:bg-[#A9C6E5] dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-sm font-semibold transition-colors whitespace-nowrap"
                    >
                      <MaterialIcon name="badge" className="text-title-md" />
                      <span>Open Student Profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoute('overview')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-gutter-sm py-gutter-xs rounded glademic-card-nested border text-white dark:text-[#172D50] hover:bg-[#365F8B] dark:hover:bg-[#E2ECF7] font-label text-label-sm transition-colors whitespace-nowrap"
                    >
                      <MaterialIcon name="dashboard" className="text-title-md" />
                      <span>Student Dashboard</span>
                    </button>
                  </div>
                </>
              )}
            </section>
          )}
        </div>
      </div>
    </>
  );
}
