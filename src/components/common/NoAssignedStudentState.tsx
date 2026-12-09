import React, { useState } from 'react';
import { useGlademic } from '../../context/GlademicContext';
import { FIREBASE_PROJECT_INFO } from '../../lib/firebase';
import { MaterialIcon } from './MaterialIcon';
import { CardAmbientBackdrop } from './CardAmbientBackdrop';

interface NoAssignedStudentStateProps {
  title?: string;
}

export function NoAssignedStudentState({
  title = 'No Registered Students Yet',
}: NoAssignedStudentStateProps) {
  const {
    mentorProfile,
    setRoute,
    rulesUpdateRequired,
    retryMentorSync,
    profileLoading,
  } = useGlademic();
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      await retryMentorSync();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <section className="glademic-card glademic-card-primary border rounded-md p-gutter-xl shadow-sm flex flex-col items-center text-center gap-gutter-md max-w-2xl mx-auto my-gutter-lg">
      <CardAmbientBackdrop variant={0} />
      <div className="w-12 h-12 rounded-full bg-[#365F8B] dark:bg-[#EEF4FB] text-[#A9C6E5] dark:text-[#24466F] border border-[#A9C6E5]/30 dark:border-[#C5D8EE] flex items-center justify-center">
        <MaterialIcon
          name={rulesUpdateRequired ? 'gpp_maybe' : 'group'}
          className="text-headline-md"
        />
      </div>
      <div className="flex flex-col gap-gutter-xs">
        <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
          {rulesUpdateRequired
            ? 'Student Progress Blocked by Live Firestore Rules'
            : title}
        </h2>
        {rulesUpdateRequired ? (
          <div className="font-body text-body-md text-[#DCE5F2] dark:text-[#BAC8D9] max-w-xl flex flex-col gap-2">
            <p>
              Your Class Mentor account is signed in, but the live Firestore security rules on Firebase project{' '}
              <span className="font-mono text-xs text-white dark:text-[#172D50]">
                {FIREBASE_PROJECT_INFO.projectId}
              </span>{' '}
              (database{' '}
              <span className="font-mono text-xs text-white dark:text-[#172D50]">
                {FIREBASE_PROJECT_INFO.databaseId}
              </span>
              ) still restrict mentors to pre-assigned students only.
            </p>
            <p className="text-body-sm text-[#A9C6E5] dark:text-[#94A3B8]">
              Because students who sign up through the Student Portal are unassigned by default, Firestore hides all Student Portal accounts and their progress until you publish the updated{' '}
              <span className="font-mono text-xs">firestore.rules</span> file in Firebase Console (make sure to select database{' '}
              <span className="font-mono text-xs">{FIREBASE_PROJECT_INFO.databaseId}</span>, not <span className="font-mono text-xs">(default)</span>).
            </p>
          </div>
        ) : (
          <p className="font-body text-body-md text-[#DCE5F2] dark:text-[#BAC8D9] max-w-lg">
            Your Class Mentor account is signed in. No students have registered or logged in via the Student Portal yet. Once a student signs in through the Student Portal, their profile and academic records will appear here automatically.
          </p>
        )}
        {mentorProfile?.facultyId && (
          <p className="font-mono text-xs text-[#DCE5F2] dark:text-[#172D50] bg-[#172D50]/75 dark:bg-[#EEF4FB] border border-[#A9C6E5]/25 dark:border-[#C5D8EE] rounded px-3 py-1.5 mt-1">
            Faculty ID: {mentorProfile.facultyId}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
        {rulesUpdateRequired && (
          <button
            type="button"
            disabled={retrying || profileLoading}
            onClick={() => void handleRetry()}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-[#F2C97D] hover:bg-[#F7D794] text-[#172D50] font-label text-label-md font-semibold transition-colors duration-150 disabled:opacity-60"
          >
            <MaterialIcon name="refresh" className="text-title-md" />
            <span>{retrying || profileLoading ? 'Checking Rules...' : 'Retry Sync'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setRoute('mentor-profile')}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-[#7CA9DB] hover:bg-[#A9C6E5] text-[#172D50] dark:bg-[#172D50] dark:hover:bg-[#24466F] dark:text-white font-label text-label-md font-semibold transition-colors duration-150"
        >
          <MaterialIcon name="person" className="text-title-md" />
          <span>View Mentor Profile</span>
        </button>
      </div>
    </section>
  );
}
