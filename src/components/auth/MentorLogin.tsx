import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Hash,
  Loader2,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  User,
  UserCheck,
} from 'lucide-react';
import { useGlademic } from '../../context/GlademicContext';
import { mapFirebaseAuthError, sendAccountPasswordReset } from '../../lib/authService';
import { FIREBASE_CONSTRAINTS } from '../../lib/firebase';
import { AmbientSceneBackground } from '../common/AmbientSceneBackground';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

const REMEMBERED_MENTOR_KEY = 'glademic_remembered_mentor_id';

function getInitialRememberedMentor(): { identifier: string; remember: boolean } {
  try {
    const saved = localStorage.getItem(REMEMBERED_MENTOR_KEY);
    if (saved) {
      return { identifier: saved, remember: true };
    }
  } catch {
    // Ignore storage errors
  }
  return { identifier: '', remember: true };
}

export function MentorLogin() {
  const {
    setRoute,
    loginWithCredentials,
    loginWithGoogle,
    completeGoogleMentor,
    cancelPendingAuth,
    registerMentor,
    firebaseUser,
    role,
    darkMode,
    setDarkMode,
  } = useGlademic();
  const initialRemembered = getInitialRememberedMentor();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [googleOnboarding, setGoogleOnboarding] = useState<{
    email: string;
    displayName: string;
  } | null>(() => {
    if (
      firebaseUser &&
      !role &&
      firebaseUser.providerData.some((p) => p.providerId === 'google.com')
    ) {
      return {
        email: firebaseUser.email || '',
        displayName: firebaseUser.displayName || '',
      };
    }
    return null;
  });
  const [identifier, setIdentifier] = useState(initialRemembered.identifier);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(initialRemembered.remember);

  // Registration-only fields
  const [fullName, setFullName] = useState(
    () => firebaseUser?.displayName || ''
  );
  const [facultyId, setFacultyId] = useState('');
  const [department, setDepartment] = useState('Computer Engineering & Applications');

  // Password recovery state
  const [showForgotBox, setShowForgotBox] = useState(false);
  const [resetEmail, setResetEmail] = useState(
    initialRemembered.identifier.includes('@') ? initialRemembered.identifier : ''
  );
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [resetSuccessMsg, setResetSuccessMsg] = useState('');

  const [identifierError, setIdentifierError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [bannerError, setBannerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    try {
      localStorage.setItem('glademic_theme', next ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  };

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setIdentifierError('');
    setPasswordError('');
    setBannerError('');
    setResetSuccessMsg('');
    setShowForgotBox(false);
  };

  const validateIdentifier = (value: string): string => {
    if (!value) {
      return 'Please enter your official GLA faculty email address.';
    }
    if (!value.includes('@')) {
      return 'Please sign in with your registered official email address (Faculty ID login is unavailable on this tier).';
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(value) || value.length > FIREBASE_CONSTRAINTS.emailMax) {
      return 'Please enter a valid official email address.';
    }
    return '';
  };

  const handlePasswordReset = async () => {
    setBannerError('');
    setResetSuccessMsg('');
    const targetEmail = (resetEmail || (identifier.includes('@') ? identifier : '')).trim();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setBannerError('Enter your registered official email address to send a password reset link.');
      return;
    }

    setIsSendingReset(true);
    try {
      await sendAccountPasswordReset(targetEmail);
      setResetSuccessMsg(`Password reset email sent to ${targetEmail}. Check your inbox.`);
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err));
    } finally {
      setIsSendingReset(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isSubmitting || isGoogleSubmitting) return;
    setBannerError('');
    setResetSuccessMsg('');
    setIsGoogleSubmitting(true);
    try {
      const res = await loginWithGoogle('mentor', rememberMe);
      if (res.needsProfileCompletion) {
        setGoogleOnboarding({ email: res.email, displayName: res.displayName });
        if (!fullName && res.displayName) {
          setFullName(res.displayName);
        }
      }
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err));
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  const handleCompleteGoogleProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (fullName.trim().length < FIREBASE_CONSTRAINTS.nameMin) {
      setBannerError('Please enter your full name (at least 2 characters).');
      return;
    }
    const cleanFacId = facultyId.trim();
    if (
      cleanFacId.length < FIREBASE_CONSTRAINTS.facultyIdMin ||
      cleanFacId.length > FIREBASE_CONSTRAINTS.facultyIdMax ||
      !FIREBASE_CONSTRAINTS.idPattern.test(cleanFacId)
    ) {
      setBannerError(
        'Faculty ID must be 3–40 characters (letters, numbers, hyphens, or underscores).'
      );
      return;
    }

    setBannerError('');
    setIsSubmitting(true);
    try {
      await completeGoogleMentor({
        name: fullName.trim(),
        facultyId: cleanFacId,
        department: department.trim(),
      });
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelGoogleOnboarding = async () => {
    await cancelPendingAuth();
    setGoogleOnboarding(null);
    setBannerError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isGoogleSubmitting) return;

    const idTrimmed = identifier.trim();
    const pwTrimmed = password;

    const idErr = validateIdentifier(idTrimmed);
    const pwErr =
      pwTrimmed.length < 6 ? 'Password must be at least 6 characters.' : '';

    setIdentifierError(idErr);
    setPasswordError(pwErr);

    if (mode === 'register') {
      if (fullName.trim().length < FIREBASE_CONSTRAINTS.nameMin) {
        setBannerError('Please enter your full name (at least 2 characters).');
        return;
      }
      const cleanFacId = facultyId.trim();
      if (
        cleanFacId.length < FIREBASE_CONSTRAINTS.facultyIdMin ||
        cleanFacId.length > FIREBASE_CONSTRAINTS.facultyIdMax ||
        !FIREBASE_CONSTRAINTS.idPattern.test(cleanFacId)
      ) {
        setBannerError(
          'Faculty ID must be 3–40 characters (letters, numbers, hyphens, or underscores).'
        );
        return;
      }
    }

    if (idErr || pwErr) {
      setBannerError('Please correct the highlighted fields to continue.');
      return;
    }

    setBannerError('');
    setResetSuccessMsg('');
    setIsSubmitting(true);

    try {
      if (rememberMe && idTrimmed.includes('@')) {
        localStorage.setItem(REMEMBERED_MENTOR_KEY, idTrimmed.toLowerCase());
      } else if (!rememberMe) {
        localStorage.removeItem(REMEMBERED_MENTOR_KEY);
      }
    } catch {
      // Ignore storage errors
    }

    try {
      if (mode === 'login') {
        await loginWithCredentials('mentor', idTrimmed, pwTrimmed, rememberMe);
      } else {
        await registerMentor(
          {
            name: fullName.trim(),
            facultyId: facultyId.trim(),
            email: idTrimmed,
            password: pwTrimmed,
            department: department.trim(),
          },
          rememberMe
        );
      }
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F1EBDD] text-[#29364A] dark:bg-[#0B1426] dark:text-[#F2F5FA] transition-colors duration-200 relative overflow-hidden">
      <AmbientSceneBackground variant="mentor-login" />

      {/* Top Navigation Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setRoute('landing')}
          className="flex items-center gap-3 whitespace-nowrap shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#172D50] dark:focus-visible:ring-[#76A9E0] rounded-lg pr-1"
        >
          <div className="w-9 h-9 rounded-lg bg-[#172D50] dark:bg-[#25466D] text-[#A9C6E5] dark:text-[#A6C8EF] border border-[#7CA9DB]/30 flex items-center justify-center shadow-xs shrink-0 transition-colors duration-200">
            <GraduationCap className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="font-headline text-title-lg font-bold tracking-tight text-[#172D50] dark:text-[#F2F5FA] transition-colors duration-200">
            GLADEMIC
          </span>
        </button>

        {/* Right Controls: Back to Homepage & Light / Dark Mode Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setRoute('landing')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-[#667386] dark:text-[#BAC8D9] hover:text-[#172D50] dark:hover:text-[#F2F5FA] hover:bg-[#E5DEC9] dark:hover:bg-[#1A3152] transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24466F] dark:focus-visible:ring-[#76A9E0]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Homepage</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-pressed={darkMode}
            className="inline-flex items-center gap-1 p-1 rounded-full bg-[#E8E0CF] dark:bg-[#1A3152] border border-[#DCD5C8] dark:border-[#304563] shadow-xs hover:border-[#7CA9DB]/50 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24466F] dark:focus-visible:ring-[#76A9E0] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0B1426] shrink-0"
          >
            <span
              className={`inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors duration-200 ${
                !darkMode
                  ? 'bg-[#172D50] text-white shadow-xs'
                  : 'text-[#BAC8D9] hover:text-[#F2F5FA]'
              }`}
            >
              <Sun className="w-4 h-4" aria-hidden="true" />
            </span>
            <span
              className={`inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors duration-200 ${
                darkMode
                  ? 'bg-[#76A9E0] text-[#0B1426] shadow-xs'
                  : 'text-[#667386] hover:text-[#172D50]'
              }`}
            >
              <Moon className="w-4 h-4" aria-hidden="true" />
            </span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-6 sm:py-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Authoritative Mentor Context & Cohort Illustration (Desktop) */}
          <section
            aria-label="Class Mentor Portal Overview"
            className="hidden lg:flex lg:col-span-5 flex-col gap-6"
          >
            <div className="flex flex-col gap-3">
              <p className="font-label text-label-md font-medium text-[#24466F] dark:text-[#A6C8EF] tracking-wide">
                Class Mentor Portal · GLA University
              </p>
              <h2 className="font-display font-bold text-3xl leading-tight tracking-tight text-[#172D50] dark:text-[#F2F5FA] text-balance">
                Academic oversight with clarity.
              </h2>
              <p className="font-body text-body-md text-[#667386] dark:text-[#BAC8D9] text-pretty max-w-md">
                Monitor B.Tech cohort attendance thresholds, review subject-level performance, and guide students early.
              </p>
            </div>

            {/* Clean Geometric Mentor Oversight SVG Illustration */}
            <div className="glademic-card glademic-card-midnight rounded-2xl p-6">
              <CardAmbientBackdrop variant={2} tone="navy" />
              <svg
                viewBox="0 0 360 190"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-auto"
                role="img"
                aria-label="Illustration of mentor cohort oversight dashboard with attendance threshold analytics"
              >
                <rect
                  x="8"
                  y="10"
                  width="344"
                  height="170"
                  rx="14"
                  className="fill-[#102442] dark:fill-[#0B1426] stroke-[#7CA9DB]/25 dark:stroke-[#304563]"
                  strokeWidth="1.2"
                />
                <rect
                  x="26"
                  y="26"
                  width="308"
                  height="38"
                  rx="9"
                  className="fill-[#24466F] dark:fill-[#1A3152] stroke-[#A9C6E5]/20 dark:stroke-[#304563]"
                  strokeWidth="1"
                />
                <circle cx="48" cy="45" r="11" fill="#7CA9DB" fillOpacity="0.22" />
                <path
                  d="M48 39L43 41.2V45.4C43 48.6 45.1 51.5 48 52.3C50.9 51.5 53 48.6 53 45.4V41.2L48 39Z"
                  stroke="#A9C6E5"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <rect x="68" y="40" width="96" height="6" rx="3" fill="#FFFFFF" fillOpacity="0.9" />
                <rect x="68" y="50" width="60" height="4" rx="2" fill="#A9C6E5" fillOpacity="0.7" />
                <rect x="274" y="39" width="46" height="12" rx="6" fill="#7CA9DB" fillOpacity="0.3" />
                <rect
                  x="26"
                  y="74"
                  width="186"
                  height="90"
                  rx="10"
                  className="fill-[#24466F] dark:fill-[#1A3152] stroke-[#A9C6E5]/20 dark:stroke-[#304563]"
                  strokeWidth="1"
                />
                <circle cx="44" cy="95" r="7" fill="#7CA9DB" fillOpacity="0.45" />
                <rect x="59" y="92" width="76" height="6" rx="3" fill="#DCE5F2" fillOpacity="0.9" />
                <rect x="166" y="92" width="32" height="6" rx="3" fill="#7CA9DB" />
                <circle cx="44" cy="119" r="7" fill="#A9C6E5" fillOpacity="0.4" />
                <rect x="59" y="116" width="64" height="6" rx="3" fill="#DCE5F2" fillOpacity="0.75" />
                <rect x="166" y="116" width="32" height="6" rx="3" fill="#A9C6E5" />
                <circle cx="44" cy="143" r="7" fill="#D69A38" fillOpacity="0.4" />
                <rect x="59" y="140" width="84" height="6" rx="3" fill="#DCE5F2" fillOpacity="0.75" />
                <rect x="166" y="140" width="32" height="6" rx="3" fill="#F2C97D" />
                <rect
                  x="224"
                  y="74"
                  width="110"
                  height="90"
                  rx="10"
                  className="fill-[#365F8B] dark:fill-[#25466D] stroke-[#A9C6E5]/25 dark:stroke-[#304563]"
                  strokeWidth="1"
                />
                <line
                  x1="236"
                  y1="115"
                  x2="322"
                  y2="115"
                  stroke="#7CA9DB"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                  strokeOpacity="0.7"
                />
                <path
                  d="M236 138L254 126L272 131L292 106L318 96"
                  stroke="#A9C6E5"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="292" cy="106" r="3.5" fill="#F2C97D" />
                <circle cx="318" cy="96" r="3.5" fill="#A9C6E5" />
                <rect x="236" y="148" width="52" height="5" rx="2.5" fill="#DCE5F2" fillOpacity="0.6" />
              </svg>
            </div>

            {/* Quiet Unboxed Key Context */}
            <div className="pt-4 border-t border-[#DCD5C8] dark:border-[#304563] grid grid-cols-2 gap-6">
              <div>
                <p className="font-headline text-title-lg font-semibold text-[#172D50] dark:text-[#F2F5FA] tabular-nums">
                  B.Tech Sem I
                </p>
                <p className="font-body text-body-sm text-[#667386] dark:text-[#BAC8D9]">
                  Assigned student cohort
                </p>
              </div>
              <div>
                <p className="font-headline text-title-lg font-semibold text-[#24466F] dark:text-[#A6C8EF] tabular-nums">
                  75% Threshold
                </p>
                <p className="font-body text-body-sm text-[#667386] dark:text-[#BAC8D9]">
                  Early warning tracking
                </p>
              </div>
            </div>
          </section>

          {/* Right Column: Class Mentor Login / Registration Card */}
          <section
            aria-label="Class Mentor Login Form"
            className="lg:col-span-7 flex flex-col items-center lg:items-end"
          >
            <div className="w-full max-w-[440px] flex flex-col gap-4">
              {/* Mobile/Tablet Back to Homepage link */}
              <div className="sm:hidden">
                <button
                  type="button"
                  onClick={() => setRoute('landing')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#667386] dark:text-[#BAC8D9] hover:text-[#172D50] dark:hover:text-[#F2F5FA] transition-colors duration-200"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Back to Homepage</span>
                </button>
              </div>

              <div className="glademic-card glademic-card-secondary rounded-2xl p-6 sm:p-8 flex flex-col gap-5">
                <CardAmbientBackdrop variant={4} />
                {/* Authoritative Header */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#172D50]/85 dark:bg-[#EEF4FB] text-[#A9C6E5] dark:text-[#172D50] border border-[#A9C6E5]/35 dark:border-[#C5D8EE] flex items-center justify-center shrink-0">
                      <UserCheck className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DCE5F2] dark:text-[#BAC8D9]">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#A9C6E5] dark:text-[#A6C8EF]" aria-hidden="true" />
                      <span>Class Mentor Portal</span>
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <h1 className="font-display font-bold text-2xl sm:text-[26px] leading-tight tracking-tight text-white dark:text-[#F2F5FA]">
                      {googleOnboarding
                        ? 'Complete Mentor Profile'
                        : mode === 'login'
                        ? 'Welcome Back, Mentor!'
                        : 'Mentor Registration'}
                    </h1>
                    <p className="font-body text-body-md text-[#DCE5F2] dark:text-[#BAC8D9]">
                      {googleOnboarding
                        ? `Signed in as ${googleOnboarding.email}. Add your Faculty ID to enter the Mentor Portal.`
                        : mode === 'login'
                        ? 'Sign in to manage your students and academic activities.'
                        : 'Create your Class Mentor faculty account with your GLA University email and Faculty ID.'}
                    </p>
                  </div>
                </div>

                {googleOnboarding ? (
                  <form onSubmit={handleCompleteGoogleProfile} noValidate className="flex flex-col gap-4">
                    {bannerError && (
                      <div
                        role="alert"
                        className="p-3 rounded-xl bg-[#5C1F26]/90 border border-[#FCA5A5]/45 text-[#FFDADA] dark:bg-[#FEE2E2] dark:border-[#FCA5A5] dark:text-[#991B1B] flex items-start gap-2.5"
                      >
                        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                        <p className="font-body text-body-sm">{bannerError}</p>
                      </div>
                    )}

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="mentor-google-name"
                        className="font-label text-label-lg font-medium text-white dark:text-[#F2F5FA]"
                      >
                        Full Name
                      </label>
                      <div className="relative flex items-center">
                        <User
                          className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0] absolute left-3.5 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="mentor-google-name"
                          type="text"
                          value={fullName}
                          disabled={isSubmitting}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Enter your full name"
                          required
                          className="w-full rounded-xl glademic-card-input pl-10 pr-4 py-2.5 font-body text-body-md"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="mentor-google-faculty-id"
                          className="font-label text-label-lg font-medium text-white dark:text-[#F2F5FA]"
                        >
                          Faculty ID
                        </label>
                        <div className="relative flex items-center">
                          <Hash
                            className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0] absolute left-3.5 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="mentor-google-faculty-id"
                            type="text"
                            value={facultyId}
                            disabled={isSubmitting}
                            onChange={(e) => setFacultyId(e.target.value)}
                            placeholder="e.g. FAC-GLA-108"
                            required
                            className="w-full rounded-xl glademic-card-input pl-10 pr-3 py-2.5 font-body text-body-md"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="mentor-google-department"
                          className="font-label text-label-lg font-medium text-white dark:text-[#F2F5FA]"
                        >
                          Department
                        </label>
                        <input
                          id="mentor-google-department"
                          type="text"
                          value={department}
                          disabled={isSubmitting}
                          onChange={(e) => setDepartment(e.target.value)}
                          placeholder="e.g. Computer Engineering"
                          className="w-full rounded-xl glademic-card-input px-3.5 py-2.5 font-body text-body-md"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="mt-1 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#A9C6E5] hover:bg-white dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-lg font-semibold shadow-sm hover:shadow transition-all duration-200 disabled:opacity-75 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          <span>Saving profile...</span>
                        </>
                      ) : (
                        <>
                          <span>Save &amp; Enter Mentor Portal</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleCancelGoogleOnboarding}
                      className="w-full py-2 text-xs font-medium text-[#DCE5F2] dark:text-[#475569] hover:text-white dark:hover:text-[#172D50] transition-colors"
                    >
                      Cancel and use another account
                    </button>
                  </form>
                ) : (
                <>
                {/* Sign In / Create Account Switcher */}
                <div className="grid grid-cols-2 p-1 rounded-xl glademic-card-nested">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`py-2 rounded-lg font-label text-xs font-semibold transition-colors ${
                      mode === 'login'
                        ? 'bg-[#24466F] dark:bg-[#172D50] text-white dark:text-white shadow-xs'
                        : 'text-[#DCE5F2] dark:text-[#475569] hover:text-white dark:hover:text-[#172D50]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className={`py-2 rounded-lg font-label text-xs font-semibold transition-colors ${
                      mode === 'register'
                        ? 'bg-[#24466F] dark:bg-[#172D50] text-white dark:text-white shadow-xs'
                        : 'text-[#DCE5F2] dark:text-[#475569] hover:text-white dark:hover:text-[#172D50]'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                  {bannerError && (
                    <div
                      role="alert"
                      className="p-3 rounded-xl bg-[#5C1F26]/90 border border-[#FCA5A5]/45 text-[#FFDADA] dark:bg-[#FEE2E2] dark:border-[#FCA5A5] dark:text-[#991B1B] flex items-start gap-2.5"
                    >
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                      <p className="font-body text-body-sm">{bannerError}</p>
                    </div>
                  )}

                  {resetSuccessMsg && (
                    <div
                      role="status"
                      className="p-3 rounded-xl bg-[#172D50]/85 border border-[#7CA9DB]/45 text-[#DCE5F2] dark:bg-[#EEF4FB] dark:border-[#7CA9DB]/50 dark:text-[#172D50] flex items-start gap-2.5"
                    >
                      <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#A9C6E5]" aria-hidden="true" />
                      <p className="font-body text-body-sm">{resetSuccessMsg}</p>
                    </div>
                  )}

                  {mode === 'register' && (
                    <>
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="mentor-full-name"
                          className="font-label text-label-lg font-medium text-white dark:text-[#F2F5FA]"
                        >
                          Full Name
                        </label>
                        <div className="relative flex items-center">
                          <User
                            className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0] absolute left-3.5 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="mentor-full-name"
                            type="text"
                            autoComplete="name"
                            value={fullName}
                            disabled={isSubmitting}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Enter your full name"
                            required
                            className="w-full rounded-xl glademic-card-input pl-10 pr-4 py-2.5 font-body text-body-md"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="mentor-faculty-id"
                            className="font-label text-label-lg font-medium text-white dark:text-[#F2F5FA]"
                          >
                            Faculty ID
                          </label>
                          <div className="relative flex items-center">
                            <Hash
                              className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0] absolute left-3.5 pointer-events-none"
                              aria-hidden="true"
                            />
                            <input
                              id="mentor-faculty-id"
                              type="text"
                              value={facultyId}
                              disabled={isSubmitting}
                              onChange={(e) => setFacultyId(e.target.value)}
                              placeholder="e.g. FAC-GLA-108"
                              required
                              className="w-full rounded-xl glademic-card-input pl-10 pr-3 py-2.5 font-body text-body-md"
                            />
                          </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="mentor-department"
                            className="font-label text-label-lg font-medium text-white dark:text-[#F2F5FA]"
                          >
                            Department
                          </label>
                          <input
                            id="mentor-department"
                            type="text"
                            value={department}
                            disabled={isSubmitting}
                            onChange={(e) => setDepartment(e.target.value)}
                            placeholder="e.g. Computer Engineering"
                            className="w-full rounded-xl glademic-card-input px-3.5 py-2.5 font-body text-body-md"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {/* Mentor Email / Registered ID */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="faculty-identifier"
                      className="font-label text-label-lg font-medium text-white dark:text-[#F2F5FA]"
                    >
                      {mode === 'login' ? 'Registered Official Email' : 'Official Email Address'}
                    </label>
                    <div className="relative flex items-center">
                      <Mail
                        className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0] absolute left-3.5 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="faculty-identifier"
                        name="identifier"
                        type="email"
                        autoComplete="email"
                        value={identifier}
                        disabled={isSubmitting || isGoogleSubmitting}
                        onChange={(e) => {
                          setIdentifier(e.target.value);
                          if (identifierError) setIdentifierError('');
                          if (bannerError) setBannerError('');
                        }}
                        placeholder="faculty.name@gla.ac.in"
                        required
                        aria-invalid={Boolean(identifierError)}
                        className={`w-full rounded-xl glademic-card-input pl-10 pr-4 py-2.5 font-body text-body-md transition-colors duration-150 disabled:opacity-60 ${
                          identifierError
                            ? '!border-[#FCA5A5] focus:!ring-[#FCA5A5]/30'
                            : ''
                        }`}
                      />
                    </div>
                    {identifierError && (
                      <p className="font-body text-xs text-[#FFB4B4]">
                        {identifierError}
                      </p>
                    )}
                    {mode === 'login' && !identifierError && (
                      <p className="font-body text-xs text-[#DCE5F2]/85 dark:text-[#94A3B8]">
                        Sign in with your registered Mentor email (Student Portal emails cannot log in here; use Create Account with a separate email if you have not registered as a Mentor yet).
                      </p>
                    )}
                  </div>

                  {/* Password */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="mentor-password"
                      className="font-label text-label-lg font-medium text-white dark:text-[#F2F5FA]"
                    >
                      Password
                    </label>
                    <div className="relative flex items-center">
                      <Lock
                        className="w-4 h-4 text-[#A9C6E5] dark:text-[#76A9E0] absolute left-3.5 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="mentor-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                        value={password}
                        disabled={isSubmitting}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (passwordError) setPasswordError('');
                          if (bannerError) setBannerError('');
                        }}
                        placeholder={
                          mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'
                        }
                        required
                        aria-invalid={Boolean(passwordError)}
                        className={`w-full rounded-xl glademic-card-input pl-10 pr-11 py-2.5 font-body text-body-md transition-colors duration-150 disabled:opacity-60 ${
                          passwordError
                            ? '!border-[#FCA5A5] focus:!ring-[#FCA5A5]/30'
                            : ''
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2 inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#A9C6E5] dark:text-[#475569] hover:text-white dark:hover:text-[#172D50] hover:bg-[#24466F]/60 dark:hover:bg-[#EEF4FB] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A9C6E5]"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {passwordError && (
                      <p className="font-body text-xs text-[#FFB4B4]">
                        {passwordError}
                      </p>
                    )}
                  </div>

                  {/* Remember Me & Forgot Password */}
                  <div className="flex items-center justify-between gap-3 pt-0.5">
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none group">
                      <span className="relative inline-flex items-center justify-center">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="peer sr-only"
                        />
                        <span className="w-4 h-4 rounded border border-[#A9C6E5]/55 dark:border-[#94A3B8] bg-[#172D50] dark:bg-[#E2EAF3] peer-checked:bg-[#A9C6E5] dark:peer-checked:bg-[#172D50] peer-checked:border-[#A9C6E5] dark:peer-checked:border-[#172D50] peer-focus-visible:ring-2 peer-focus-visible:ring-[#A9C6E5]/45 flex items-center justify-center transition-colors duration-150">
                          {rememberMe && (
                            <Check className="w-3 h-3 text-[#172D50] dark:text-white stroke-[3]" aria-hidden="true" />
                          )}
                        </span>
                      </span>
                      <span className="font-body text-body-sm text-[#DCE5F2] dark:text-[#475569] group-hover:text-white dark:group-hover:text-[#172D50] transition-colors">
                        Remember Me
                      </span>
                    </label>

                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowForgotBox((prev) => !prev);
                          if (!resetEmail && identifier.includes('@')) {
                            setResetEmail(identifier);
                          }
                        }}
                        className="font-label text-label-md font-medium text-[#A9C6E5] dark:text-[#24466F] hover:text-white dark:hover:text-[#172D50] transition-colors duration-150 focus-visible:outline-none focus-visible:underline"
                      >
                        Forgot Password?
                      </button>
                    )}
                  </div>

                  {/* Inline Firebase Password Recovery */}
                  {mode === 'login' && showForgotBox && (
                    <div className="p-3 rounded-xl glademic-card-nested flex flex-col gap-2">
                      <p className="font-body text-xs text-[#DCE5F2] dark:text-[#BAC8D9]">
                        Enter your registered official email to receive a Firebase password reset link:
                      </p>
                      <div className="flex items-center gap-2">
                        <input
                          type="email"
                          value={resetEmail}
                          onChange={(e) => setResetEmail(e.target.value)}
                          placeholder="faculty.name@gla.ac.in"
                          className="flex-1 rounded-lg glademic-card-input px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={handlePasswordReset}
                          disabled={isSendingReset}
                          className="px-3 py-1.5 rounded-lg bg-[#A9C6E5] hover:bg-white dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white text-xs font-semibold disabled:opacity-60 whitespace-nowrap"
                        >
                          {isSendingReset ? 'Sending...' : 'Send Reset Link'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Authoritative Primary Submit Button */}
                  <button
                    type="submit"
                    disabled={isSubmitting || isGoogleSubmitting}
                    className="mt-1 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#A9C6E5] hover:bg-white dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-lg font-semibold shadow-sm hover:shadow transition-all duration-200 disabled:opacity-75 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A9C6E5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#365F8B] dark:focus-visible:ring-offset-white whitespace-nowrap"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>{mode === 'login' ? 'Signing in...' : 'Creating account...'}</span>
                      </>
                    ) : (
                      <>
                        <span>
                          {mode === 'login' ? 'Login as Mentor' : 'Create Mentor Account'}
                        </span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </form>

                {/* Google Sign-In Alternative */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-[#A9C6E5]/25 dark:bg-[#CBD5E1]" />
                  <span className="font-label text-[11px] uppercase tracking-wider text-[#DCE5F2]/80 dark:text-[#64748B]">
                    or
                  </span>
                  <div className="flex-1 h-px bg-[#A9C6E5]/25 dark:bg-[#CBD5E1]" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSubmitting || isGoogleSubmitting}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/95 hover:bg-white dark:bg-[#E2EAF3] dark:hover:bg-[#DCE5F0] text-[#172D50] border border-[#A3B8D0] font-label text-sm font-semibold shadow-xs transition-colors duration-150 disabled:opacity-70 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {isGoogleSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Connecting Google...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        />
                      </svg>
                      <span>Continue with Google</span>
                    </>
                  )}
                </button>
                </>
                )}

                {/* Quiet Governance Note */}
                <div className="pt-4 border-t border-[#A9C6E5]/25 dark:border-[#304563] flex items-center gap-2 text-xs text-[#DCE5F2] dark:text-[#BAC8D9]">
                  <BadgeCheck className="w-3.5 h-3.5 text-[#A9C6E5] dark:text-[#A6C8EF] shrink-0" aria-hidden="true" />
                  <span>Role-scoped access for B.Tech cohort oversight</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Quiet Minimal Footer */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#667386] dark:text-[#BAC8D9]">
        <p>© 2026 GLADEMIC · GLA University</p>
        <button
          type="button"
          onClick={() => setRoute('landing')}
          className="hover:text-[#172D50] dark:hover:text-[#F2F5FA] transition-colors duration-150"
        >
          Return to Homepage
        </button>
      </footer>
    </div>
  );
}
