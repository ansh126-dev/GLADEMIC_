import React from 'react';
import { useGlademic } from '../../context/GlademicContext';
import { MaterialIcon } from '../common/MaterialIcon';
import { ThemeToggle } from '../common/ThemeToggle';
import { CardAmbientBackdrop } from '../common/CardAmbientBackdrop';

export function WelcomeRoleSelection() {
  const { setRoute } = useGlademic();

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-12">
      {/* Left Section: GLADEMIC Brand & Academic Overview */}
      <section
        aria-label="GLADEMIC Welcome"
        className="lg:col-span-5 bg-[#172D50] dark:bg-[#101F38] border-r border-[#274470] dark:border-[#304563] text-white p-gutter-lg lg:p-gutter-xl flex flex-col justify-between gap-gutter-xl"
      >
        {/* Top Brand Bar */}
        <header className="flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-10 h-10 rounded bg-[#365F8B] dark:bg-[#25466D] text-[#A9C6E5] dark:text-[#A6C8EF] border border-[#7CA9DB]/35 flex items-center justify-center shrink-0">
              <MaterialIcon name="school" className="text-headline-md" />
            </div>
            <div>
              <p className="font-headline text-title-lg text-white">GLADEMIC</p>
              <p className="font-label text-label-sm text-[#A9C6E5]">GLA University</p>
            </div>
          </div>
          <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-[#365F8B]/60 text-[#DCE5F2] border border-[#7CA9DB]/35 font-label text-label-sm whitespace-nowrap shrink-0">
            Academic ERP
          </span>
        </header>

        {/* Middle Welcome Content + Abstract Academic Graphic */}
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-sm">
            <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-white text-balance">
              Welcome to GLADEMIC
            </h1>
            <p className="font-title text-title-lg text-[#DCE5F2] text-pretty">
              Your centralized academic management platform.
            </p>
            <p className="font-body text-body-md text-[#A9C6E5] max-w-prose text-pretty">
              GLADEMIC connects B.Tech students and class mentors through one unified academic system—bringing attendance tracking, marks, assignments, and study priorities together.
            </p>
          </div>

          {/* Clean Abstract Educational Vector Graphic */}
          <div
            className="rounded-md bg-[#24466F]/70 dark:bg-[#1A3152] border border-[#7CA9DB]/25 p-gutter-md"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 420 156"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-auto"
            >
              <line x1="16" y1="32" x2="404" y2="32" stroke="#DCE5F2" strokeOpacity="0.16" strokeDasharray="4 4" />
              <line x1="16" y1="78" x2="404" y2="78" stroke="#DCE5F2" strokeOpacity="0.16" strokeDasharray="4 4" />
              <line x1="16" y1="124" x2="404" y2="124" stroke="#DCE5F2" strokeOpacity="0.16" strokeDasharray="4 4" />

              {/* Left Card Node: Student Hub */}
              <rect x="16" y="20" width="128" height="116" rx="10" fill="#102442" fillOpacity="0.88" stroke="#7CA9DB" strokeOpacity="0.45" />
              <rect x="28" y="34" width="44" height="8" rx="4" fill="#7CA9DB" />
              <rect x="28" y="50" width="96" height="6" rx="3" fill="#DCE5F2" fillOpacity="0.6" />
              <rect x="28" y="64" width="76" height="6" rx="3" fill="#DCE5F2" fillOpacity="0.38" />
              <rect x="28" y="88" width="104" height="6" rx="3" fill="#0B1426" fillOpacity="0.6" />
              <rect x="28" y="88" width="84" height="6" rx="3" fill="#7CA9DB" />
              <rect x="28" y="104" width="104" height="6" rx="3" fill="#0B1426" fillOpacity="0.6" />
              <rect x="28" y="104" width="72" height="6" rx="3" fill="#A9C6E5" />

              {/* Connecting Bridge */}
              <path d="M144 78 H178" stroke="#7CA9DB" strokeWidth="2" strokeDasharray="4 3" />
              <circle cx="161" cy="78" r="5" fill="#7CA9DB" />
              <path d="M242 78 H276" stroke="#A9C6E5" strokeWidth="2" strokeDasharray="4 3" />
              <circle cx="259" cy="78" r="5" fill="#A9C6E5" />

              {/* Center Node: Unified GLA Academic Core */}
              <rect x="178" y="42" width="64" height="72" rx="12" fill="#365F8B" stroke="#DCE5F2" strokeOpacity="0.55" />
              <circle cx="210" cy="70" r="14" fill="#172D50" />
              <path d="M204 70 L209 75 L217 65" stroke="#A9C6E5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="192" y="94" width="36" height="6" rx="3" fill="#DCE5F2" fillOpacity="0.88" />

              {/* Right Card Node: Mentor Analytics */}
              <rect x="276" y="20" width="128" height="116" rx="10" fill="#102442" fillOpacity="0.88" stroke="#A9C6E5" strokeOpacity="0.45" />
              <rect x="288" y="34" width="52" height="8" rx="4" fill="#A9C6E5" />
              <rect x="292" y="92" width="14" height="28" rx="3" fill="#365F8B" />
              <rect x="314" y="76" width="14" height="44" rx="3" fill="#7CA9DB" />
              <rect x="336" y="84" width="14" height="36" rx="3" fill="#A9C6E5" />
              <rect x="358" y="64" width="14" height="56" rx="3" fill="#F2C97D" />
              <rect x="380" y="72" width="14" height="48" rx="3" fill="#7CA9DB" />
            </svg>
          </div>
        </div>

        {/* Bottom Tagline */}
        <footer className="pt-gutter-md border-t border-[#7CA9DB]/25 flex flex-col gap-gutter-xs">
          <p className="font-title text-title-md text-white text-pretty">
            Empowering Students. Connecting Mentors. Transforming Academics.
          </p>
          <p className="font-body text-body-sm text-[#A9C6E5]">
            Your Academics. Your Growth. Your GLA Journey.
          </p>
        </footer>
      </section>

      {/* Right Section: Role Selection */}
      <section
        aria-label="Role Selection"
        className="lg:col-span-7 bg-[#F1EBDD] dark:bg-[#0B1426] p-gutter-lg lg:p-gutter-xl flex flex-col justify-center items-center"
      >
        <div className="w-full max-w-xl flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setRoute('landing')}
              className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-[#667386] dark:text-[#BAC8D9] hover:text-[#172D50] dark:hover:text-[#76A9E0] transition-colors duration-150"
            >
              <MaterialIcon name="arrow_back" className="text-title-md" />
              <span>Back to Home</span>
            </button>
            <ThemeToggle size="sm" />
          </div>
          <header className="flex flex-col gap-gutter-xs">
            <span className="inline-flex items-center self-start px-gutter-sm py-gutter-xs rounded-full bg-[#24466F] text-white dark:bg-[#1A3152] dark:text-[#A6C8EF] border border-[#365F8B] dark:border-[#304563] font-label text-label-sm">
              GLA University Portal
            </span>
            <h2 className="font-headline text-headline-lg text-[#29364A] dark:text-[#F2F5FA] text-balance">
              How would you like to continue?
            </h2>
            <p className="font-body text-body-md text-[#667386] dark:text-[#BAC8D9] text-pretty">
              Choose your academic role to sign in with role-specific access.
            </p>
          </header>

          {/* Role Selection Cards */}
          <div className="grid grid-cols-1 gap-gutter-md">
            {/* Card 1: Student Portal */}
            <article
              onClick={() => setRoute('student-login')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setRoute('student-login');
                }
              }}
              tabIndex={0}
              role="button"
              aria-label="Continue as Student"
              className="glademic-card glademic-card-primary group rounded-lg p-gutter-lg flex flex-col gap-gutter-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CA9DB]"
            >
              <CardAmbientBackdrop variant={0} />
              <div className="flex items-start justify-between gap-gutter-md">
                <div className="flex items-start gap-gutter-md">
                  <div className="w-12 h-12 rounded-md bg-[#172D50]/75 dark:bg-[#EEF4FB] text-[#A9C6E5] dark:text-[#172D50] border border-[#7CA9DB]/35 dark:border-[#C5D8EE] flex items-center justify-center shrink-0 group-hover:bg-[#7CA9DB] group-hover:text-[#172D50] dark:group-hover:bg-[#172D50] dark:group-hover:text-white transition-colors duration-150">
                    <MaterialIcon name="school" className="text-headline-md" />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                      Student Portal
                    </h3>
                    <p className="font-body text-body-md text-[#DCE5F2] dark:text-[#BAC8D9] text-pretty">
                      Access your academic dashboard, attendance, marks, assignments and personalized AI study recommendations.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-[#A9C6E5]/25 dark:border-[#304563]">
                <span className="font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9]">
                  B.Tech Semester I · Student Access
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRoute('student-login');
                  }}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-[#7CA9DB] hover:bg-[#A9C6E5] dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-lg font-semibold transition-colors duration-150 shrink-0 whitespace-nowrap"
                >
                  <span>Continue as Student</span>
                  <MaterialIcon name="arrow_forward" className="text-title-md" />
                </button>
              </div>
            </article>

            {/* Card 2: Class Mentor Portal */}
            <article
              onClick={() => setRoute('mentor-login')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setRoute('mentor-login');
                }
              }}
              tabIndex={0}
              role="button"
              aria-label="Continue as Mentor"
              className="glademic-card glademic-card-secondary group rounded-lg p-gutter-lg flex flex-col gap-gutter-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A9C6E5]"
            >
              <CardAmbientBackdrop variant={2} />
              <div className="flex items-start justify-between gap-gutter-md">
                <div className="flex items-start gap-gutter-md">
                  <div className="w-12 h-12 rounded-md bg-[#172D50]/75 dark:bg-[#EEF4FB] text-[#A9C6E5] dark:text-[#172D50] border border-[#A9C6E5]/35 dark:border-[#C5D8EE] flex items-center justify-center shrink-0 group-hover:bg-[#A9C6E5] group-hover:text-[#172D50] dark:group-hover:bg-[#172D50] dark:group-hover:text-white transition-colors duration-150">
                    <MaterialIcon name="how_to_reg" className="text-headline-md" />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-headline text-headline-sm text-white dark:text-[#F2F5FA]">
                      Class Mentor Portal
                    </h3>
                    <p className="font-body text-body-md text-[#DCE5F2] dark:text-[#BAC8D9] text-pretty">
                      Monitor student attendance, academic performance, assignments and overall class progress.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-[#A9C6E5]/25 dark:border-[#304563]">
                <span className="font-label text-label-md text-[#DCE5F2] dark:text-[#BAC8D9]">
                  Faculty &amp; Mentor Access
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRoute('mentor-login');
                  }}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-[#A9C6E5] hover:bg-white dark:bg-[#172D50] dark:hover:bg-[#24466F] text-[#172D50] dark:text-white font-label text-label-lg font-semibold transition-colors duration-150 shrink-0 whitespace-nowrap"
                >
                  <span>Continue as Mentor</span>
                  <MaterialIcon name="arrow_forward" className="text-title-md" />
                </button>
              </div>
            </article>
          </div>

          {/* Security & Role-Based Auth Notice */}
          <div className="flex items-center gap-gutter-sm p-gutter-sm rounded border glademic-card glademic-card-midnight text-white">
            <MaterialIcon name="verified_user" className="text-title-lg text-[#7CA9DB] dark:text-[#24466F] shrink-0" />
            <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#475569] text-pretty">
              Role-based authentication powered by Firebase Authentication and Cloud Firestore.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
