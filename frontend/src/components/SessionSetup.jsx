import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Mic,
  Video,
} from 'lucide-react';
import { useInterview } from '../context/InterviewContext';
import {
  DIFFICULTY_OPTIONS,
  FOCUS_AREA_OPTIONS,
  LANGUAGE_OPTIONS,
  QUESTION_COUNT_OPTIONS,
  TARGET_ROLES,
} from '../data/questionBank';

export default function SessionSetup() {
  const { candidateInfo, setCandidateInfo, startInterview, apiError } = useInterview();
  const [errors, setErrors] = useState({});
  const [showResumeBox, setShowResumeBox] = useState(Boolean(candidateInfo.resumeSnippet));
  const [starting, setStarting] = useState(false);

  const updateField = (field, value) => {
    setCandidateInfo((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const toggleFocusArea = (area) => {
    setCandidateInfo((prev) => {
      const exists = prev.focusAreas.includes(area);
      const nextAreas = exists
        ? prev.focusAreas.filter((item) => item !== area)
        : [...prev.focusAreas, area];
      return { ...prev, focusAreas: nextAreas };
    });
    if (errors.focusAreas) {
      setErrors((prev) => ({ ...prev, focusAreas: undefined }));
    }
  };

  const handleStart = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!candidateInfo.candidateName.trim()) {
      nextErrors.candidateName = 'Candidate name is required.';
    }
    if (!candidateInfo.collegeBranch.trim()) {
      nextErrors.collegeBranch = 'College and branch are required.';
    }
    if (candidateInfo.focusAreas.length === 0) {
      nextErrors.focusAreas = 'Select at least one focus area.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setStarting(true);
    try {
      await startInterview(candidateInfo);
    } catch {
      // Error surfaced via apiError in context
    } finally {
      setStarting(false);
    }
  };

  const estimatedMinutes = Math.max(6, candidateInfo.totalQuestions * 3);

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <p className="text-xs font-medium text-[#0d9488] dark:text-[#14b8a6]">
          Session Configuration · Campus Placement Simulator
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0f172a] dark:text-[#f0fdfa] [text-wrap:balance]">
          Configure Your Mock Interview Round
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
          Tailor role difficulty, technical domains, programming language snippets, and live voice/camera rehearsal settings before entering the arena.
        </p>
      </div>

      {apiError && (
        <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      <form onSubmit={handleStart} className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left Main Setup Form */}
        <div className="space-y-8 lg:col-span-8">
          {/* Candidate Details */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#163b4d] dark:bg-[#0b2230]">
            <h2 className="font-display text-lg font-semibold text-[#0f172a] dark:text-[#f0fdfa]">
              01. Candidate Profile
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Candidate Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={candidateInfo.candidateName}
                  onChange={(e) => updateField('candidateName', e.target.value)}
                  placeholder="Enter full name"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#0d9488] focus:outline-none dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#f0fdfa]"
                />
                {errors.candidateName && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.candidateName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  College &amp; Branch <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={candidateInfo.collegeBranch}
                  onChange={(e) => updateField('collegeBranch', e.target.value)}
                  placeholder="e.g. GLA University · B.Tech CSE"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#0d9488] focus:outline-none dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#f0fdfa]"
                />
                {errors.collegeBranch && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.collegeBranch}</p>
                )}
              </div>
            </div>
          </div>

          {/* Target Role Cards */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#163b4d] dark:bg-[#0b2230]">
            <h2 className="font-display text-lg font-semibold text-[#0f172a] dark:text-[#f0fdfa]">
              02. Target Placement Role
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {TARGET_ROLES.map((role) => {
                const selected = candidateInfo.targetRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => updateField('targetRole', role.id)}
                    className={`hover-lift text-left rounded-xl border p-4 cursor-pointer transition-colors ${
                      selected
                        ? 'border-[#0d9488] bg-teal-50/70 dark:border-[#14b8a6] dark:bg-[#04151f]'
                        : 'border-slate-200 bg-white hover:border-teal-300 dark:border-[#163b4d] dark:bg-[#0b2230] dark:hover:border-[#14b8a6]/50'
                    }`}
                  >
                    <p className="font-display text-sm font-bold text-[#0f172a] dark:text-[#f0fdfa]">
                      {role.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{role.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Focus Areas & Language */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#163b4d] dark:bg-[#0b2230] space-y-6">
            <div>
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-semibold text-[#0f172a] dark:text-[#f0fdfa]">
                  03. Focus Areas
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Select at least 1 domain
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {FOCUS_AREA_OPTIONS.map((area) => {
                  const checked = candidateInfo.focusAreas.includes(area);
                  return (
                    <label
                      key={area}
                      className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-medium cursor-pointer transition-colors ${
                        checked
                          ? 'border-[#0d9488] bg-teal-50/60 text-[#0f172a] dark:border-[#14b8a6] dark:bg-[#04151f] dark:text-[#f0fdfa]'
                          : 'border-slate-200 text-slate-700 hover:border-teal-300 dark:border-[#163b4d] dark:text-slate-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFocusArea(area)}
                        className="h-4 w-4 accent-[#0d9488] dark:accent-[#14b8a6]"
                      />
                      <span>{area}</span>
                    </label>
                  );
                })}
              </div>
              {errors.focusAreas && (
                <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{errors.focusAreas}</p>
              )}
            </div>

            <div className="border-t border-slate-200 pt-5 dark:border-[#163b4d]">
              <h3 className="text-sm font-semibold text-[#0f172a] dark:text-[#f0fdfa] mb-3">
                Preferred Programming Language
              </h3>
              <div className="flex flex-wrap gap-2">
                {LANGUAGE_OPTIONS.map((lang) => {
                  const active = candidateInfo.preferredLanguage === lang;
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => updateField('preferredLanguage', lang)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? 'border-[#0d9488] bg-[#0d9488] text-white dark:border-[#14b8a6] dark:bg-[#14b8a6] dark:text-[#04151f]'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-[#0d9488] dark:border-[#163b4d] dark:bg-[#04151f] dark:text-slate-200'
                      }`}
                    >
                      <Code2 className="h-3.5 w-3.5" />
                      <span>{lang}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interview Mode, Difficulty, Count & Optional Resume */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#163b4d] dark:bg-[#0b2230] space-y-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0f172a] dark:text-[#f0fdfa]">
                04. Interview Mode &amp; Calibration
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  {
                    id: 'Standard Interactive Mode',
                    title: 'Standard Interactive Mode',
                    desc: 'Text & code snippet editor with instant concept match meter and smart assistant.',
                    icon: Code2,
                  },
                  {
                    id: 'Live Interview Mode (AI Voice + Mic/Cam)',
                    title: 'Live Interview Mode (AI Voice + Mic/Cam)',
                    desc: 'Enables Text-to-Speech question audio, microphone dictation, and webcam self-view.',
                    icon: Video,
                  },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = candidateInfo.interviewMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => updateField('interviewMode', m.id)}
                      className={`hover-lift text-left rounded-xl border p-4 cursor-pointer transition-colors ${
                        active
                          ? 'border-[#0d9488] bg-teal-50/70 dark:border-[#14b8a6] dark:bg-[#04151f]'
                          : 'border-slate-200 bg-white dark:border-[#163b4d] dark:bg-[#0b2230]'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-sm font-bold text-[#0f172a] dark:text-[#f0fdfa]">
                        <Icon className="h-4 w-4 text-[#0d9488] dark:text-[#14b8a6]" />
                        <span>{m.title}</span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{m.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 border-t border-slate-200 pt-5 dark:border-[#163b4d]">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Difficulty Tier
                </label>
                <div className="space-y-2">
                  {DIFFICULTY_OPTIONS.map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => updateField('difficulty', tier)}
                      className={`w-full rounded-lg border px-3 py-2 text-left text-xs font-semibold cursor-pointer transition-colors ${
                        candidateInfo.difficulty === tier
                          ? 'border-[#0d9488] bg-teal-50 text-[#0d9488] dark:border-[#14b8a6] dark:bg-[#04151f] dark:text-[#14b8a6]'
                          : 'border-slate-200 text-slate-700 dark:border-[#163b4d] dark:text-slate-300'
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Question Count
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {QUESTION_COUNT_OPTIONS.map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => updateField('totalQuestions', cnt)}
                      className={`rounded-lg border px-3 py-2.5 font-mono text-sm font-semibold tabular-nums cursor-pointer transition-colors ${
                        candidateInfo.totalQuestions === cnt
                          ? 'border-[#0d9488] bg-[#0d9488] text-white dark:border-[#14b8a6] dark:bg-[#14b8a6] dark:text-[#04151f]'
                          : 'border-slate-200 text-slate-700 dark:border-[#163b4d] dark:text-slate-300'
                      }`}
                    >
                      {cnt} Questions
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Collapsible Resume / Tech Stack Snippet */}
            <div className="border-t border-slate-200 pt-4 dark:border-[#163b4d]">
              <button
                type="button"
                onClick={() => setShowResumeBox((prev) => !prev)}
                className="flex w-full items-center justify-between text-left text-xs font-semibold text-[#0d9488] dark:text-[#14b8a6] cursor-pointer"
              >
                <span>Optional: Add Resume / Tech Stack Context</span>
                {showResumeBox ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {showResumeBox && (
                <textarea
                  rows={3}
                  value={candidateInfo.resumeSnippet}
                  onChange={(e) => updateField('resumeSnippet', e.target.value)}
                  placeholder="Paste key projects, internships, or stack highlights (e.g., Spring Boot, PostgreSQL indexing, Docker)..."
                  className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#0d9488] focus:outline-none dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#f0fdfa]"
                />
              )}
            </div>
          </div>
        </div>

        {/* Sticky Right Session Summary Card */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20">
          <div className="rounded-2xl border border-teal-200 bg-white p-6 shadow-xs dark:border-[#163b4d] dark:bg-[#0b2230]">
            <p className="text-xs font-medium text-[#0d9488] dark:text-[#14b8a6]">
              Session Summary
            </p>
            <h3 className="mt-1 font-display text-xl font-bold text-[#0f172a] dark:text-[#f0fdfa]">
              {candidateInfo.targetRole}
            </h3>

            <dl className="mt-5 space-y-3 border-t border-slate-200 pt-4 text-sm dark:border-[#163b4d]">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Candidate</dt>
                <dd className="font-semibold text-[#0f172a] dark:text-[#f0fdfa] truncate">
                  {candidateInfo.candidateName || '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Language</dt>
                <dd className="font-mono font-semibold text-[#0d9488] dark:text-[#14b8a6]">
                  {candidateInfo.preferredLanguage}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Difficulty</dt>
                <dd className="font-medium text-[#0f172a] dark:text-[#f0fdfa]">{candidateInfo.difficulty}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Question Count</dt>
                <dd className="font-mono font-semibold tabular-nums text-[#0f172a] dark:text-[#f0fdfa]">
                  {candidateInfo.totalQuestions}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Estimated Duration</dt>
                <dd className="inline-flex items-center gap-1.5 font-mono font-semibold tabular-nums text-[#0f172a] dark:text-[#f0fdfa]">
                  <Clock className="h-3.5 w-3.5 text-[#0d9488] dark:text-[#14b8a6]" />
                  <span>~{estimatedMinutes} mins</span>
                </dd>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-[#163b4d]">
                <dt className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Focus Domains</dt>
                <dd className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  {candidateInfo.focusAreas.length > 0
                    ? candidateInfo.focusAreas.join(' · ')
                    : 'None selected'}
                </dd>
              </div>
            </dl>

            <div className="mt-5 rounded-xl bg-teal-50/70 p-3.5 text-xs leading-relaxed text-slate-700 dark:bg-[#04151f] dark:text-slate-300">
              <div className="flex items-center gap-2 font-semibold text-[#0d9488] dark:text-[#14b8a6] mb-1">
                <Mic className="h-3.5 w-3.5" />
                <span>{candidateInfo.interviewMode.includes('Live') ? 'Live Studio Enabled' : 'Honest Grading Policy'}</span>
              </div>
              <p>
                Revealing answers before attempting strictly awards <span className="font-mono font-semibold">0/10</span> to keep placement readiness metrics accurate.
              </p>
            </div>

            <button
              type="submit"
              disabled={starting}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0d9488] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0f766e] dark:bg-[#14b8a6] dark:text-[#04151f] dark:hover:bg-[#2dd4bf] cursor-pointer disabled:opacity-60 transition-colors"
            >
              <span>{starting ? 'Preparing Question Queue...' : 'Start Mock Interview'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </aside>
      </form>
    </section>
  );
}
