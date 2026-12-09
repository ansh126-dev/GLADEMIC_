import React from 'react';
import { ArrowRight, GraduationCap, Moon, Sun, UserCheck } from 'lucide-react';
import { useGlademic } from '../../context/GlademicContext';
import { AmbientSceneBackground } from '../common/AmbientSceneBackground';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

export function LandingPage() {
  const { setRoute, darkMode, setDarkMode } = useGlademic();

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    try {
      localStorage.setItem('glademic_theme', next ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F1EBDD] text-[#29364A] dark:bg-[#0B1426] dark:text-[#F2F5FA] transition-colors duration-200 relative overflow-hidden">
      <AmbientSceneBackground variant="landing" />

      {/* Minimal Top Navigation Bar */}
      <header className="relative z-10 w-full max-w-5xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <div className="w-9 h-9 rounded-lg bg-[#172D50] dark:bg-[#25466D] text-[#A9C6E5] dark:text-[#A6C8EF] border border-[#7CA9DB]/30 flex items-center justify-center shadow-xs shrink-0 transition-colors duration-200">
            <GraduationCap className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="font-headline text-title-lg font-bold tracking-tight text-[#172D50] dark:text-[#F2F5FA] transition-colors duration-200">
            GLADEMIC
          </span>
        </div>

        {/* Light / Dark Mode Toggle Button */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-pressed={darkMode}
          className="inline-flex items-center gap-1 p-1 rounded-full bg-[#E8E0CF] dark:bg-[#1A3152] border border-[#DCD5C8] dark:border-[#304563] shadow-xs hover:border-[#7CA9DB]/60 dark:hover:border-[#76A9E0]/50 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24466F] dark:focus-visible:ring-[#76A9E0] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0B1426] shrink-0"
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
      </header>

      {/* Centered Role Selection Core */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-10">
        <div className="w-full max-w-3xl flex flex-col items-center">
          <div className="text-center flex flex-col items-center gap-3 max-w-xl">
            <p className="font-label text-label-md font-medium text-[#24466F] dark:text-[#A6C8EF] tracking-wide">
              GLA University · Smart Student Academic Dashboard
            </p>
            <h1 className="font-display font-bold text-[clamp(2rem,4vw,2.85rem)] leading-[1.12] tracking-[-0.025em] text-[#172D50] dark:text-[#F2F5FA] text-balance transition-colors duration-200">
              Your Academic Journey, Simplified.
            </h1>
            <p className="font-body text-body-md sm:text-body-lg text-[#667386] dark:text-[#BAC8D9] text-pretty transition-colors duration-200">
              Select your portal to access attendance, marks, assignments, and academic progress.
            </p>
          </div>

          {/* Two Prominent Blue Role Cards */}
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-5 mt-10 items-stretch">
            {/* Option 1: Continue as Student */}
            <button
              type="button"
              onClick={() => setRoute('student-login')}
              className="glademic-card glademic-card-primary group text-left rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CA9DB] dark:focus-visible:ring-[#76A9E0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F1EBDD] dark:focus-visible:ring-offset-[#0B1426]"
            >
              <CardAmbientBackdrop variant={0} />
              <div className="flex flex-col gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#172D50]/75 dark:bg-[#EEF4FB] text-[#A9C6E5] dark:text-[#172D50] border border-[#7CA9DB]/35 dark:border-[#C5D8EE] flex items-center justify-center group-hover:bg-[#7CA9DB] group-hover:text-[#172D50] dark:group-hover:bg-[#172D50] dark:group-hover:text-white transition-colors duration-200 shrink-0">
                  <GraduationCap className="w-6 h-6" aria-hidden="true" />
                </div>

                <div className="flex flex-col gap-1.5">
                  <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA] transition-colors duration-200">
                    Student Portal
                  </h2>
                  <p className="font-body text-body-md text-[#DCE5F2] dark:text-[#BAC8D9] text-pretty transition-colors duration-200">
                    Access your subjects, attendance, marks, assignments, and AI study planner.
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#A9C6E5]/25 dark:border-[#304563] flex items-center justify-between gap-3">
                <span className="font-label text-label-lg font-semibold text-[#A9C6E5] dark:text-[#24466F] group-hover:text-white dark:group-hover:text-[#172D50] transition-colors duration-200">
                  Continue as Student
                </span>
                <span className="w-8 h-8 rounded-full bg-[#7CA9DB] dark:bg-[#172D50] text-[#172D50] dark:text-white group-hover:bg-white dark:group-hover:bg-[#24466F] flex items-center justify-center transition-all duration-200 shrink-0">
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </div>
            </button>

            {/* Option 2: Continue as Mentor */}
            <button
              type="button"
              onClick={() => setRoute('mentor-login')}
              className="glademic-card glademic-card-secondary group text-left rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A9C6E5] dark:focus-visible:ring-[#A6C8EF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F1EBDD] dark:focus-visible:ring-offset-[#0B1426]"
            >
              <CardAmbientBackdrop variant={2} />
              <div className="flex flex-col gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#172D50]/75 dark:bg-[#EEF4FB] text-[#A9C6E5] dark:text-[#172D50] border border-[#A9C6E5]/35 dark:border-[#C5D8EE] flex items-center justify-center group-hover:bg-[#A9C6E5] group-hover:text-[#172D50] dark:group-hover:bg-[#172D50] dark:group-hover:text-white transition-colors duration-200 shrink-0">
                  <UserCheck className="w-6 h-6" aria-hidden="true" />
                </div>

                <div className="flex flex-col gap-1.5">
                  <h2 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA] transition-colors duration-200">
                    Class Mentor Portal
                  </h2>
                  <p className="font-body text-body-md text-[#DCE5F2] dark:text-[#BAC8D9] text-pretty transition-colors duration-200">
                    Monitor student attendance, academic performance, and cohort progress.
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#A9C6E5]/25 dark:border-[#304563] flex items-center justify-between gap-3">
                <span className="font-label text-label-lg font-semibold text-[#A9C6E5] dark:text-[#24466F] group-hover:text-white dark:group-hover:text-[#172D50] transition-colors duration-200">
                  Continue as Mentor
                </span>
                <span className="w-8 h-8 rounded-full bg-[#A9C6E5] dark:bg-[#172D50] text-[#172D50] dark:text-white group-hover:bg-white dark:group-hover:bg-[#24466F] flex items-center justify-center transition-all duration-200 shrink-0">
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </div>
            </button>
          </div>
        </div>
      </main>

      {/* Quiet Minimal Footer */}
      <footer className="relative z-10 w-full max-w-5xl mx-auto px-6 py-5 text-center">
        <p className="font-body text-body-sm text-[#667386] dark:text-[#BAC8D9] transition-colors duration-200">
          © 2026 GLADEMIC · GLA University · Your Academics. Your Growth. Your GLA Journey.
        </p>
      </footer>
    </div>
  );
}
