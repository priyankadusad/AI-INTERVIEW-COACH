import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  LayoutDashboard,
  Printer,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useInterview } from '../context/InterviewContext';

export default function EvaluationScorecard() {
  const { rubricScorecard, navigateTo, retakeMockInterview } = useInterview();
  const [expandedIds, setExpandedIds] = useState({});

  if (!rubricScorecard) {
    return null;
  }

  const toggleItem = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const pct = rubricScorecard.overall_percentage || 0;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  const gaugeColor =
    pct >= 80
      ? 'stroke-emerald-500'
      : pct >= 55
      ? 'stroke-amber-500'
      : 'stroke-rose-500';

  const getBarColor = (score) => {
    if (score >= 4.0) return 'bg-emerald-500';
    if (score >= 3.0) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  const getStateBadge = (state, label) => {
    const map = {
      correct: {
        cls: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300',
        Icon: CheckCircle2,
      },
      partial: {
        cls: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300',
        Icon: AlertTriangle,
      },
      wrong: {
        cls: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300',
        Icon: XCircle,
      },
      uncertain: {
        cls: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300',
        Icon: HelpCircle,
      },
    };
    const cfg = map[state] || map.partial;
    const Icon = cfg.Icon;
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${cfg.cls}`}>
        <Icon className="h-3.5 w-3.5" />
        <span>{label}</span>
      </span>
    );
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      {/* Top Hero Score Gauge & Verdict */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-[#163b4d] dark:bg-[#0b2230]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
            {/* Circular SVG Gauge */}
            <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
              <svg className="h-36 w-36 -rotate-90" viewBox="0 0 128 128">
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  strokeWidth="10"
                  className="stroke-slate-200 dark:stroke-[#04151f]"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className={`${gaugeColor} transition-all duration-500`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-3xl font-bold tabular-nums text-[#0f172a] dark:text-[#f0fdfa]">
                  {pct}
                </span>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">/ 100</span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-[#0d9488] dark:text-[#14b8a6]">
                {rubricScorecard.candidate_name} · {rubricScorecard.target_role} · {rubricScorecard.preferred_language}
              </p>
              <div className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold text-[#0d9488] dark:border-[#14b8a6]/30 dark:bg-[#04151f] dark:text-[#14b8a6]">
                <Award className="h-3.5 w-3.5" />
                <span>{rubricScorecard.verdict}</span>
              </div>
              <h1 className="font-display text-2xl font-bold text-[#0f172a] dark:text-[#f0fdfa]">
                Post-Interview Evaluation Scorecard
              </h1>
              <p className="max-w-xl text-sm text-slate-600 dark:text-slate-300">
                {rubricScorecard.verdict_summary}
              </p>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0f172a] hover:border-[#0d9488] dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#f0fdfa] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Export Report as PDF / Print</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0f172a] hover:border-[#0d9488] dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#f0fdfa] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span>Back to Dashboard</span>
            </button>
            <button
              type="button"
              onClick={retakeMockInterview}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f766e] dark:bg-[#14b8a6] dark:text-[#04151f] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Retake Mock Interview</span>
            </button>
          </div>
        </div>

        {/* 4 Key Stat Badges */}
        <div className="mt-8 grid grid-cols-2 gap-4 border-t border-slate-200 pt-6 sm:grid-cols-4 dark:border-[#163b4d]">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Questions Answered</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0f172a] dark:text-[#f0fdfa]">
              {rubricScorecard.answered_count} / {rubricScorecard.total_questions}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Correct (8–10/10)</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {rubricScorecard.accuracy_counts.correct || 0}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Partial (4–7/10)</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {rubricScorecard.accuracy_counts.partial || 0}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Wrong (0/10) / Uncertain</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
              {rubricScorecard.accuracy_counts.wrong || 0} / {rubricScorecard.accuracy_counts.uncertain || 0}
            </p>
          </div>
        </div>
      </div>

      {/* 4-Pillar Predefined Rubric Breakdown */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#163b4d] dark:bg-[#0b2230]">
        <h2 className="font-display text-lg font-bold text-[#0f172a] dark:text-[#f0fdfa]">
          4-Pillar Placement Rubric Breakdown
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          {rubricScorecard.rubric_criteria.map((pillar) => {
            const widthPct = Math.round((pillar.score_out_of_5 / 5) * 100);
            return (
              <div
                key={pillar.name}
                className="rounded-xl border border-slate-200 p-4 dark:border-[#163b4d] dark:bg-[#04151f]"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[#0f172a] dark:text-[#f0fdfa]">
                    {pillar.name}
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {pillar.status_band}
                    </span>
                    <span className="font-mono text-sm font-bold tabular-nums text-[#0f172a] dark:text-[#f0fdfa]">
                      {pillar.score_out_of_5.toFixed(1)} / 5.0
                    </span>
                  </div>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full ${getBarColor(pillar.score_out_of_5)}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{pillar.rationale}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Question-by-Question Deep Dive Accordion */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#163b4d] dark:bg-[#0b2230]">
        <h2 className="font-display text-lg font-bold text-[#0f172a] dark:text-[#f0fdfa]">
          Question-by-Question Deep Dive
        </h2>
        <div className="mt-4 divide-y divide-slate-200 dark:divide-[#163b4d]">
          {rubricScorecard.question_breakdown.map((item, idx) => {
            const isOpen = Boolean(expandedIds[item.question_id]);
            return (
              <div key={item.question_id} className="py-4 first:pt-2 last:pb-2">
                <button
                  type="button"
                  onClick={() => toggleItem(item.question_id)}
                  className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold">Q{idx + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.topic}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#0f172a] dark:text-[#f0fdfa]">
                      {item.prompt}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {getStateBadge(item.state, item.state_label)}
                    <span className="font-mono text-sm font-bold tabular-nums text-[#0f172a] dark:text-[#f0fdfa]">
                      {item.score_out_of_10}/10
                    </span>
                    {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </div>
                </button>

                {isOpen && (
                  <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 text-xs leading-relaxed dark:bg-[#04151f] md:grid-cols-2">
                    <div className="space-y-3">
                      <div>
                        <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">Your Submitted Answer</p>
                        <p className="text-sm text-[#0f172a] dark:text-[#f0fdfa]">{item.candidate_answer}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">Verified Correct Answer</p>
                        <p className="font-medium text-emerald-700 dark:text-emerald-300">{item.correct_answer}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">AI Explanation</p>
                        <p className="text-slate-700 dark:text-slate-300">{item.ai_explanation}</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">Strengths &amp; Matched Concepts</p>
                        <p className="text-slate-700 dark:text-slate-300">
                          {item.strengths.length > 0 ? item.strengths.join(', ') : 'None detected'}
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">Mistakes &amp; Gaps</p>
                        <ul className="space-y-1 text-rose-700 dark:text-rose-300">
                          {(item.mistakes_identified.length > 0
                            ? item.mistakes_identified
                            : ['No critical factual errors detected.']
                          ).map((m, i) => (
                            <li key={i}>• {m}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">Ideal Model Answer</p>
                        <p className="text-slate-700 dark:text-slate-300">{item.suggested_answer}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Actionable Next Steps */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#163b4d] dark:bg-[#0b2230]">
        <h2 className="font-display text-lg font-bold text-[#0f172a] dark:text-[#f0fdfa]">
          Actionable Next Steps
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {rubricScorecard.actionable_next_steps.map((step, idx) => (
            <div
              key={idx}
              className="hover-lift rounded-xl border border-slate-200 p-4 dark:border-[#163b4d] dark:bg-[#04151f]"
            >
              <p className="font-mono text-xs font-bold text-[#0d9488] dark:text-[#14b8a6]">
                0{idx + 1}. Priority Action
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#0f172a] dark:text-[#f0fdfa]">{step}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
