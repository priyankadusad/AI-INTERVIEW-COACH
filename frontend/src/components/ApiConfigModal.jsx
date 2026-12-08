import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, Server, X } from 'lucide-react';
import { useInterview } from '../context/InterviewContext';
import { checkBackendHealth } from '../services/interviewService';

export default function ApiConfigModal() {
  const {
    isApiModalOpen,
    setIsApiModalOpen,
    useMock,
    updateMockSetting,
    apiUrl,
    updateApiUrlSetting,
  } = useInterview();

  const [draftUrl, setDraftUrl] = useState(apiUrl);
  const [healthStatus, setHealthStatus] = useState(null);
  const [checking, setChecking] = useState(false);

  if (!isApiModalOpen) return null;

  const handleSaveAndTest = async () => {
    updateApiUrlSetting(draftUrl);
    if (useMock) {
      setHealthStatus({ ok: true, message: 'Offline Deterministic Mock Engine is active.' });
      return;
    }
    setChecking(true);
    setHealthStatus(null);
    try {
      const res = await checkBackendHealth();
      setHealthStatus({ ok: true, message: `Connected to FastAPI (${res.status || 'ok'}).` });
    } catch (err) {
      setHealthStatus({
        ok: false,
        message: err?.message || 'Unable to reach FastAPI server. Ensure uvicorn is running on port 8000.',
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-[#163b4d] dark:bg-[#0b2230]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-[#0d9488] dark:bg-[#04151f] dark:text-[#14b8a6]">
              <Server className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#0f172a] dark:text-[#f0fdfa]">
                Evaluation Backend Configuration
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Switch between the built-in offline engine and your live FastAPI server
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsApiModalOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-[#04151f] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#163b4d] dark:bg-[#04151f]">
            <div>
              <p className="text-sm font-semibold text-[#0f172a] dark:text-[#f0fdfa]">
                Use Offline Mock Engine (USE_MOCK)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Runs identical Honest 4-State Evaluation rules locally without a running Python server.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                updateMockSetting(!useMock);
                setHealthStatus(null);
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                useMock ? 'bg-[#0d9488] dark:bg-[#14b8a6]' : 'bg-slate-300 dark:bg-slate-700'
              }`}
              aria-pressed={useMock}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  useMock ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              FastAPI Base URL
            </label>
            <input
              type="url"
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              disabled={useMock}
              placeholder="http://localhost:8000/api"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-[#0f172a] focus:border-[#0d9488] focus:outline-none disabled:opacity-50 dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#f0fdfa]"
            />
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Start FastAPI locally with <code className="font-mono">uvicorn main:app --reload --port 8000</code> inside <code className="font-mono">/backend</code>.
            </p>
          </div>

          {healthStatus && (
            <div
              className={`flex items-center gap-2 rounded-lg border p-3 text-xs font-medium ${
                healthStatus.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300'
              }`}
            >
              {healthStatus.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              )}
              <span>{healthStatus.message}</span>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setIsApiModalOpen(false)}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#163b4d] dark:text-slate-300 dark:hover:bg-[#04151f] cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleSaveAndTest}
            disabled={checking}
            className="rounded-lg bg-[#0d9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f766e] dark:bg-[#14b8a6] dark:text-[#04151f] dark:hover:bg-[#2dd4bf] cursor-pointer disabled:opacity-60"
          >
            {checking ? 'Testing Connection...' : useMock ? 'Save Settings' : 'Save & Test FastAPI'}
          </button>
        </div>
      </div>
    </div>
  );
}
