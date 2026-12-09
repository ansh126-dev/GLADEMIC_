import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  Edit3,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useGlademic } from '../../context/GlademicContext';
import {
  OFFICIAL_COURSE_CATALOG,
  OFFICIAL_SUBJECT_NAMES,
} from '../../data/initialAcademicData';
import {
  changeCurrentUserPassword,
  mapFirebaseAuthError,
  sendAccountPasswordReset,
} from '../../lib/authService';
import { compressAvatarFile } from '../../lib/firebase';
import { UserAvatar } from '../common/UserAvatar';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

export function MentorProfileView() {
  const {
    role,
    mentorProfile,
    students,
    attendanceTarget,
    updateMentorProfile,
    setActiveStudentId,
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

  const [contactNumber, setContactNumber] = useState(mentorProfile?.contactNumber || '');
  const [department, setDepartment] = useState(mentorProfile?.department || '');
  const [officeRoom, setOfficeRoom] = useState(mentorProfile?.officeRoom || '');
  const [officeHours, setOfficeHours] = useState(mentorProfile?.officeHours || '');
  const [specialization, setSpecialization] = useState(mentorProfile?.specialization || '');
  const [qualifications, setQualifications] = useState(mentorProfile?.qualifications || '');
  const [experience, setExperience] = useState(mentorProfile?.experience || '');
  const [draftAvatar, setDraftAvatar] = useState(mentorProfile?.avatarUrl || '');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!mentorProfile) return;
    setContactNumber(mentorProfile.contactNumber || '');
    setDepartment(mentorProfile.department || '');
    setOfficeRoom(mentorProfile.officeRoom || '');
    setOfficeHours(mentorProfile.officeHours || '');
    setSpecialization(mentorProfile.specialization || '');
    setQualifications(mentorProfile.qualifications || '');
    setExperience(mentorProfile.experience || '');
    setDraftAvatar(mentorProfile.avatarUrl || '');
  }, [mentorProfile]);

  const cohortStats = useMemo(() => {
    const perStudent = students.map((stu) => {
      const attSubs = stu.subjects.filter((s) => s.total > 0);
      const avgAtt =
        attSubs.length > 0
          ? Math.round(
              attSubs.reduce((sum, s) => sum + (s.present / s.total) * 100, 0) /
                attSubs.length
            )
          : null;
      const markSubs = stu.subjects.filter((s) => s.maxMarks > 0 && s.marks > 0);
      const avgMarks =
        markSubs.length > 0
          ? Math.round(
              markSubs.reduce((sum, s) => sum + (s.marks / s.maxMarks) * 100, 0) /
                markSubs.length
            )
          : null;
      const belowSubjects = stu.subjects.filter(
        (s) =>
          s.total > 0 &&
          Math.round((s.present / s.total) * 100) < (s.targetAttendance ?? attendanceTarget)
      ).length;

      return {
        id: stu.id,
        name: stu.name,
        rollNo: stu.rollNo,
        email: stu.email,
        section: stu.section || stu.branch,
        avgAtt,
        avgMarks,
        belowSubjects,
      };
    });

    const attStudents = perStudent.filter((s) => s.avgAtt !== null);
    const cohortAvgAtt =
      attStudents.length > 0
        ? Math.round(
            attStudents.reduce((sum, s) => sum + (s.avgAtt ?? 0), 0) /
              attStudents.length
          )
        : null;
    const markStudents = perStudent.filter((s) => s.avgMarks !== null);
    const cohortAvgMarks =
      markStudents.length > 0
        ? Math.round(
            markStudents.reduce((sum, s) => sum + (s.avgMarks ?? 0), 0) /
              markStudents.length
          )
        : null;
    const studentsNeedingAttention = perStudent.filter((s) => s.belowSubjects > 0).length;

    return {
      perStudent,
      cohortAvgAtt,
      cohortAvgMarks,
      studentsNeedingAttention,
    };
  }, [students, attendanceTarget]);

  // Role-based access control guard
  if (role !== 'mentor' || !mentorProfile) {
    return (
      <section className="glademic-card glademic-card-primary border rounded-md p-gutter-xl shadow-sm flex flex-col items-center text-center gap-gutter-md max-w-xl mx-auto my-8">
        <CardAmbientBackdrop variant={0} />
        <div className="w-12 h-12 rounded-full bg-[#C65353]/85 text-white border border-[#FFB4B4]/40 flex items-center justify-center">
          <ShieldAlert className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-md text-white dark:text-[#F2F5FA]">
            Access Restricted
          </h1>
          <p className="font-body text-body-md text-[#DCE5F2] dark:text-[#BAC8D9]">
            Student accounts cannot access Class Mentor profile records.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRoute(role === 'student' ? 'student-profile' : 'overview')}
          className="px-gutter-md py-gutter-sm rounded bg-[#7CA9DB] hover:bg-[#A9C6E5] dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-md font-semibold transition-colors duration-150"
        >
          {role === 'student' ? 'Go to My Student Profile' : 'Return to Dashboard'}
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
        await updateMentorProfile({ avatarUrl: compressed });
        setSuccessMsg('Mentor profile picture saved to Firestore.');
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
        await updateMentorProfile({ avatarUrl: '' });
        setSuccessMsg('Profile picture removed.');
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Failed to remove profile picture.'
        );
      }
    }
  };

  const handleCancel = () => {
    setContactNumber(mentorProfile.contactNumber || '');
    setDepartment(mentorProfile.department || '');
    setOfficeRoom(mentorProfile.officeRoom || '');
    setOfficeHours(mentorProfile.officeHours || '');
    setSpecialization(mentorProfile.specialization || '');
    setQualifications(mentorProfile.qualifications || '');
    setExperience(mentorProfile.experience || '');
    setDraftAvatar(mentorProfile.avatarUrl || '');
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
      await updateMentorProfile({
        avatarUrl: draftAvatar,
        contactNumber: cleanedPhone,
        department: department.trim(),
        officeRoom: officeRoom.trim(),
        officeHours: officeHours.trim() || 'Thursday · 2:00 PM',
        specialization: specialization.trim(),
        qualifications: qualifications.trim(),
        experience: experience.trim(),
      });
      setIsEditing(false);
      setSuccessMsg('Class Mentor profile changes saved to Cloud Firestore.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save mentor profile changes.'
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
      await sendAccountPasswordReset(mentorProfile.email);
      setSuccessMsg(`Password recovery link sent to ${mentorProfile.email}.`);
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
            Class Mentor Profile
          </h1>
          <p className="font-body text-body-md text-[#667386] dark:text-[#BAC8D9]">
            GLA University · Faculty Identity, Credentials &amp; Mentorship Oversight
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
          {!isEditing ? (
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

      {/* Authoritative Faculty Identity Card */}
      <section className="glademic-card glademic-card-primary border rounded-md p-gutter-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg">
        <CardAmbientBackdrop variant={4} />
        <div className="flex flex-col sm:flex-row sm:items-center gap-gutter-lg">
          <div className="relative self-start sm:self-auto shrink-0">
            <UserAvatar
              src={draftAvatar}
              name={mentorProfile.name}
              sizeClass="w-24 h-24 text-xl"
            />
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
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="inline-flex items-center gap-1.5 font-label text-label-sm text-[#A9C6E5] dark:text-[#76A9E0] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{mentorProfile.designation} · GLA University</span>
            </div>
            <h2 className="font-headline text-headline-md text-white dark:text-[#F2F5FA]">
              {mentorProfile.name}
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              <span className="font-mono tabular-nums">{mentorProfile.facultyId}</span>
              <span aria-hidden="true">·</span>
              <span>{mentorProfile.email}</span>
              <span aria-hidden="true">·</span>
              <span>{mentorProfile.assignedSection}</span>
            </div>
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
          </div>
        </div>

        {/* Live Cohort Oversight Metrics */}
        <div className="grid grid-cols-3 gap-gutter-md pt-gutter-md md:pt-0 border-t md:border-t-0 md:border-l border-[#A9C6E5]/25 dark:border-[#304563] md:pl-gutter-lg shrink-0">
          <div>
            <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">Student Accounts</p>
            <p className="font-headline text-headline-md text-white dark:text-[#F2F5FA] tabular-nums">
              {students.length}
            </p>
          </div>
          <div>
            <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">Subjects Managed</p>
            <p className="font-headline text-headline-md text-white dark:text-[#F2F5FA] tabular-nums">
              {OFFICIAL_SUBJECT_NAMES.length}
            </p>
          </div>
          <div>
            <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">Cohort Attend.</p>
            <p className="font-headline text-headline-md text-white dark:text-[#F2F5FA] tabular-nums">
              {cohortStats.cohortAvgAtt !== null ? `${cohortStats.cohortAvgAtt}%` : 'No data'}
            </p>
          </div>
        </div>
      </section>

      {/* Main 2-Column Faculty Information Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* A. Personal Information (6 cols) */}
        <section className="glademic-card glademic-card-secondary lg:col-span-6 border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <CardAmbientBackdrop variant={1} />
          <header className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-[#A9C6E5]/25 dark:border-[#304563]">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
              <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                Personal Information
              </h2>
            </div>
            <span className="font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              {isEditing ? 'Editing faculty details' : 'Stored in Firestore'}
            </span>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                <Lock className="w-3 h-3" aria-hidden="true" />
                <span>Full Name</span>
              </span>
              <p className="font-body text-body-md text-white dark:text-[#F2F5FA] font-medium">
                {mentorProfile.name}
              </p>
            </div>

            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                <Lock className="w-3 h-3" aria-hidden="true" />
                <span>Employee / Faculty ID</span>
              </span>
              <p className="font-mono text-body-md text-white dark:text-[#F2F5FA] tabular-nums">
                {mentorProfile.facultyId}
              </p>
            </div>

            <div className="sm:col-span-2 flex flex-col gap-1">
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                <Mail className="w-3 h-3" aria-hidden="true" />
                <span>Official Email Address</span>
              </span>
              <p className="font-body text-body-md text-white dark:text-[#F2F5FA]">
                {mentorProfile.email}
              </p>
            </div>

            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                <Lock className="w-3 h-3" aria-hidden="true" />
                <span>Designation</span>
              </span>
              <p className="font-body text-body-md text-white dark:text-[#F2F5FA] font-medium">
                {mentorProfile.designation}
              </p>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="mentor-phone"
                className="inline-flex items-center gap-1 font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]"
              >
                <Phone className="w-3 h-3" aria-hidden="true" />
                <span>Contact Number</span>
              </label>
              {isEditing ? (
                <input
                  id="mentor-phone"
                  type="tel"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="e.g. +91 98765 01234"
                  className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-xs font-body text-body-md"
                />
              ) : (
                <p
                  className={`font-body text-body-md tabular-nums ${
                    mentorProfile.contactNumber
                      ? 'text-white dark:text-[#F2F5FA]'
                      : 'text-[#DCE5F2]/80 dark:text-[#BAC8D9]/80 italic'
                  }`}
                >
                  {mentorProfile.contactNumber || 'Not provided'}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="mentor-dept"
                className="inline-flex items-center gap-1 font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]"
              >
                <Building2 className="w-3 h-3" aria-hidden="true" />
                <span>Department</span>
              </label>
              {isEditing ? (
                <input
                  id="mentor-dept"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Enter department"
                  className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-xs font-body text-body-md"
                />
              ) : (
                <p
                  className={`font-body text-body-md ${
                    mentorProfile.department
                      ? 'text-white dark:text-[#F2F5FA]'
                      : 'text-[#DCE5F2]/80 dark:text-[#BAC8D9]/80 italic'
                  }`}
                >
                  {mentorProfile.department || 'Not specified'}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="mentor-room"
                className="inline-flex items-center gap-1 font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]"
              >
                <MapPin className="w-3 h-3" aria-hidden="true" />
                <span>Faculty Office / Room No.</span>
              </label>
              {isEditing ? (
                <input
                  id="mentor-room"
                  type="text"
                  value={officeRoom}
                  onChange={(e) => setOfficeRoom(e.target.value)}
                  placeholder="e.g. Academic Block II, Room 204"
                  className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-xs font-body text-body-md"
                />
              ) : (
                <p
                  className={`font-body text-body-md ${
                    mentorProfile.officeRoom
                      ? 'text-white dark:text-[#F2F5FA]'
                      : 'text-[#DCE5F2]/80 dark:text-[#BAC8D9]/80 italic'
                  }`}
                >
                  {mentorProfile.officeRoom || 'Not provided'}
                </p>
              )}
            </div>

            <div className="sm:col-span-2 flex flex-col gap-1">
              <label
                htmlFor="mentor-hours"
                className="inline-flex items-center gap-1 font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]"
              >
                <Clock className="w-3 h-3" aria-hidden="true" />
                <span>Student Office Hours</span>
              </label>
              {isEditing ? (
                <input
                  id="mentor-hours"
                  type="text"
                  value={officeHours}
                  onChange={(e) => setOfficeHours(e.target.value)}
                  placeholder="e.g. Thursday · 2:00 PM"
                  className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-xs font-body text-body-md"
                />
              ) : (
                <p className="font-body text-body-md text-white dark:text-[#F2F5FA]">
                  {mentorProfile.officeHours || 'Thursday · 2:00 PM'}
                </p>
              )}
            </div>
          </div>

          {/* Password & Security */}
          <div className="pt-gutter-sm border-t border-[#A9C6E5]/25 dark:border-[#304563] flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
                Faculty ID, Official Email, and Designation are locked.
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
        </section>

        {/* B. Professional Information (6 cols) */}
        <section className="glademic-card glademic-card-primary lg:col-span-6 border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <CardAmbientBackdrop variant={3} />
          <header className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-[#A9C6E5]/25 dark:border-[#304563]">
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
              <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                Professional Information
              </h2>
            </div>
            <span className="font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              Academic assignment
            </span>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="mentor-spec"
                className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]"
              >
                Department / Specialization
              </label>
              {isEditing ? (
                <input
                  id="mentor-spec"
                  type="text"
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  placeholder="Enter specialization"
                  className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-xs font-body text-body-md"
                />
              ) : (
                <p
                  className={`font-body text-body-md ${
                    mentorProfile.specialization
                      ? 'text-white dark:text-[#F2F5FA]'
                      : 'text-[#DCE5F2]/80 dark:text-[#BAC8D9]/80 italic'
                  }`}
                >
                  {mentorProfile.specialization || 'Not specified'}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="mentor-qual"
                className="inline-flex items-center gap-1 font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]"
              >
                <Award className="w-3 h-3" aria-hidden="true" />
                <span>Academic Qualifications</span>
              </label>
              {isEditing ? (
                <input
                  id="mentor-qual"
                  type="text"
                  value={qualifications}
                  onChange={(e) => setQualifications(e.target.value)}
                  placeholder="e.g. Ph.D., M.Tech"
                  className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-xs font-body text-body-md"
                />
              ) : (
                <p
                  className={`font-body text-body-md ${
                    mentorProfile.qualifications
                      ? 'text-white dark:text-[#F2F5FA]'
                      : 'text-[#DCE5F2]/80 dark:text-[#BAC8D9]/80 italic'
                  }`}
                >
                  {mentorProfile.qualifications || 'Not provided'}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="mentor-exp"
                className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]"
              >
                Teaching Experience
              </label>
              {isEditing ? (
                <input
                  id="mentor-exp"
                  type="text"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  placeholder="e.g. 8 Years"
                  className="w-full rounded border glademic-card-input px-gutter-sm py-gutter-xs font-body text-body-md"
                />
              ) : (
                <p
                  className={`font-body text-body-md ${
                    mentorProfile.experience
                      ? 'text-white dark:text-[#F2F5FA]'
                      : 'text-[#DCE5F2]/80 dark:text-[#BAC8D9]/80 italic'
                  }`}
                >
                  {mentorProfile.experience || 'Not specified'}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                Current Academic Session
              </span>
              <p className="font-body text-body-md text-white dark:text-[#F2F5FA] font-medium">
                {mentorProfile.session}
              </p>
            </div>

            <div className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                Assigned Class / Section
              </span>
              <p className="font-body text-body-md text-white dark:text-[#F2F5FA]">
                {mentorProfile.assignedSection}
              </p>
            </div>

            <div className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                Student Batch
              </span>
              <p className="font-body text-body-md text-white dark:text-[#F2F5FA] tabular-nums">
                {mentorProfile.studentBatch}
              </p>
            </div>
          </div>

          <div className="pt-gutter-sm border-t border-[#A9C6E5]/25 dark:border-[#304563] flex flex-col gap-2">
            <div className="flex items-center gap-1.5 font-label text-label-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              <BookOpen className="w-3.5 h-3.5 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
              <span>Subjects Assigned ({OFFICIAL_COURSE_CATALOG.length})</span>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 font-body text-body-sm text-white dark:text-[#F2F5FA]">
              {OFFICIAL_COURSE_CATALOG.map((course) => (
                <li
                  key={course.courseCode}
                  className="truncate"
                  title={`${course.courseCode} · ${course.name}`}
                >
                  <span className="font-mono text-xs text-[#A9C6E5] dark:text-[#76A9E0] mr-1.5">
                    {course.courseCode}
                  </span>
                  {course.name}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* C. Mentorship Overview & Cohort Performance */}
      <section className="glademic-card glademic-card-secondary border rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <CardAmbientBackdrop variant={5} />
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-gutter-sm border-b border-[#A9C6E5]/25 dark:border-[#304563]">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0]" aria-hidden="true" />
            <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
              Mentorship Overview
            </h2>
          </div>
          <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9] tabular-nums">
            Cohort Avg Attendance: {cohortStats.cohortAvgAtt !== null ? `${cohortStats.cohortAvgAtt}%` : 'No data'} · Cohort Avg Marks: {cohortStats.cohortAvgMarks !== null ? `${cohortStats.cohortAvgMarks}%` : 'No data'} · {cohortStats.studentsNeedingAttention} Student(s) Below {attendanceTarget}%
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md pb-gutter-sm border-b border-[#A9C6E5]/25 dark:border-[#304563]">
          <div>
            <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
              Total Registered Students
            </p>
            <p className="font-body text-body-md font-medium text-white dark:text-[#F2F5FA] tabular-nums">
              {students.length} Student Portal Account(s)
            </p>
          </div>
          <div>
            <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
              Assigned Classes / Sections
            </p>
            <p className="font-body text-body-md font-medium text-white dark:text-[#F2F5FA]">
              {mentorProfile.assignedSection}
            </p>
          </div>
          <div>
            <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
              Mentor UID
            </p>
            <p className="font-mono text-xs text-[#DCE5F2] dark:text-[#BAC8D9] truncate" title={mentorProfile.id}>
              {mentorProfile.id}
            </p>
          </div>
        </div>

        {/* Live Cohort Student Performance Table */}
        {cohortStats.perStudent.length === 0 ? (
          <div className="p-gutter-lg rounded glademic-card-nested border text-center flex flex-col gap-1">
            <p className="font-title text-title-md text-white dark:text-[#F2F5FA]">
              No Student Portal accounts registered yet
            </p>
            <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9]">
              Every student who signs in via the Student Portal will appear here automatically with live profile, attendance, and marks details.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#A9C6E5]/25 dark:border-[#304563] font-label text-label-sm text-[#A9C6E5] dark:text-[#9CB3CF]">
                  <th className="py-2.5 pr-4">Student Details</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Roll Number</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Avg Attendance</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Avg Marks</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Below Target</th>
                  <th className="py-2.5 pl-4 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#A9C6E5]/20 dark:divide-[#304563] font-body text-body-sm">
                {cohortStats.perStudent.map((stu) => (
                  <tr key={stu.id} className="hover:bg-[#172D50]/25 dark:hover:bg-[#F1F6FC] transition-colors">
                    <td className="py-3 pr-4">
                      <p className="font-medium text-white dark:text-[#F2F5FA]">{stu.name}</p>
                      <p className="text-xs text-[#DCE5F2] dark:text-[#BAC8D9] truncate max-w-[260px]">
                        {stu.email}
                        {stu.section ? ` · ${stu.section}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono text-[#DCE5F2] dark:text-[#BAC8D9] tabular-nums whitespace-nowrap">
                      {stu.rollNo}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-medium tabular-nums whitespace-nowrap ${
                        stu.avgAtt === null
                          ? 'text-[#DCE5F2] dark:text-[#BAC8D9] font-normal'
                          : stu.avgAtt < attendanceTarget
                          ? 'text-[#FFB4B4] dark:text-[#FCA5A5]'
                          : 'text-[#A9C6E5] dark:text-[#A6C8EF]'
                      }`}
                    >
                      {stu.avgAtt !== null ? `${stu.avgAtt}%` : 'No data'}
                    </td>
                    <td className="py-3 px-4 text-right text-white dark:text-[#F2F5FA] tabular-nums whitespace-nowrap">
                      {stu.avgMarks !== null ? `${stu.avgMarks}%` : 'No data'}
                    </td>
                    <td className="py-3 px-4 text-right text-[#DCE5F2] dark:text-[#BAC8D9] tabular-nums whitespace-nowrap">
                      {stu.belowSubjects} subject(s)
                    </td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveStudentId(stu.id);
                            setRoute('student-profile');
                          }}
                          className="font-label text-label-sm text-[#DCE5F2] hover:text-white dark:text-[#BAC8D9] dark:hover:text-[#F2F5FA] hover:underline"
                        >
                          Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveStudentId(stu.id);
                            setRoute('overview');
                          }}
                          className="font-label text-label-sm text-[#A9C6E5] hover:text-white dark:text-[#76A9E0] dark:hover:text-[#A6C8EF] hover:underline"
                        >
                          Dashboard →
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </form>
  );
}
