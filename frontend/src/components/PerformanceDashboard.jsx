import React, { useMemo } from 'react';
import { ArrowRight, BookOpenCheck, PlusCircle } from 'lucide-react';
import { useInterview } from '../context/InterviewContext';

export default function PerformanceDashboard() {
  const { pastAttempts, openScorecardFromHistory, navigateTo } = useInterview();

  const stats = useMemo(() => {
    const totalSessions = pastAttempts.length;
    if (totalSessions === 0) {
      return {
        totalSessions: 0,
        avgPct: 0,
        counts: { correct: 0, partial: 0, wrong: 0, uncertain: 0 },
        primaryWeakArea: 'Complete a mock session to diagnose weak domains',
        weakQuestions: [],
      };
    }

    const avgPct = Math.round(
      pastAttempts.reduce((acc, a) => acc + (a.overall_percentage || 0), 0) / totalSessions
    );

    const counts = { correct: 0, partial: 0, wrong: 0, uncertain: 0 };
    const topicAvgs = {};
    const weakQuestions = [];

    for (const attempt of pastAttempts) {
      counts.correct += attempt.accuracy_counts?.correct || 0;
      counts.partial += attempt.accuracy_counts?.partial || 0;
      counts.wrong += attempt.accuracy_counts?.wrong || 0;
      counts.uncertain += attempt.accuracy_counts?.uncertain || 0;

      for (const q of attempt.question_breakdown || []) {
        if (!topicAvgs[q.topic]) topicAvgs[q.topic] = [];
        topicAvgs[q.topic].push(q.score_out_of_10);

        if (q.score_out_of_10 < 8) {
          weakQuestions.push({
            session_id: attempt.session_id,
            completed_at: attempt.completed_at,
            ...q,
          });
        }
      }
    }

    let primaryWeakArea = 'None — Strong Across Domains';
    const entries = Object.entries(topicAvgs);
    if (entries.length > 0) {
      const sorted = entries
        .map(([topic, scores]) => ({
          topic,
          avg: scores.reduce((a, b) => a + b, 0) / scores.length,
        }))
        .sort((a, b) => a.avg - b.avg);
      if (sorted[0].avg < 8.0) {
        primaryWeakArea = `${sorted[0].topic} (${sorted[0].avg.toFixed(1)}/10 avg)`;
      }
    }

    return { totalSessions, avgPct, counts, primaryWeakArea, weakQuestions };
  }, [pastAttempts]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0d9488] dark:text-[#14b8a6]">
            Placement Readiness Analytics
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0f172a] dark:text-[#f0fdfa]">
            Performance Dashboard &amp; Interview History
          </h1>
        </div>

        <button
          type="button"
          onClick={() => navigateTo('idle')}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0d9488] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0f766e] dark:bg-[#14b8a6] dark:text-[#04151f] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PlusCircle className="h-4 w-4" />
          <span>New Mock Interview</span>
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="hover-lift rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#163b4d] dark:bg-[#0b2230]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Completed Sessions</p>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#0f172a] dark:text-[#f0fdfa]">
            {stats.totalSessions}
          </p>
        </div>

        <div className="hover-lift rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#163b4d] dark:bg-[#0b2230]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Genuine Performance Average</p>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#0d9488] dark:text-[#14b8a6]">
            {stats.avgPct}%
          </p>
        </div>

        <div className="hover-lift rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#163b4d] dark:bg-[#0b2230]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Answer Accuracy Breakdown</p>
          <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-xs tabular-nums">
            <span className="text-emerald-600 dark:text-emerald-400">Correct: {stats.counts.correct}</span>
            <span className="text-amber-600 dark:text-amber-400">Partial: {stats.counts.partial}</span>
            <span className="text-rose-600 dark:text-rose-400">Wrong: {stats.counts.wrong}</span>
            <span className="text-sky-600 dark:text-sky-400">Uncertain: {stats.counts.uncertain}</span>
          </div>
        </div>

        <div className="hover-lift rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#163b4d] dark:bg-[#0b2230]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Primary Weak Area Identified</p>
          <p className="mt-2 text-sm font-bold text-[#0f172a] dark:text-[#f0fdfa]">
            {stats.primaryWeakArea}
          </p>
        </div>
      </div>

      {/* Chronological Interview History Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#163b4d] dark:bg-[#0b2230]">
        <h2 className="font-display text-lg font-bold text-[#0f172a] dark:text-[#f0fdfa]">
          Chronological Interview History
        </h2>

        {pastAttempts.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-8 text-center dark:border-[#163b4d]">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              No completed mock interview sessions recorded yet.
            </p>
            <button
              type="button"
              onClick={() => navigateTo('idle')}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0d9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f766e] dark:bg-[#14b8a6] dark:text-[#04151f] cursor-pointer"
            >
              <span>Start Your First Session</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-[#163b4d] dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">Date</th>
                  <th className="py-2.5 pr-4 font-semibold">Candidate &amp; Role</th>
                  <th className="py-2.5 pr-4 font-semibold">Language</th>
                  <th className="py-2.5 pr-4 font-semibold text-right">Answered</th>
                  <th className="py-2.5 pr-4 font-semibold text-right">Score</th>
                  <th className="py-2.5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#163b4d]">
                {pastAttempts.map((attempt) => (
                  <tr key={attempt.session_id} className="hover:bg-teal-50/40 dark:hover:bg-[#04151f]/60">
                    <td className="py-3 pr-4 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {attempt.completed_at
                        ? new Date(attempt.completed_at).toLocaleString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Recent'}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-[#0f172a] dark:text-[#f0fdfa]">
                        {attempt.candidate_name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {attempt.target_role} · {attempt.verdict}
                      </p>
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-[#0d9488] dark:text-[#14b8a6]">
                      {attempt.preferred_language}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-xs tabular-nums">
                      {attempt.answered_count}/{attempt.total_questions}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-sm font-bold tabular-nums text-[#0f172a] dark:text-[#f0fdfa]">
                      {attempt.overall_percentage}%
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openScorecardFromHistory(attempt)}
                        className="rounded-lg border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-xs font-semibold text-[#0d9488] hover:border-[#0d9488] dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#14b8a6] whitespace-nowrap cursor-pointer"
                      >
                        View Scorecard
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* AI Weak-Area Diagnostics Feed */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#163b4d] dark:bg-[#0b2230]">
        <div className="flex items-center gap-2">
          <BookOpenCheck className="h-5 w-5 text-[#0d9488] dark:text-[#14b8a6]" />
          <h2 className="font-display text-lg font-bold text-[#0f172a] dark:text-[#f0fdfa]">
            AI Weak-Area Diagnostics Feed (Questions Scoring &lt; 8/10)
          </h2>
        </div>

        {stats.weakQuestions.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
            No weak questions below 8/10 recorded yet. Any partial, wrong (0/10), or uncertain answers will appear here alongside their verified reference answers.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {stats.weakQuestions.map((wq, idx) => (
              <div
                key={`${wq.session_id}-${wq.question_id}-${idx}`}
                className="rounded-xl border border-slate-200 p-4 dark:border-[#163b4d] dark:bg-[#04151f]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {wq.topic} · {wq.state_label}
                  </span>
                  <span className="font-mono text-xs font-bold tabular-nums text-rose-600 dark:text-rose-400">
                    Score: {wq.score_out_of_10}/10
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[#0f172a] dark:text-[#f0fdfa]">
                  {wq.prompt}
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-200 pt-3 text-xs dark:border-[#163b4d] md:grid-cols-2">
                  <div>
                    <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">Trusted Reference Answer</p>
                    <p className="font-medium text-emerald-700 dark:text-emerald-300">{wq.correct_answer}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">Revision Note</p>
                    <p className="text-slate-700 dark:text-slate-300">{wq.ai_explanation}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
