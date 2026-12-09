import React, { useState } from 'react';
import { useGlademic } from '../../context/GlademicContext';
import { MaterialIcon } from '../common/MaterialIcon';

export function StudySessionModal() {
  const {
    role,
    activeStudent,
    studySession,
    closeStudySession,
    toggleStudySessionRunning,
    resetStudySession,
    setStudyDuration,
    setStudySubject,
    logStudyMinutes,
  } = useGlademic();

  const [loggedToast, setLoggedToast] = useState(false);

  if (!studySession.isOpen || !activeStudent) return null;

  const mins = Math.floor(studySession.secondsRemaining / 60);
  const secs = studySession.secondsRemaining % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const elapsedSeconds =
    studySession.durationMinutes * 60 - studySession.secondsRemaining;
  const elapsedMinutes = Math.max(15, Math.round(elapsedSeconds / 60));

  const handleLogAndClose = () => {
    logStudyMinutes(elapsedMinutes);
    setLoggedToast(true);
    window.setTimeout(() => {
      setLoggedToast(false);
      closeStudySession();
    }, 900);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="study-modal-title"
      className="fixed inset-0 z-50 bg-[#172D50]/55 dark:bg-[#0B1426]/78 backdrop-blur-[2px] flex items-center justify-center p-gutter-md"
    >
      <div className="glademic-card glademic-card-primary w-full max-w-md border rounded-lg shadow-xl p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex items-start justify-between gap-gutter-sm pb-gutter-sm border-b border-[#A9C6E5]/20 dark:border-[#304563]">
          <div>
            <h2 id="study-modal-title" className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
              Focused Study Session
            </h2>
            <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              {role === 'mentor'
                ? `Mentor preview for ${activeStudent.name} (does not modify student's study hours)`
                : 'Logs directly to your Weekly Study Activity chart'}
            </p>
          </div>
          <button
            type="button"
            onClick={closeStudySession}
            aria-label="Close study timer"
            className="w-8 h-8 rounded inline-flex items-center justify-center text-[#DCE5F2] dark:text-[#475569] hover:bg-white/10 hover:text-white dark:hover:bg-[#EEF4FB] dark:hover:text-[#172D50]"
          >
            <MaterialIcon name="close" className="text-title-lg" />
          </button>
        </header>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="session-subject"
            className="font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9]"
          >
            Target Subject
          </label>
          <select
            id="session-subject"
            value={studySession.subjectName}
            onChange={(e) => setStudySubject(e.target.value)}
            className="glademic-card-input w-full rounded border px-gutter-sm py-gutter-sm font-body text-body-md"
          >
            {activeStudent.subjects.map((sub) => (
              <option key={sub.id} value={sub.name}>
                {sub.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-center gap-gutter-xs">
          {[25, 45, 60].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setStudyDuration(preset)}
              className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm transition-colors duration-150 ${
                studySession.durationMinutes === preset
                  ? 'bg-[#7CA9DB] text-[#172D50] font-semibold dark:bg-[#172D50] dark:text-white'
                  : 'glademic-card-nested border text-[#DCE5F2] dark:text-[#475569] hover:text-white dark:hover:text-[#172D50]'
              }`}
            >
              {preset} min
            </button>
          ))}
        </div>

        <div className="glademic-card-nested py-gutter-lg rounded-md border flex flex-col items-center justify-center gap-gutter-xs">
          <p className="font-mono text-display-lg text-white dark:text-[#F2F5FA] tabular-nums">
            {formatted}
          </p>
          <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#A6C8EF]">
            {studySession.isRunning ? 'Session in progress' : 'Timer paused'}
          </p>
        </div>

        {loggedToast && (
          <div
            role="status"
            className="p-gutter-sm rounded bg-[#365F8B] dark:bg-[#EEF4FB] border border-[#A9C6E5]/35 dark:border-[#7CA9DB]/50 text-white dark:text-[#172D50] font-label text-label-md text-center"
          >
            Added study time to Today&apos;s activity bar!
          </div>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-[#A9C6E5]/20 dark:border-[#304563]">
          <div className="flex items-center gap-gutter-xs">
            <button
              type="button"
              onClick={toggleStudySessionRunning}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-[#172D50] hover:bg-[#365F8B] dark:bg-[#EEF4FB] dark:hover:bg-[#E2ECF7] text-white dark:text-[#172D50] border border-[#A9C6E5]/25 dark:border-[#C5D6EA] font-label text-label-md transition-colors duration-150"
            >
              <MaterialIcon
                name={studySession.isRunning ? 'pause' : 'play_arrow'}
                className="text-title-md"
              />
              <span>{studySession.isRunning ? 'Pause' : 'Resume'}</span>
            </button>
            <button
              type="button"
              onClick={resetStudySession}
              className="px-gutter-sm py-gutter-sm rounded border border-[#A9C6E5]/35 dark:border-[#C5D6EA] text-[#DCE5F2] dark:text-[#475569] font-label text-label-md hover:bg-white/10 hover:text-white dark:hover:bg-[#EEF4FB] dark:hover:text-[#172D50] transition-colors duration-150"
            >
              Reset
            </button>
          </div>

          {role === 'mentor' ? (
            <button
              type="button"
              onClick={closeStudySession}
              className="px-gutter-md py-gutter-sm rounded bg-[#7CA9DB] hover:bg-[#A9C6E5] text-[#172D50] dark:bg-[#172D50] dark:hover:bg-[#24466F] dark:text-white font-label text-label-md font-semibold transition-colors duration-150"
            >
              Close Preview
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLogAndClose}
              className="px-gutter-md py-gutter-sm rounded bg-[#7CA9DB] hover:bg-[#A9C6E5] text-[#172D50] dark:bg-[#172D50] dark:hover:bg-[#24466F] dark:text-white font-label text-label-md font-semibold transition-colors duration-150"
            >
              Log {elapsedMinutes}m &amp; Finish
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
