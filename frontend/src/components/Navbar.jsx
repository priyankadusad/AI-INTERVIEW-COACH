import React from 'react';
import { LogOut, Moon, Server, Sun } from 'lucide-react';
import { useInterview } from '../context/InterviewContext';

export default function Navbar() {
  const {
    theme,
    toggleTheme,
    authUser,
    sessionStatus,
    questionQueue,
    rubricScorecard,
    useMock,
    setIsApiModalOpen,
    signOut,
    navigateTo,
  } = useInterview();

  const navItems = [
    { id: 'idle', label: 'Setup', enabled: Boolean(authUser) },
    { id: 'active', label: 'Interview', enabled: Boolean(authUser && questionQueue.length > 0) },
    { id: 'completed', label: 'Scorecard', enabled: Boolean(authUser && rubricScorecard) },
    { id: 'dashboard', label: 'Dashboard', enabled: Boolean(authUser) },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-teal-200/80 bg-white/95 backdrop-blur dark:border-[#163b4d] dark:bg-[#04151f]/95">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single text element Brand wordmark */}
        <button
          type="button"
          onClick={() => navigateTo(authUser ? 'idle' : 'login')}
          className="font-display text-lg font-bold tracking-tight text-[#0f172a] dark:text-[#f0fdfa] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0d9488]"
        >
          AI Interview Coach
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {navItems.map((item) => {
            const isCurrent =
              sessionStatus === item.id ||
              (sessionStatus === 'evaluating' && item.id === 'active');
            return (
              <button
                key={item.id}
                type="button"
                disabled={!item.enabled}
                onClick={() => navigateTo(item.id)}
                className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
                  isCurrent
                    ? 'text-[#0d9488] dark:text-[#14b8a6] border-b-2 border-[#0d9488] dark:border-[#14b8a6]'
                    : 'text-slate-600 hover:text-[#0f172a] dark:text-slate-300 dark:hover:text-[#f0fdfa]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Compact action controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsApiModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#0d9488] hover:text-[#0d9488] dark:border-[#163b4d] dark:bg-[#0b2230] dark:text-slate-200 dark:hover:border-[#14b8a6] dark:hover:text-[#14b8a6] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            title="Configure API backend or Mock mode"
          >
            <Server className="h-3.5 w-3.5" />
            <span>{useMock ? 'Mock Engine' : 'FastAPI Live'}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-[#0d9488] hover:text-[#0d9488] dark:border-[#163b4d] dark:bg-[#0b2230] dark:text-slate-200 dark:hover:border-[#14b8a6] dark:hover:text-[#14b8a6] shrink-0 cursor-pointer transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {authUser ? (
            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline-block max-w-[150px] truncate rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-medium text-[#0d9488] dark:border-[#14b8a6]/30 dark:bg-[#0b2230] dark:text-[#14b8a6]">
                {authUser.candidateName}
              </span>
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d9488] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0f766e] dark:bg-[#14b8a6] dark:text-[#04151f] dark:hover:bg-[#2dd4bf] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigateTo('login')}
              className="rounded-lg bg-[#0d9488] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0f766e] dark:bg-[#14b8a6] dark:text-[#04151f] dark:hover:bg-[#2dd4bf] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              Student Portal
            </button>
          )}
        </div>
      </div>

      {/* Mobile secondary nav strip */}
      {authUser && (
        <div className="flex md:hidden items-center gap-4 overflow-x-auto border-t border-slate-200 px-4 py-2 text-xs font-medium dark:border-[#163b4d]">
          {navItems.map((item) => {
            const isCurrent =
              sessionStatus === item.id ||
              (sessionStatus === 'evaluating' && item.id === 'active');
            return (
              <button
                key={item.id}
                type="button"
                disabled={!item.enabled}
                onClick={() => navigateTo(item.id)}
                className={`whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                  isCurrent
                    ? 'text-[#0d9488] dark:text-[#14b8a6] font-semibold'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
}
