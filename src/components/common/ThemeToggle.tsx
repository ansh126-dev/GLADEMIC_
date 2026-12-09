import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useGlademic } from '../../context/GlademicContext';

interface ThemeToggleProps {
  size?: 'sm' | 'md';
}

export function ThemeToggle({ size = 'md' }: ThemeToggleProps) {
  const { darkMode, setDarkMode } = useGlademic();

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    try {
      localStorage.setItem('glademic_theme', next ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  };

  const iconBoxSize = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const iconSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-pressed={darkMode}
      title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className="inline-flex items-center gap-1 p-1 rounded-full bg-[#E8E0CF] dark:bg-[#1A3152] border border-[#DCD5C8] dark:border-[#304563] shadow-xs hover:border-[#24466F]/45 dark:hover:border-[#76A9E0]/55 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24466F] dark:focus-visible:ring-[#76A9E0] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0B1426] shrink-0"
    >
      <span
        className={`inline-flex items-center justify-center ${iconBoxSize} rounded-full transition-colors duration-200 ${
          !darkMode
            ? 'bg-[#172D50] text-white shadow-xs'
            : 'text-[#BAC8D9] hover:text-[#F2F5FA]'
        }`}
      >
        <Sun className={iconSize} aria-hidden="true" />
      </span>
      <span
        className={`inline-flex items-center justify-center ${iconBoxSize} rounded-full transition-colors duration-200 ${
          darkMode
            ? 'bg-[#76A9E0] text-[#0B1426] shadow-xs'
            : 'text-[#667386] hover:text-[#172D50]'
        }`}
      >
        <Moon className={iconSize} aria-hidden="true" />
      </span>
    </button>
  );
}
