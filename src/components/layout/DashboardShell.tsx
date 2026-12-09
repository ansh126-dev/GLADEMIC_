import React, { useMemo, useState } from 'react';
import { useGlademic } from '../../context/GlademicContext';
import { FIREBASE_PROJECT_INFO } from '../../lib/firebase';
import type { ScreenRoute } from '../../types/academic';
import { MaterialIcon } from '../common/MaterialIcon';
import { ThemeToggle } from '../common/ThemeToggle';
import { UserAvatar } from '../common/UserAvatar';
import { AmbientSceneBackground } from '../common/AmbientSceneBackground';

interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const {
    role,
    rulesUpdateRequired,
    retryMentorSync,
    profileLoading,
    route,
    setRoute,
    logout,
    students,
    activeStudent,
    mentorProfile,
    setActiveStudentId,
    globalSearch,
    setGlobalSearch,
    notifications,
    markAllNotificationsRead,
  } = useGlademic();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [dismissedRulesNotice, setDismissedRulesNotice] = useState(false);

  const pendingOrOverdueCount = useMemo(
    () => (activeStudent?.assignments ?? []).filter((a) => a.status !== 'Completed').length,
    [activeStudent?.assignments]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const profileRoute: ScreenRoute =
    role === 'mentor' ? 'mentor-profile' : 'student-profile';

  const navItems: Array<{
    key: ScreenRoute;
    label: string;
    icon: string;
    badge?: number;
  }> = [
    { key: 'overview', label: 'Dashboard', icon: 'dashboard' },
    { key: 'subjects', label: 'Academic Details', icon: 'menu_book' },
    {
      key: 'attendance',
      label: role === 'mentor' ? 'Attendance Management' : 'My Attendance',
      icon: role === 'mentor' ? 'fact_check' : 'event_available',
    },
    {
      key: 'assignments',
      label: role === 'mentor' ? 'Assignments Management' : 'My Assignments',
      icon: 'assignment',
      badge: pendingOrOverdueCount,
    },
    { key: 'progress', label: 'Academic Progress', icon: 'insights' },
    { key: 'assistant', label: 'AI Study Assistant', icon: 'auto_awesome' },
    ...(role === 'mentor'
      ? [{ key: 'student-profile' as ScreenRoute, label: 'Student Profile', icon: 'badge' }]
      : []),
    { key: profileRoute, label: role === 'mentor' ? 'Mentor Profile' : 'My Profile', icon: 'person' },
    { key: 'settings', label: 'Settings', icon: 'settings' },
  ];

  const handleNavClick = (key: ScreenRoute) => {
    setRoute(key);
    setMobileOpen(false);
  };

  const searchPlaceholder =
    route === 'subjects' || route === 'subject-detail'
      ? 'Filter by course code, subject, or faculty...'
      : route === 'attendance'
      ? role === 'mentor'
        ? 'Search students, subjects, or attendance logs...'
        : 'Search subjects or attendance dates...'
      : route === 'assignments'
      ? 'Search assignments or subjects...'
      : route === 'assistant'
      ? 'Search study recommendations...'
      : 'Search GLA subjects, assignments...';

  const displayName =
    role === 'mentor'
      ? mentorProfile?.name || 'Class Mentor'
      : activeStudent?.name || 'Student';
  const displaySubtitle =
    role === 'mentor'
      ? `${mentorProfile?.designation || 'Faculty Mentor'} · GLA`
      : activeStudent?.program || 'GLA University';
  const avatarSrc =
    role === 'mentor' ? mentorProfile?.avatarUrl : activeStudent?.avatarUrl;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F1EBDD] text-[#29364A] dark:bg-[#0B1426] dark:text-[#F2F5FA]">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-[#0B1426]/55 z-30 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-40 min-h-screen bg-[#172D50] dark:bg-[#0F2442] border-r border-[#274470] dark:border-[#24466F] text-white dark:text-[#F2F5FA] flex flex-col justify-between transform transition-transform duration-200 lg:static shrink-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${isCollapsed ? 'w-64 lg:w-16' : 'w-64'}`}
      >
        <div className="flex flex-col gap-gutter-lg p-gutter-md">
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-gutter-sm px-gutter-sm py-gutter-xs">
            <button
              type="button"
              onClick={() => handleNavClick('overview')}
              className="flex items-center gap-gutter-sm min-w-0 text-left"
            >
              <div className="w-9 h-9 rounded bg-[#365F8B] dark:bg-[#1E3F6B] text-[#A9C6E5] dark:text-[#A6C8EF] border border-[#7CA9DB]/35 dark:border-[#4B6B94]/60 flex items-center justify-center shrink-0 shadow-xs">
                <MaterialIcon name="school" className="text-headline-sm" />
              </div>
              <div className={`min-w-0 ${isCollapsed ? 'lg:hidden' : ''}`}>
                <p className="font-headline text-title-lg text-white dark:text-[#F2F5FA] truncate">
                  GLADEMIC
                </p>
                <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#A6C8EF] truncate">
                  GLA University
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded text-[#DCE5F2] dark:text-[#DCE5F2] hover:bg-[#365F8B]/40 dark:hover:bg-[#1A3963]"
            >
              <MaterialIcon name="close" className="text-title-lg" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-gutter-xs" aria-label="Dashboard sections">
            {navItems.map((item) => {
              const active =
                route === item.key ||
                (item.key === 'subjects' && route === 'subject-detail');
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNavClick(item.key)}
                  aria-current={active ? 'page' : undefined}
                  title={isCollapsed ? item.label : undefined}
                  className={`w-full flex items-center justify-between gap-gutter-sm px-gutter-sm py-gutter-sm rounded font-label text-label-lg transition-colors duration-150 text-left ${
                    active
                      ? 'bg-[#365F8B] text-white dark:bg-[#244B7A] dark:text-white border border-[#7CA9DB]/45 dark:border-[#76A9E0]/55 shadow-xs'
                      : 'text-white/90 dark:text-[#DCE5F2] hover:bg-[#24466F]/75 dark:hover:bg-[#1A3963] hover:text-white dark:hover:text-white border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-gutter-sm min-w-0">
                    <MaterialIcon
                      name={item.icon}
                      filled={active}
                      className={`text-title-lg shrink-0 ${
                        active
                          ? 'text-[#A9C6E5] dark:text-[#A6C8EF]'
                          : 'text-[#7CA9DB] dark:text-[#76A9E0]'
                      }`}
                    />
                    <span
                      className={`truncate whitespace-nowrap ${
                        isCollapsed ? 'lg:hidden' : ''
                      }`}
                    >
                      {item.label}
                    </span>
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      role="status"
                      className={`inline-flex items-center justify-center min-w-6 h-6 px-gutter-xs rounded-full font-label text-label-sm tabular-nums shrink-0 ${
                        active
                          ? 'bg-[#7CA9DB] text-[#172D50] dark:bg-[#76A9E0] dark:text-[#0B1426] font-semibold'
                          : 'bg-[#24466F] text-[#DCE5F2] border border-[#7CA9DB]/30 dark:bg-[#1A3963] dark:text-[#DCE5F2] dark:border-[#4B6B94]/60'
                      } ${isCollapsed ? 'lg:hidden' : ''}`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-gutter-md border-t border-[#274470] dark:border-[#24466F] flex flex-col gap-gutter-sm">
          <div
            className={`bg-[#24466F]/90 dark:bg-[#16345C] border border-[#365F8B]/70 dark:border-[#2E5588] rounded-md p-gutter-sm ${
              isCollapsed ? 'lg:hidden' : ''
            }`}
          >
            <p className="font-label text-label-sm text-[#A9C6E5] dark:text-[#A6C8EF]">
              {role === 'mentor' ? 'Monitoring Student' : 'Class Mentor'}
            </p>
            <p className="font-title text-title-md text-white dark:text-[#F2F5FA] truncate">
              {role === 'mentor'
                ? activeStudent?.name || 'No Registered Students'
                : activeStudent?.mentorName || mentorProfile?.name || 'Class Mentor'}
            </p>
            <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#BAC8D9] truncate">
              {role === 'mentor'
                ? activeStudent?.rollNo || 'Awaiting student sign-up'
                : `Section · ${activeStudent?.section || 'B.Tech Sem I'}`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded text-[#DCE5F2] dark:text-[#DCE5F2] hover:bg-[#24466F]/70 dark:hover:bg-[#1A3963] hover:text-white dark:hover:text-white font-label text-label-md transition-colors duration-150"
          >
            <MaterialIcon
              name={isCollapsed ? 'left_panel_open' : 'left_panel_close'}
              className="text-title-lg shrink-0 text-[#7CA9DB] dark:text-[#76A9E0]"
            />
            <span className={`whitespace-nowrap ${isCollapsed ? 'lg:hidden' : ''}`}>
              Collapse sidebar
            </span>
          </button>
        </div>
      </aside>

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        <AmbientSceneBackground variant="dashboard" />
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-[#EBE3D2]/95 dark:bg-[#101F38]/95 backdrop-blur-sm border-b border-[#DCD5C8] dark:border-[#304563] px-gutter-md lg:px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded bg-[#24466F] text-white hover:bg-[#365F8B] dark:bg-[#1A3152] dark:text-[#F2F5FA] dark:hover:bg-[#25466D] shrink-0"
            >
              <MaterialIcon name="menu" className="text-title-lg" />
            </button>

            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                if (globalSearch.trim() && route !== 'subjects' && route !== 'assignments') {
                  setRoute('subjects');
                }
              }}
              className="relative flex items-center w-full max-w-sm"
            >
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                aria-label={searchPlaceholder}
                placeholder={searchPlaceholder}
                className="w-full pl-gutter-md pr-10 py-gutter-sm rounded bg-[#FAF6EC]/90 dark:bg-[#1A3152] border border-[#DCD5C8] dark:border-[#304563] text-[#29364A] dark:text-[#F2F5FA] placeholder:text-[#667386] dark:placeholder:text-[#BAC8D9] font-body text-body-md focus:bg-white dark:focus:bg-[#1A3152] focus:border-[#24466F] dark:focus:border-[#76A9E0] focus:ring-2 focus:ring-[#7CA9DB]/30 dark:focus:ring-[#76A9E0]/25 focus:outline-none transition-colors duration-150"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-2 inline-flex items-center justify-center w-7 h-7 rounded text-[#667386] dark:text-[#BAC8D9] hover:text-[#172D50] dark:hover:text-[#76A9E0]"
              >
                <MaterialIcon name="search" className="text-title-lg" />
              </button>
            </form>
          </div>

          <div className="flex items-center gap-gutter-sm shrink-0">
            <span className="hidden md:inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-[#24466F] text-white border border-[#365F8B] dark:bg-[#1A3152] dark:text-[#A6C8EF] dark:border-[#304563] font-label text-label-md whitespace-nowrap">
              <MaterialIcon name="calendar_today" className="text-title-md text-[#A9C6E5] dark:text-[#76A9E0]" />
              B.Tech · Sem I · 2026
            </span>

            {/* Light / Dark Mode Toggle */}
            <ThemeToggle size="sm" />

            {/* Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setProfileMenuOpen(false);
                }}
                aria-label="Notifications"
                aria-expanded={notifOpen}
                className="inline-flex items-center justify-center w-10 h-10 rounded bg-[#24466F] text-white border border-[#365F8B] hover:bg-[#365F8B] dark:bg-[#1A3152] dark:text-[#DCE5F2] dark:border-[#304563] dark:hover:bg-[#25466D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CA9DB] transition-colors duration-150"
              >
                <MaterialIcon name="notifications" className="text-title-lg" />
              </button>
              {unreadCount > 0 && (
                <span
                  role="status"
                  aria-label="Unread notifications"
                  className="absolute top-1.5 right-1.5 inline-block w-2.5 h-2.5 rounded-full bg-[#C65353] ring-2 ring-[#EBE3D2] dark:ring-[#101F38]"
                />
              )}

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 glademic-card glademic-card-primary rounded-md shadow-xl p-gutter-md z-30 flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between pb-gutter-xs border-b border-[#A9C6E5]/25 dark:border-[#304563]">
                    <span className="font-title text-title-md text-white dark:text-[#F2F5FA]">
                      Academic Alerts ({unreadCount})
                    </span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="font-label text-label-sm text-[#A9C6E5] dark:text-[#24466F] hover:text-white dark:hover:text-[#172D50]"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="flex flex-col gap-gutter-xs max-h-72 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          setRoute(n.type === 'error' ? 'attendance' : 'assignments');
                        }}
                        className={`text-left p-gutter-sm rounded glademic-card-nested border transition-colors duration-150 ${
                          n.read ? 'opacity-75' : ''
                        } hover:border-[#7CA9DB] dark:hover:border-[#24466F]`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-title text-label-lg text-white dark:text-[#172D50]">
                            {n.title}
                          </span>
                          <span className="font-label text-label-sm text-[#A9C6E5] dark:text-[#475569] shrink-0">
                            {n.time}
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#475569] mt-0.5">
                          {n.detail}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profile & Role Menu */}
            <div className="relative pl-gutter-sm border-l border-[#DCD5C8] dark:border-[#304563]">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((p) => !p);
                  setNotifOpen(false);
                }}
                aria-expanded={profileMenuOpen}
                className="flex items-center gap-gutter-sm rounded px-1.5 py-1 hover:bg-[#E2DAC7] dark:hover:bg-[#1A3152] transition-colors duration-150 text-left"
              >
                <UserAvatar src={avatarSrc} name={displayName} />
                <div className="hidden md:block">
                  <p className="font-title text-title-md text-[#29364A] dark:text-[#F2F5FA] whitespace-nowrap">
                    {displayName}
                  </p>
                  <p className="font-label text-label-sm text-[#667386] dark:text-[#BAC8D9] whitespace-nowrap">
                    {displaySubtitle}
                  </p>
                </div>
                <MaterialIcon name="expand_more" className="text-title-md text-[#667386] dark:text-[#BAC8D9] hidden md:inline-block" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 glademic-card glademic-card-primary border rounded-md shadow-xl p-gutter-sm z-30 flex flex-col gap-gutter-xs">
                  <div className="px-gutter-sm py-gutter-xs border-b border-[#A9C6E5]/25 dark:border-[#304563]">
                    <p className="font-title text-title-md text-white dark:text-[#172D50]">{displayName}</p>
                    <p className="font-body text-body-sm text-[#DCE5F2] dark:text-[#475569] truncate">
                      {role === 'mentor'
                        ? mentorProfile?.email || ''
                        : activeStudent?.email || ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setRoute(profileRoute);
                    }}
                    className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded text-white dark:text-[#172D50] hover:bg-[#365F8B] dark:hover:bg-[#EEF4FB] font-label text-label-md text-left transition-colors"
                  >
                    <MaterialIcon name="person" className="text-title-md text-[#A9C6E5] dark:text-[#24466F]" />
                    <span>My Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      logout();
                    }}
                    className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded text-[#FFB4B4] dark:text-[#B91C1C] hover:bg-[#C65353]/25 dark:hover:bg-[#FEE2E2] font-label text-label-md text-left transition-colors"
                  >
                    <MaterialIcon name="logout" className="text-title-md" />
                    <span>Switch Role / Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Mentor Cohort Switcher Bar (Only visible in Mentor Role) */}
        {role === 'mentor' && (
          <div className="bg-[#E5DEC9]/90 dark:bg-[#132440] border-b border-[#DCD5C8] dark:border-[#304563] px-gutter-md lg:px-gutter-lg py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <MaterialIcon name="how_to_reg" className="text-title-lg text-[#24466F] dark:text-[#76A9E0]" />
              <span className="font-label text-label-md text-[#172D50] dark:text-[#F2F5FA] font-semibold">
                All Student Portal Accounts · {students.length}{' '}
                {students.length === 1 ? 'Student' : 'Students'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-xs">
              {students.length === 0 ? (
                <span className="font-label text-label-sm text-[#667386] dark:text-[#BAC8D9]">
                  0 students registered via Student Portal yet
                </span>
              ) : students.length <= 5 ? (
                <>
                  <span className="font-label text-label-sm text-[#667386] dark:text-[#BAC8D9] mr-1">
                    Inspecting student:
                  </span>
                  {students.map((stu) => {
                    const isSelected = stu.id === activeStudent?.id;
                    return (
                      <button
                        key={stu.id}
                        type="button"
                        onClick={() => setActiveStudentId(stu.id)}
                        className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm transition-colors duration-150 whitespace-nowrap ${
                          isSelected
                            ? 'bg-[#172D50] text-white dark:bg-[#76A9E0] dark:text-[#0B1426] font-semibold'
                            : 'bg-[#24466F] text-[#DCE5F2] hover:bg-[#365F8B] dark:bg-[#1A3152] dark:text-[#BAC8D9] dark:border dark:border-[#304563] dark:hover:bg-[#25466D]'
                        }`}
                      >
                        {stu.name} ({stu.rollNo})
                      </button>
                    );
                  })}
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="mentor-student-switcher"
                    className="font-label text-label-sm text-[#667386] dark:text-[#BAC8D9] whitespace-nowrap"
                  >
                    Inspecting student:
                  </label>
                  <select
                    id="mentor-student-switcher"
                    value={activeStudent?.id || ''}
                    onChange={(e) => setActiveStudentId(e.target.value)}
                    className="rounded border border-[#24466F]/40 dark:border-[#304563] bg-white dark:bg-[#1A3152] text-[#172D50] dark:text-[#F2F5FA] px-2.5 py-1 font-label text-label-sm focus:outline-none focus:ring-2 focus:ring-[#7CA9DB]"
                  >
                    {students.map((stu) => (
                      <option key={stu.id} value={stu.id}>
                        {stu.name} ({stu.rollNo}) · {stu.section || stu.branch || stu.email}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {activeStudent && (
                <button
                  type="button"
                  onClick={() => setRoute('student-profile')}
                  className={`ml-1 inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded border font-label text-label-sm transition-colors duration-150 whitespace-nowrap ${
                    route === 'student-profile'
                      ? 'bg-[#172D50] text-white border-[#172D50] dark:bg-[#76A9E0] dark:text-[#0B1426] dark:border-[#76A9E0] font-semibold'
                      : 'border-[#24466F]/40 text-[#172D50] hover:bg-[#172D50]/10 dark:border-[#304563] dark:text-[#A6C8EF] dark:hover:bg-[#1A3152]'
                  }`}
                >
                  <MaterialIcon name="badge" className="text-body-md" />
                  <span>Student Profile</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Legacy Firestore Rules Notice (Only shown when live project rules restrict mentor all-student reads) */}
        {role === 'mentor' && rulesUpdateRequired && !dismissedRulesNotice && (
          <div
            role="status"
            className="bg-[#FEF3C7] dark:bg-[#2C2111] border-b border-[#F59E0B]/40 dark:border-[#92400E] px-gutter-md lg:px-gutter-lg py-gutter-xs flex items-center justify-between gap-gutter-sm text-[#78350F] dark:text-[#FDE68A]"
          >
            <div className="flex items-center gap-gutter-xs min-w-0">
              <MaterialIcon name="info" className="text-title-md shrink-0 text-[#B45309] dark:text-[#FBBF24]" />
              <p className="font-body text-body-sm">
                Showing only pre-assigned students because live Firestore rules on project{' '}
                <span className="font-mono text-xs">{FIREBASE_PROJECT_INFO.projectId}</span> (database{' '}
                <span className="font-mono text-xs">{FIREBASE_PROJECT_INFO.databaseId}</span>) have not been updated yet. Publish the latest{' '}
                <span className="font-mono text-xs">firestore.rules</span> in Firebase Console to view every Student Portal account and their progress.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={profileLoading}
                onClick={() => void retryMentorSync()}
                className="px-2.5 py-1 rounded bg-[#B45309] text-white hover:bg-[#92400E] dark:bg-[#F59E0B] dark:text-[#1F1608] font-label text-label-sm font-semibold transition-colors disabled:opacity-60"
              >
                {profileLoading ? 'Checking...' : 'Retry'}
              </button>
              <button
                type="button"
                onClick={() => setDismissedRulesNotice(true)}
                aria-label="Dismiss rules notice"
                className="inline-flex items-center justify-center w-7 h-7 rounded hover:bg-[#F59E0B]/20 shrink-0"
              >
                <MaterialIcon name="close" className="text-body-md" />
              </button>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="relative z-10 flex-1 p-gutter-md lg:p-gutter-lg w-full flex flex-col gap-gutter-lg">
          {children}
        </main>
      </div>
    </div>
  );
}
