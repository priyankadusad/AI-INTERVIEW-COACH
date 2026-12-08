import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, GraduationCap, ShieldCheck, Zap } from 'lucide-react';
import { useInterview } from '../context/InterviewContext';
import { PROFILE_PRESETS } from '../data/questionBank';

export default function LoginPortal() {
  const { signIn, registerStudent, loginWithPreset, quickDemoLogin, continueAsGuest } = useInterview();

  const [mode, setMode] = useState('signin'); // 'signin' | 'register'
  const [fullName, setFullName] = useState('');
  const [collegeBranch, setCollegeBranch] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [imgFailed, setImgFailed] = useState(false);

  const validate = () => {
    const next = {};
    if (mode === 'register') {
      if (!fullName.trim()) next.fullName = 'Please enter your full name.';
      if (!collegeBranch.trim()) next.collegeBranch = 'Please enter your degree & branch.';
    }
    if (!identifier.trim()) {
      next.identifier = 'University email or roll number is required.';
    } else if (identifier.trim().length < 4) {
      next.identifier = 'Enter a valid university email or roll number.';
    }
    if (!password) {
      next.password = 'Password is required.';
    } else if (password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    if (mode === 'signin') {
      signIn({ identifier: identifier.trim() });
    } else {
      registerStudent({
        fullName: fullName.trim(),
        identifier: identifier.trim(),
        collegeBranch: collegeBranch.trim(),
      });
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="grid grid-cols-1 items-stretch overflow-hidden rounded-2xl border border-teal-200/80 bg-white shadow-sm dark:border-[#163b4d] dark:bg-[#0b2230] lg:grid-cols-12">
        {/* Left Hero Branding Pane */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-[#04151f] p-8 text-[#f0fdfa] lg:col-span-6 lg:p-10">
          {!imgFailed && (
            <img
              src="/src/assets/images/hero_interview_studio_1796755052850.jpg"
              alt="Engineering student placement preparation studio desk"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover opacity-45"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#04151f] via-[#04151f]/80 to-[#04151f]/55" />

          <div className="relative z-10 space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[#2dd4bf]">
              <GraduationCap className="h-4 w-4" />
              <span>Campus Placement Readiness</span>
              <span aria-hidden="true">·</span>
              <span>Final-Year Engineering</span>
            </div>

            <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl [text-wrap:balance]">
              Honest technical mock interviews built for campus placements.
            </h1>

            <p className="max-w-lg text-sm leading-relaxed text-slate-200">
              Practice DSA, DBMS/SQL, OOP, Core CS, and STAR behavioral rounds with an anti-inflation 4-State Evaluation Engine that never awards unearned marks.
            </p>
          </div>

          <div className="relative z-10 mt-10 grid grid-cols-1 gap-4 border-t border-white/15 pt-6 sm:grid-cols-3">
            <div>
              <p className="font-mono text-lg font-bold tabular-nums text-[#2dd4bf]">4-State</p>
              <p className="text-xs text-slate-300">Correct · Partial · Wrong · Uncertain</p>
            </div>
            <div>
              <p className="font-mono text-lg font-bold tabular-nums text-[#2dd4bf]">5 Languages</p>
              <p className="text-xs text-slate-300">Java · C++ · Python · JS · SQL</p>
            </div>
            <div>
              <p className="font-mono text-lg font-bold tabular-nums text-[#2dd4bf]">Live Studio</p>
              <p className="text-xs text-slate-300">Voice Dictation · TTS · Self-View</p>
            </div>
          </div>
        </div>

        {/* Right Auth Form Pane */}
        <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-6">
          <div>
            {/* Segmented Auth Mode Switch */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-[#163b4d] dark:bg-[#04151f]">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrors({});
                }}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-white text-[#0f172a] shadow-xs dark:bg-[#0b2230] dark:text-[#f0fdfa]'
                    : 'text-slate-600 hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-[#f0fdfa]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrors({});
                }}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-[#0f172a] shadow-xs dark:bg-[#0b2230] dark:text-[#f0fdfa]'
                    : 'text-slate-600 hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-[#f0fdfa]'
                }`}
              >
                New Student Registration
              </button>
            </div>

            <div className="mt-6">
              <h2 className="font-display text-2xl font-bold text-[#0f172a] dark:text-[#f0fdfa]">
                {mode === 'signin' ? 'Student Sign In' : 'Create Student Placement Profile'}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {mode === 'signin'
                  ? 'Access your placement diagnostics and tailored mock interview sessions.'
                  : 'Register with your university roll number or academic email to track progress.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              {mode === 'register' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Priyanka Dusad"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#0d9488] focus:outline-none dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#f0fdfa]"
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.fullName}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Degree &amp; Branch
                    </label>
                    <input
                      type="text"
                      value={collegeBranch}
                      onChange={(e) => setCollegeBranch(e.target.value)}
                      placeholder="B.Tech CSE · Final Year"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#0d9488] focus:outline-none dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#f0fdfa]"
                    />
                    {errors.collegeBranch && (
                      <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.collegeBranch}</p>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  University Email or Roll Number
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="student_cs26@university.edu or 2215000412"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0f172a] focus:border-[#0d9488] focus:outline-none dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#f0fdfa]"
                />
                {errors.identifier && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.identifier}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter at least 6 characters"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 pr-16 text-sm text-[#0f172a] focus:border-[#0d9488] focus:outline-none dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#f0fdfa]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-2 flex items-center gap-1 px-2 text-xs font-medium text-slate-500 hover:text-[#0d9488] dark:text-slate-400 dark:hover:text-[#14b8a6] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    <span>{showPassword ? 'Hide' : 'Show'}</span>
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.password}</p>
                )}
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0d9488] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0f766e] dark:bg-[#14b8a6] dark:text-[#04151f] dark:hover:bg-[#2dd4bf] cursor-pointer transition-colors"
              >
                <span>{mode === 'signin' ? 'Sign In to Interview Coach' : 'Register & Continue'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* 1-Click Presets & Quick Demo */}
          <div className="mt-8 border-t border-slate-200 pt-6 dark:border-[#163b4d]">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-3">
              Interactive Profile Presets (1-Click Pre-fill)
            </p>
            <div className="flex flex-wrap gap-2">
              {PROFILE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => loginWithPreset(preset.id)}
                  className="hover-lift rounded-lg border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-xs font-semibold text-[#0d9488] hover:border-[#0d9488] hover:bg-teal-100/80 dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#14b8a6] dark:hover:border-[#14b8a6] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={quickDemoLogin}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0f172a] hover:border-[#0d9488] hover:text-[#0d9488] dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#f0fdfa] dark:hover:border-[#14b8a6] dark:hover:text-[#14b8a6] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Zap className="h-3.5 w-3.5 text-[#0d9488] dark:text-[#14b8a6]" />
                <span>⚡ Quick Demo Login</span>
              </button>

              <button
                type="button"
                onClick={continueAsGuest}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 hover:text-[#0d9488] dark:text-slate-300 dark:hover:text-[#14b8a6] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Continue as Guest</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
