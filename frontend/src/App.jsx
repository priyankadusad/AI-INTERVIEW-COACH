import React from 'react';
import { InterviewProvider, useInterview } from './context/InterviewContext';
import Navbar from './components/Navbar';
import ApiConfigModal from './components/ApiConfigModal';
import LoginPortal from './components/LoginPortal';
import SessionSetup from './components/SessionSetup';
import InterviewArena from './components/InterviewArena';
import EvaluationScorecard from './components/EvaluationScorecard';
import PerformanceDashboard from './components/PerformanceDashboard';

function AppShell() {
  const { sessionStatus } = useInterview();

  return (
    <div className="min-h-screen bg-[#f0fdfa] text-[#0f172a] dark:bg-[#04151f] dark:text-[#f0fdfa]">
      <Navbar />
      <ApiConfigModal />
      <main className="pb-16">
        {sessionStatus === 'login' && <LoginPortal />}
        {sessionStatus === 'idle' && <SessionSetup />}
        {(sessionStatus === 'active' || sessionStatus === 'evaluating') && <InterviewArena />}
        {sessionStatus === 'completed' && <EvaluationScorecard />}
        {sessionStatus === 'dashboard' && <PerformanceDashboard />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <InterviewProvider>
      <AppShell />
    </InterviewProvider>
  );
}
