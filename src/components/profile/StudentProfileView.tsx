import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  Edit3,
  GraduationCap,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldAlert,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useGlademic } from '../../context/GlademicContext';
import {
  changeCurrentUserPassword,
  mapFirebaseAuthError,
  sendAccountPasswordReset,
} from '../../lib/authService';
import { compressAvatarFile } from '../../lib/firebase';
import { UserAvatar } from '../common/UserAvatar';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

function formatDisplayDate(raw?: string): string {
  if (!raw) return 'Not provided';
  const parsed = new Date(`${raw}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function StudentProfileView() {
  const {
    role,
    activeStudent,
    activeSubjectViews,
    attendanceTarget,
    updateStudentProfile,
    openSubjectDetails,
    setRoute,
  } = useGlademic();

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showPasswordPanel, setShowPasswordPanel] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [contactNumber, setContactNumber] = useState(activeStudent?.contactNumber || '');
  const [dateOfBirth, setDateOfBirth] = useState(activeStudent?.dateOfBirth || '');
  const [gender, setGender] = useState(activeStudent?.gender || '');
  const [address, setAddress] = useState(activeStudent?.address || '');
  const [draftAvatar, setDraftAvatar] = useState(activeStudent?.avatarUrl || '');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!activeStudent) return;
    setContactNumber(activeStudent.contactNumber || '');
    setDateOfBirth(activeStudent.dateOfBirth || '');
    setGender(activeStudent.gender || '');
    setAddress(activeStudent.address || '');
    setDraftAvatar(activeStudent.avatarUrl || '');
  }, [activeStudent]);

  const overviewStats = useMemo(() => {
    if (!activeStudent) {
      return {
        avgAtt: null as number | null,
        avgMarks: null as number | null,
        totalAssignments: 0,
        completedAssignments: 0,
        pendingAssignments: 0,
      };
    }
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
    const totalAssignments = activeStudent.assignments.length;
    const completedAssignments = activeStudent.assignments.filter(
      (a) => a.status === 'Completed'
    ).length;
    const pendingAssignments = activeStudent.assignments.filter(
      (a) => a.status !== 'Completed'
    ).length;

    return {
      avgAtt,
      avgMarks,
      totalAssignments,
      completedAssignments,
      pendingAssignments,
    };
  }, [activeStudent, activeSubjectViews]);

  const canEditStudent = role === 'student';

  useEffect(() => {
    setIsEditing(false);
    setShowPasswordPanel(false);
    setSuccessMsg('');
    setErrorMsg('');
  }, [activeStudent?.id]);

  // Role-based access control guard
  if ((role !== 'student' && role !== 'mentor') || !activeStudent) {
    return (
      <section className="glademic-card glademic-card-primary border rounded-md p-gutter-xl shadow-sm flex flex-col items-center text-center gap-gutter-md max-w-xl mx-auto my-8">
        <CardAmbientBackdrop variant={0} />
        <div className="w-12 h-12 rounded-full bg-[#C65353]/85 text-white border border-[#FFB4B4]/40 flex items-center justify-center">
          <ShieldAlert className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-md text-white dark:text-[#F2F5FA]">
            {role === 'mentor' ? 'No Student Selected' : 'Access Restricted'}
          </h1>
          <p className="font-body text-body-md text-[#DCE5F2] dark:text-[#BAC8D9]">
            {role === 'mentor'
              ? 'No Student Portal accounts are available to inspect yet.'
              : 'Your active session is not authorized to view the Student Profile page.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRoute(role === 'mentor' ? 'mentor-profile' : 'overview')}
          className="px-gutter-md py-gutter-sm rounded bg-[#7CA9DB] hover:bg-[#A9C6E5] dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-md font-semibold transition-colors duration-150"
        >
          {role === 'mentor' ? 'Go to Mentor Profile' : 'Return to Dashboard'}
        </button>
      </section>
    );
  }

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (PNG, JPG, or WebP).');
      setSuccessMsg('');
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setErrorMsg('Profile picture must be smaller than 4 MB.');
      setSuccessMsg('');
      return;
    }

    try {
      const compressed = await compressAvatarFile(file);
      setErrorMsg('');
      setDraftAvatar(compressed);
      if (!isEditing) {
        await updateStudentProfile({ avatarUrl: compressed });
        setSuccessMsg('Profile picture saved to Firestore.');
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to process profile picture.'
      );
      setSuccessMsg('');
    }
  };

  const handleRemovePhoto = async () => {
    setDraftAvatar('');
    setErrorMsg('');
    if (!isEditing) {
      try {
        await updateStudentProfile({ avatarUrl: '' });
        setSuccessMsg('Profile picture removed.');
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Failed to remove profile picture.'
        );
      }
    }
  };

  const handleCancel = () => {
    setContactNumber(activeStudent.contactNumber || '');
    setDateOfBirth(activeStudent.dateOfBirth || '');
    setGender(activeStudent.gender || '');
    setAddress(activeStudent.address || '');
    setDraftAvatar(activeStudent.avatarUrl || '');
    setErrorMsg('');
    setIsEditing(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPhone = contactNumber.trim();
    if (cleanedPhone && !/^[+\d][\d\s-]{6,16}$/.test(cleanedPhone)) {
      setErrorMsg('Please enter a valid contact number (7 to 16 digits).');
      setSuccessMsg('');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setIsSaving(true);

    try {
      await updateStudentProfile({
        avatarUrl: draftAvatar,
        contactNumber: cleanedPhone,
        dateOfBirth: dateOfBirth.trim(),
        gender: gender.trim(),
        address: address.trim(),
      });
      setIsEditing(false);
      setSuccessMsg('Student profile changes saved to Cloud Firestore.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save student profile changes.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordUpdate = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    if (!currentPassword || newPassword.length < 6) {
      setErrorMsg('Enter your current password and a new password (at least 6 characters).');
      return;
    }
    setIsUpdatingPassword(true);
    try {
      await changeCurrentUserPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setShowPasswordPanel(false);
      setSuccessMsg('Your Firebase account password has been updated.');
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleSendResetEmail = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setIsUpdatingPassword(true);
    try {
      await sendAccountPasswordReset(activeStudent.email);
      setSuccessMsg(`Password recovery link sent to ${activeStudent.email}.`);
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-gutter-lg">
      {/* Page Title */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-[#172D50] dark:text-[#F2F5FA]">
            {canEditStudent ? 'My Student Profile' : `${activeStudent.name} · Student Profile`}
          </h1>
          <p className="font-body text-body-md text-[#667386] dark:text-[#BAC8D9]">
            {canEditStudent
              ? 'GLA University · Student Personal & Academic Record'
              : 'GLA University · Class Mentor Student Directory Inspection (Read-Only)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
          {!canEditStudent ? (
            <>
              <button
                type="button"
                onClick={() => setRoute('mentor-profile')}
                className="inline-flex items-center gap-2 px-gutter-md py-gutter-sm rounded bg-[#365F8B] hover:bg-[#24466F] text-white dark:bg-[#1A3152] dark:hover:bg-[#25466D] dark:text-[#F2F5FA] border border-[#24466F]/25 dark:border-[#304563] font-label text-label-lg transition-colors duration-150 whitespace-nowrap"
              >
                <span>Back to Student Directory</span>
              </button>
              <button
                type="button"
                onClick={() => setRoute('overview')}
                className="inline-flex items-center gap-2 px-gutter-md py-gutter-sm rounded bg-[#172D50] hover:bg-[#24466F] dark:bg-[#76A9E0] dark:hover:bg-[#A6C8EF] text-white dark:text-[#0B1426] font-label text-label-lg font-semibold transition-colors duration-150 whitespace-nowrap"
              >
                <span>View Dashboard</span>
              </button>
            </>
          ) : !isEditing ? (
            <button
              type="button"
              onClick={() => {
                setIsEditing(true);
                setSuccessMsg('');
                setErrorMsg('');
              }}
              className="inline-flex items-center gap-2 px-gutter-md py-gutter-sm rounded bg-[#172D50] hover:bg-[#24466F] dark:bg-[#76A9E0] dark:hover:bg-[#A6C8EF] text-white dark:text-[#0B1426] font-label text-label-lg font-semibold transition-colors duration-150 whitespace-nowrap"
            >
              <Edit3 className="w-4 h-4" aria-hidden="true" />
              <span>Edit Profile</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-gutter-md py-gutter-sm rounded bg-[#365F8B] hover:bg-[#24466F] text-white dark:bg-[#1A3152] dark:hover:bg-[#25466D] dark:text-[#F2F5FA] border border-[#24466F]/25 dark:border-[#304563] font-label text-label-lg transition-colors duration-150 whitespace-nowrap disabled:opacity-60"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Cancel</span>
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-gutter-md py-gutter-sm rounded bg-[#172D50] hover:bg-[#24466F] dark:bg-[#76A9E0] dark:hover:bg-[#A6C8EF] text-white dark:text-[#0B1426] font-label text-label-lg font-semibold transition-colors duration-150 whitespace-nowrap disabled:opacity-70"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" aria-hidden="true" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </section>

      {/* Feedback Alerts */}
      {successMsg && (
        <div
          role="status"
          className="p-gutter-sm rounded-md bg-[#24466F] text-white border border-[#A9C6E5]/35 dark:bg-[#1A3152] dark:text-[#A6C8EF] dark:border-[#76A9E0]/35 flex items-center justify-between gap-gutter-sm"
        >
          <div className="flex items-center gap-gutter-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
            <p className="font-body text-body-sm font-medium">{successMsg}</p>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMsg('')}
            aria-label="Dismiss notification"
            className="p-1 rounded hover:bg-white/10"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-gutter-sm rounded-md bg-[#C65353]/90 text-white border border-[#FFB4B4]/40 flex items-center gap-gutter-sm"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <p className="font-body text-body-sm font-medium">{errorMsg}</p>
        </div>
      )}

      {/* Identity Header Card */}
      <section className="glademic-card glademic-card-primary border rounded-md p-gutter-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg">
        <CardAmbientBackdrop variant={4} />
        <div className="flex flex-col sm:flex-row sm:items-center gap-gutter-lg">
          <div className="relative self-start sm:self-auto shrink-0">
            <UserAvatar
              src={draftAvatar}
              name={activeStudent.name}
              sizeClass="w-24 h-24 text-xl"
            />
            {canEditStudent && (
              <>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Change Profile Picture"
                  title="Change Profile Picture"
                  className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#7CA9DB] hover:bg-[#A9C6E5] dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white border-2 border-[#24466F] dark:border-white flex items-center justify-center shadow-sm transition-colors duration-150"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
              </>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#76A9E0] font-semibold">
              Student Account · GLA University
            </p>
            <h2 className="font-headline text-headline-md text-white dark:text-[#F2F5FA]">
              {activeStudent.name}
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              <span className="font-mono tabular-nums">{activeStudent.rollNo}</span>
              <span aria-hidden="true">·</span>
              <span>{activeStudent.email}</span>
              <span aria-hidden="true">·</span>
              <span>{activeStudent.program}</span>
            </div>
            {canEditStudent && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A9C6E5] hover:text-white dark:text-[#76A9E0] dark:hover:text-[#A6C8EF] hover:underline"
                >
                  <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Change Profile Picture</span>
                </button>
                {draftAvatar && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#DCE5F2] dark:text-[#475569] hover:text-[#FFB4B4] dark:hover:text-[#B91C1C] transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Quick Live Metrics Summary */}
        <div className="grid grid-cols-3 gap-gutter-md pt-gutter-md md:pt-0 border-t md:border-t-0 md:border-l border-[#A9C6E5]/25 dark:border-[#304563] md:pl-gutter-lg shrink-0">
          <div>
            <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">Attendance</p>
            <p className="font-headline text-headline-md text-white dark:text-[#F2F5FA] tabular-nums">
              {overviewStats.avgAtt !== null ? `${overviewStats.avgAtt}%` : 'No data'}
            </p>
          </div>
          <div>
            <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">Avg Marks</p>
            <p className="font-headline text-headline-md text-white dark:text-[#F2F5FA] tabular-nums">
              {overviewStats.avgMarks !== null ? `${overviewStats.avgMarks}%` : 'No data'}
            </p>
          </div>
          <div>
            <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">Assignments</p>
            <p className="font-headline text-headline-md text-white dark:text-[#F2F5FA] tabular-nums">
              {overviewStats.completedAssignments}/{overviewStats.totalAssignments}
            </p>
          </div>
        </div>
      </section>

      {/* Main 2-Column Information Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* A. Personal Information (6 cols) */}
        <section className="glademic-card glademic-card-secondary lg:col-span-6 border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <CardAmbientBackdrop variant={1} />
          <header className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-[#A9C6E5]/25 dark:border-[#304563]">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
              <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                Personal Information
              </h2>
            </div>
            <span className="font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              {isEditing ? 'Editing personal fields' : 'Stored in Firestore'}
            </span>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                <Lock className="w-3 h-3" aria-hidden="true" />
                <span>Full Name</span>
              </span>
              <p className="font-body text-body-md text-white dark:text-[#F2F5FA] font-medium">
                {activeStudent.name}
              </p>
            </div>

            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                <Lock className="w-3 h-3" aria-hidden="true" />
                <span>University Roll Number</span>
              </span>
              <p className="font-mono text-body-md text-white dark:text-[#F2F5FA] tabular-nums">
                {activeStudent.rollNo}
              </p>
            </div>

            <div className="sm:col-span-2 flex flex-col gap-1">
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                <Mail className="w-3 h-3" aria-hidden="true" />
                <span>University Email Address</span>
              </span>
              <p className="font-body text-body-md text-white dark:text-[#F2F5FA]">
                {activeStudent.email}
              </p>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="student-phone"
                className="inline-flex items-center gap-1 font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]"
              >
                <Phone className="w-3 h-3" aria-hidden="true" />
                <span>Contact Number</span>
              </label>
              {isEditing ? (
                <input
                  id="student-phone"
                  type="tel"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                  className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-xs font-body text-body-md"
                />
              ) : (
                <p
                  className={`font-body text-body-md tabular-nums ${
                    activeStudent.contactNumber
                      ? 'text-white dark:text-[#F2F5FA]'
                      : 'text-[#DCE5F2]/80 dark:text-[#BAC8D9]/80 italic'
                  }`}
                >
                  {activeStudent.contactNumber || 'Not provided'}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="student-dob"
                className="inline-flex items-center gap-1 font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]"
              >
                <Calendar className="w-3 h-3" aria-hidden="true" />
                <span>Date of Birth</span>
              </label>
              {isEditing ? (
                <input
                  id="student-dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-xs font-body text-body-md"
                />
              ) : (
                <p
                  className={`font-body text-body-md tabular-nums ${
                    activeStudent.dateOfBirth
                      ? 'text-white dark:text-[#F2F5FA]'
                      : 'text-[#DCE5F2]/80 dark:text-[#BAC8D9]/80 italic'
                  }`}
                >
                  {formatDisplayDate(activeStudent.dateOfBirth)}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="student-gender"
                className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]"
              >
                Gender
              </label>
              {isEditing ? (
                <select
                  id="student-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-xs font-body text-body-md"
                >
                  <option value="" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">Not specified</option>
                  <option value="Female" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">Female</option>
                  <option value="Male" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">Male</option>
                  <option value="Non-binary" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">Non-binary</option>
                  <option value="Prefer not to say" className="bg-[#193558] dark:bg-white dark:text-[#172D50]">Prefer not to say</option>
                </select>
              ) : (
                <p
                  className={`font-body text-body-md ${
                    activeStudent.gender
                      ? 'text-white dark:text-[#F2F5FA]'
                      : 'text-[#DCE5F2]/80 dark:text-[#BAC8D9]/80 italic'
                  }`}
                >
                  {activeStudent.gender || 'Not specified'}
                </p>
              )}
            </div>

            <div className="sm:col-span-2 flex flex-col gap-1">
              <label
                htmlFor="student-address"
                className="inline-flex items-center gap-1 font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]"
              >
                <MapPin className="w-3 h-3" aria-hidden="true" />
                <span>Residential Address</span>
              </label>
              {isEditing ? (
                <textarea
                  id="student-address"
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter your residential address"
                  className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-xs font-body text-body-md"
                />
              ) : (
                <p
                  className={`font-body text-body-md ${
                    activeStudent.address
                      ? 'text-white dark:text-[#F2F5FA]'
                      : 'text-[#DCE5F2]/80 dark:text-[#BAC8D9]/80 italic'
                  }`}
                >
                  {activeStudent.address || 'Not provided'}
                </p>
              )}
            </div>
          </div>

          {/* Password & Security Action (Student Owner Only) */}
          {canEditStudent && (
            <div className="pt-gutter-sm border-t border-[#A9C6E5]/25 dark:border-[#304563] flex flex-col gap-gutter-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                  Identity fields are locked after registration.
                </span>
                <button
                  type="button"
                  onClick={() => setShowPasswordPanel((p) => !p)}
                  className="inline-flex items-center gap-1.5 font-label text-label-md text-[#A9C6E5] hover:text-white dark:text-[#76A9E0] dark:hover:text-[#A6C8EF] hover:underline whitespace-nowrap"
                >
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Change Password</span>
                </button>
              </div>

              {showPasswordPanel && (
                <div className="p-gutter-sm rounded glademic-card-nested border flex flex-col gap-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Current password"
                      className="rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm"
                    />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password (min 6 chars)"
                      className="rounded border glademic-card-input px-2.5 py-1.5 font-body text-body-sm"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={isUpdatingPassword}
                      onClick={handleSendResetEmail}
                      className="font-label text-label-sm text-[#A9C6E5] hover:text-white dark:text-[#76A9E0] dark:hover:text-[#A6C8EF] hover:underline disabled:opacity-60"
                    >
                      Send Password Reset Email Instead
                    </button>
                    <button
                      type="button"
                      disabled={isUpdatingPassword}
                      onClick={handlePasswordUpdate}
                      className="px-3 py-1.5 rounded bg-[#A9C6E5] hover:bg-white dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-sm font-semibold transition-colors disabled:opacity-60"
                    >
                      {isUpdatingPassword ? 'Updating...' : 'Update Password'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* B. Academic Information (6 cols) */}
        <section className="glademic-card glademic-card-primary lg:col-span-6 border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <CardAmbientBackdrop variant={3} />
          <header className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-[#A9C6E5]/25 dark:border-[#304563]">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
              <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                Academic Information
              </h2>
            </div>
            <span className="font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              Institution record
            </span>
          </header>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-1">
              <dt className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                University Name
              </dt>
              <dd className="font-body text-body-md text-white dark:text-[#F2F5FA] font-medium">
                GLA University
              </dd>
            </div>

            <div className="flex flex-col gap-1">
              <dt className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                Course / Degree
              </dt>
              <dd className="font-body text-body-md text-white dark:text-[#F2F5FA] font-medium">
                B.Tech
              </dd>
            </div>

            <div className="flex flex-col gap-1">
              <dt className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                Branch / Specialization
              </dt>
              <dd
                className={`font-body text-body-md ${
                  activeStudent.branch
                    ? 'text-white dark:text-[#F2F5FA]'
                    : 'text-[#DCE5F2]/80 dark:text-[#BAC8D9]/80 italic'
                }`}
              >
                {activeStudent.branch || 'Not specified'}
              </dd>
            </div>

            <div className="flex flex-col gap-1">
              <dt className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                Current Year
              </dt>
              <dd className="font-body text-body-md text-white dark:text-[#F2F5FA]">
                {activeStudent.year || '1st Year'}
              </dd>
            </div>

            <div className="flex flex-col gap-1">
              <dt className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                Current Semester
              </dt>
              <dd className="font-body text-body-md text-white dark:text-[#F2F5FA]">
                {activeStudent.semester || 'Semester I'}
              </dd>
            </div>

            <div className="flex flex-col gap-1">
              <dt className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                Section / Class
              </dt>
              <dd className="font-body text-body-md text-white dark:text-[#F2F5FA]">
                {activeStudent.section || 'B.Tech Sem I Cohort'}
              </dd>
            </div>

            <div className="flex flex-col gap-1">
              <dt className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                Batch / Admission Year
              </dt>
              <dd className="font-body text-body-md text-white dark:text-[#F2F5FA] tabular-nums">
                {activeStudent.batch || '2026'}
              </dd>
            </div>

            <div className="flex flex-col gap-1">
              <dt className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                Class Mentor
              </dt>
              <dd className="font-body text-body-md text-white dark:text-[#F2F5FA] font-medium">
                {activeStudent.mentorName || 'Assigned Class Mentor'}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* C. Academic Overview & Enrolled Subjects */}
      <section className="glademic-card glademic-card-secondary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <CardAmbientBackdrop variant={5} />
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-gutter-sm border-b border-[#A9C6E5]/25 dark:border-[#304563]">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
            <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
              Academic Overview &amp; Enrolled Subjects
            </h2>
          </div>
          <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9] tabular-nums">
            {activeStudent.subjects.length} Official Subjects · Target {attendanceTarget}% Attendance · {overviewStats.pendingAssignments} Pending Assignments
          </p>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#A9C6E5]/25 dark:border-[#304563] font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                <th className="py-2.5 pr-4">Code</th>
                <th className="py-2.5 px-4">Subject Name</th>
                <th className="py-2.5 px-4">Faculty</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Classes</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Attendance</th>
                <th className="py-2.5 pl-4 text-right whitespace-nowrap">Marks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#A9C6E5]/20 dark:divide-[#304563] font-body text-body-sm">
              {activeSubjectViews.map((view) => {
                const hasAtt = view.attendancePercentage !== null;
                const hasMarks = view.marksRecords.length > 0 && view.marksPercentage !== null;
                const below = hasAtt && view.targetMet === false;

                return (
                  <tr key={view.subject.id} className="hover:bg-[#172D50]/25 dark:hover:bg-[#F1F6FC] transition-colors">
                    <td className="py-3 pr-4 font-mono text-xs text-[#A9C6E5] dark:text-[#76A9E0] whitespace-nowrap">
                      {view.subject.course_code}
                    </td>
                    <td className="py-3 px-4 font-medium text-white dark:text-[#F2F5FA]">
                      <button
                        type="button"
                        onClick={() => openSubjectDetails(view.subject.id)}
                        className="text-left hover:text-[#A9C6E5] dark:hover:text-[#A6C8EF] hover:underline"
                      >
                        {view.subject.name}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-[#DCE5F2] dark:text-[#BAC8D9] whitespace-nowrap">
                      {view.faculty.name}
                    </td>
                    <td className="py-3 px-4 text-right text-[#DCE5F2] dark:text-[#BAC8D9] tabular-nums whitespace-nowrap">
                      {hasAtt ? `${view.presentCount} / ${view.totalAttendance}` : '—'}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-medium tabular-nums whitespace-nowrap ${
                        !hasAtt
                          ? 'text-[#DCE5F2] dark:text-[#BAC8D9] font-normal'
                          : below
                          ? 'text-[#FFB4B4] dark:text-[#FCA5A5]'
                          : 'text-[#A9C6E5] dark:text-[#A6C8EF]'
                      }`}
                    >
                      {hasAtt ? `${view.attendancePercentage}%` : 'No attendance data'}
                    </td>
                    <td className="py-3 pl-4 text-right text-white dark:text-[#F2F5FA] tabular-nums whitespace-nowrap">
                      {hasMarks
                        ? `${view.totalObtainedMarks} / ${view.totalMaximumMarks} (${view.marksPercentage}%)`
                        : 'No marks available'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* D. Study Activity & Portal Configuration */}
      <section className="glademic-card glademic-card-primary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <CardAmbientBackdrop variant={2} />
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-gutter-sm border-b border-[#A9C6E5]/25 dark:border-[#304563]">
          <div>
            <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
              Weekly Study Log &amp; Portal Settings
            </h2>
            <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              7-day study hours logged in Student Portal and saved attendance warning preference
            </p>
          </div>
          <span className="font-label text-label-sm px-3 py-1 rounded-full bg-[#172D50]/65 text-[#A9C6E5] border border-[#A9C6E5]/25 dark:bg-[#EEF4FB] dark:text-[#172D50] dark:border-[#C5D8EE] tabular-nums self-start sm:self-auto">
            Saved Target: {activeStudent.attendanceTarget ?? 75}%
          </span>
        </header>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-gutter-sm">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'].map((day, idx) => (
            <div
              key={day}
              className="p-gutter-sm rounded glademic-card-nested border flex flex-col gap-0.5 text-center"
            >
              <span className="font-label text-label-sm text-[#A9C6E5] dark:text-[#24466F]">
                {day}
              </span>
              <span className="font-headline text-title-lg text-white dark:text-[#172D50] tabular-nums">
                {(activeStudent.weeklyHours[idx] ?? 0).toFixed(1)}h
              </span>
            </div>
          ))}
          <div className="p-gutter-sm rounded bg-[#365F8B] dark:bg-[#172D50] border border-[#7CA9DB]/40 dark:border-[#172D50] flex flex-col gap-0.5 text-center">
            <span className="font-label text-label-sm text-[#A9C6E5]">
              7-Day Total
            </span>
            <span className="font-headline text-title-lg text-white tabular-nums">
              {activeStudent.weeklyHours.reduce((sum, h) => sum + h, 0).toFixed(1)}h
            </span>
          </div>
        </div>

        {!canEditStudent && (
          <div className="pt-gutter-sm border-t border-[#A9C6E5]/25 dark:border-[#304563] flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              Jump directly to any section of {activeStudent.name}&apos;s Student Portal:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['overview', 'Dashboard'],
                  ['subjects', 'Academic Details'],
                  ['attendance', 'Attendance'],
                  ['assignments', 'Assignments'],
                  ['progress', 'Progress'],
                  ['assistant', 'AI Assistant'],
                  ['settings', 'Settings'],
                ] as const
              ).map(([targetRoute, label]) => (
                <button
                  key={targetRoute}
                  type="button"
                  onClick={() => setRoute(targetRoute)}
                  className="px-3 py-1.5 rounded glademic-card-nested border text-white dark:text-[#172D50] hover:bg-[#365F8B] dark:hover:bg-[#E2ECF7] font-label text-label-sm transition-colors"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </form>
  );
}
