import React, { createContext, useContext, useEffect, useState } from 'react';
import { PROFILE_PRESETS } from '../data/questionBank';
import {
  fetchSessionEvaluation,
  getApiBaseUrl,
  getUseMockMode,
  registerCustomQuestion,
  setApiBaseUrl,
  setUseMockMode,
  startInterviewSession,
  submitInterviewAnswer,
} from '../services/interviewService';
import { buildLocalSessionEvaluation } from '../utils/evaluator';

const InterviewContext = createContext(null);

const INITIAL_CANDIDATE_INFO = {
  candidateName: '',
  email: '',
  rollNumber: '',
  collegeBranch: '',
  targetRole: 'SDE-1 / Full Stack',
  focusAreas: ['OOP & Design', 'Data Structures & Algorithms', 'DBMS/SQL'],
  preferredLanguage: 'Java',
  interviewMode: 'Standard Interactive Mode',
  difficulty: 'Entry-level Campus',
  totalQuestions: 5,
  resumeSnippet: '',
};

const STORAGE_ATTEMPTS_KEY = 'ai_interview_coach_attempts_v1';
const STORAGE_THEME_KEY = 'ai_interview_coach_theme_v1';

export function InterviewProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) || 'dark';
    } catch {
      return 'dark';
    }
  });

  const [useMock, setUseMockState] = useState(() => getUseMockMode());
  const [apiUrl, setApiUrlState] = useState(() => getApiBaseUrl());
  const [isApiModalOpen, setIsApiModalOpen] = useState(false);

  const [authUser, setAuthUser] = useState(null);
  const [sessionStatus, setSessionStatus] = useState('login'); // 'login' | 'idle' | 'active' | 'evaluating' | 'completed' | 'dashboard'
  const [candidateInfo, setCandidateInfo] = useState(INITIAL_CANDIDATE_INFO);

  const [activeSessionId, setActiveSessionId] = useState(null);
  const [questionQueue, setQuestionQueue] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [chatHistory, setChatHistory] = useState([]);
  const [currentEvaluation, setCurrentEvaluation] = useState(null);
  const [revealedWithoutAttempt, setRevealedWithoutAttempt] = useState(false);
  const [rubricScorecard, setRubricScorecard] = useState(null);
  const [apiError, setApiError] = useState('');

  const [pastAttempts, setPastAttempts] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ATTEMPTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ATTEMPTS_KEY, JSON.stringify(pastAttempts));
    } catch {
      // Ignore storage errors
    }
  }, [pastAttempts]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const updateMockSetting = (nextMock) => {
    setUseMockMode(nextMock);
    setUseMockState(nextMock);
  };

  const updateApiUrlSetting = (nextUrl) => {
    setApiBaseUrl(nextUrl);
    setApiUrlState(getApiBaseUrl());
  };

  const applyAuthenticatedProfile = (profile) => {
    setAuthUser(profile);
    setCandidateInfo((prev) => ({
      ...prev,
      candidateName: profile.candidateName || prev.candidateName,
      email: profile.email || prev.email,
      rollNumber: profile.rollNumber || prev.rollNumber,
      collegeBranch: profile.collegeBranch || prev.collegeBranch,
      targetRole: profile.targetRole || prev.targetRole,
      preferredLanguage: profile.preferredLanguage || prev.preferredLanguage,
      focusAreas: profile.focusAreas || prev.focusAreas,
      difficulty: profile.difficulty || prev.difficulty,
      resumeSnippet: profile.resumeSnippet || prev.resumeSnippet,
    }));
    setSessionStatus('idle');
  };

  const signIn = ({ identifier, name }) => {
    const inferredName =
      name ||
      identifier
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    applyAuthenticatedProfile({
      candidateName: inferredName || 'Engineering Candidate',
      email: identifier.includes('@') ? identifier : `${identifier}@campus.edu`,
      rollNumber: identifier.includes('@') ? '2215000101' : identifier,
      collegeBranch: 'B.Tech Engineering · Final Year',
      isGuest: false,
    });
  };

  const registerStudent = ({ fullName, identifier, collegeBranch }) => {
    applyAuthenticatedProfile({
      candidateName: fullName,
      email: identifier.includes('@') ? identifier : `${identifier}@campus.edu`,
      rollNumber: identifier.includes('@') ? '2215000205' : identifier,
      collegeBranch: collegeBranch || 'B.Tech CSE · Final Year',
      isGuest: false,
    });
  };

  const loginWithPreset = (presetId) => {
    const preset = PROFILE_PRESETS.find((p) => p.id === presetId) || PROFILE_PRESETS[0];
    applyAuthenticatedProfile({ ...preset, isGuest: false });
  };

  const quickDemoLogin = () => {
    loginWithPreset('cse-java');
  };

  const continueAsGuest = () => {
    applyAuthenticatedProfile({
      candidateName: 'Guest Candidate',
      email: 'guest@campus-prep.local',
      rollNumber: 'GUEST',
      collegeBranch: 'B.Tech CSE · Guest Session',
      isGuest: true,
    });
  };

  const signOut = () => {
    setAuthUser(null);
    setActiveSessionId(null);
    setQuestionQueue([]);
    setChatHistory([]);
    setCurrentEvaluation(null);
    setCurrentQuestionIndex(0);
    setRevealedWithoutAttempt(false);
    setSessionStatus('login');
  };

  const startInterview = async (overrideConfig = null) => {
    const cfg = overrideConfig || candidateInfo;
    setApiError('');
    try {
      const payload = {
        candidate_name: cfg.candidateName.trim(),
        college_branch: cfg.collegeBranch.trim(),
        target_role: cfg.targetRole,
        focus_areas: cfg.focusAreas,
        preferred_language: cfg.preferredLanguage,
        interview_mode: cfg.interviewMode,
        difficulty: cfg.difficulty,
        total_questions: Number(cfg.totalQuestions),
        resume_snippet: cfg.resumeSnippet || '',
      };

      const data = await startInterviewSession(payload);
      const queue =
        data.question_queue && data.question_queue.length > 0
          ? data.question_queue
          : [data.first_question];

      setCandidateInfo(cfg);
      setActiveSessionId(data.session_id);
      setQuestionQueue(queue);
      setCurrentQuestionIndex(0);
      setChatHistory([]);
      setCurrentEvaluation(null);
      setRevealedWithoutAttempt(false);
      setRubricScorecard(null);
      setSessionStatus('active');
    } catch (err) {
      setApiError(
        err?.response?.data?.detail ||
          err?.message ||
          'Failed to connect to FastAPI server. Check API Config or enable Mock Engine.'
      );
      throw err;
    }
  };

  const submitCurrentAnswer = async (answerText, forceRevealedPenalty = false) => {
    const currentQ = questionQueue[currentQuestionIndex];
    if (!currentQ || !activeSessionId) return null;

    setApiError('');
    setSessionStatus('evaluating');
    try {
      const penalized = forceRevealedPenalty || revealedWithoutAttempt;
      const response = await submitInterviewAnswer({
        session_id: activeSessionId,
        question_id: currentQ.question_id,
        answer_text: answerText,
        language: candidateInfo.preferredLanguage,
        revealed_before_attempt: penalized,
        custom_question_prompt: currentQ.is_custom ? currentQ.prompt : undefined,
        custom_question_topic: currentQ.is_custom ? currentQ.topic : undefined,
      });

      const record = {
        question_id: currentQ.question_id,
        topic: currentQ.topic,
        prompt: currentQ.prompt,
        candidate_answer: (answerText || '').trim() || '(No answer submitted)',
        evaluation: response.evaluation,
        timestamp: new Date().toISOString(),
      };

      setChatHistory((prev) => {
        const idx = prev.findIndex((item) => item.question_id === currentQ.question_id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = record;
          return next;
        }
        return [...prev, record];
      });
      setCurrentEvaluation(response.evaluation);
      setSessionStatus('active');
      return response;
    } catch (err) {
      setSessionStatus('active');
      setApiError(err?.response?.data?.detail || err?.message || 'Evaluation request failed.');
      return null;
    }
  };

  const markRevealedWithoutAttempt = async (currentDraftText) => {
    const hasSubmitted = Boolean(currentEvaluation);
    if (hasSubmitted) return currentEvaluation;
    setRevealedWithoutAttempt(true);
    const res = await submitCurrentAnswer(currentDraftText || '', true);
    return res?.evaluation || null;
  };

  const addCustomQuestionToArena = async (promptText) => {
    if (!activeSessionId || !promptText.trim()) return null;
    const customQ = await registerCustomQuestion({
      sessionId: activeSessionId,
      prompt: promptText.trim(),
      preferredLanguage: candidateInfo.preferredLanguage,
    });

    const insertAt = currentQuestionIndex + 1;
    setQuestionQueue((prev) => {
      const next = [...prev];
      next.splice(insertAt, 0, customQ);
      return next;
    });
    setCurrentQuestionIndex(insertAt);
    setCurrentEvaluation(null);
    setRevealedWithoutAttempt(false);
    return customQ;
  };

  const finalizeAndOpenScorecard = async () => {
    if (!activeSessionId) return;
    setApiError('');
    let scorecard;
    try {
      scorecard = await fetchSessionEvaluation(activeSessionId);
    } catch {
      scorecard = buildLocalSessionEvaluation({
        sessionId: activeSessionId,
        config: {
          candidate_name: candidateInfo.candidateName,
          college_branch: candidateInfo.collegeBranch,
          target_role: candidateInfo.targetRole,
          preferred_language: candidateInfo.preferredLanguage,
        },
        questionQueue,
        history: chatHistory,
      });
    }

    const enriched = {
      ...scorecard,
      completed_at: new Date().toISOString(),
    };
    setRubricScorecard(enriched);
    setPastAttempts((prev) => {
      const filtered = prev.filter((a) => a.session_id !== enriched.session_id);
      return [enriched, ...filtered];
    });
    setSessionStatus('completed');
  };

  const proceedToNextQuestion = async () => {
    if (currentQuestionIndex + 1 < questionQueue.length) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setCurrentEvaluation(null);
      setRevealedWithoutAttempt(false);
    } else {
      await finalizeAndOpenScorecard();
    }
  };

  const finishEarly = async (action) => {
    if (action === 'discard') {
      setActiveSessionId(null);
      setQuestionQueue([]);
      setChatHistory([]);
      setCurrentEvaluation(null);
      setCurrentQuestionIndex(0);
      setRevealedWithoutAttempt(false);
      setSessionStatus('idle');
      return;
    }
    if (action === 'evaluate') {
      await finalizeAndOpenScorecard();
    }
  };

  const openScorecardFromHistory = (attempt) => {
    setRubricScorecard(attempt);
    setSessionStatus('completed');
  };

  const retakeMockInterview = () => {
    setActiveSessionId(null);
    setQuestionQueue([]);
    setChatHistory([]);
    setCurrentEvaluation(null);
    setCurrentQuestionIndex(0);
    setRevealedWithoutAttempt(false);
    setSessionStatus('idle');
  };

  const navigateTo = (status) => {
    if (!authUser && status !== 'login') {
      setSessionStatus('login');
      return;
    }
    if (status === 'active' && questionQueue.length === 0) {
      setSessionStatus('idle');
      return;
    }
    if (status === 'completed' && !rubricScorecard) {
      setSessionStatus(pastAttempts.length > 0 ? 'dashboard' : 'idle');
      return;
    }
    setSessionStatus(status);
  };

  const value = {
    theme,
    toggleTheme,
    useMock,
    updateMockSetting,
    apiUrl,
    updateApiUrlSetting,
    isApiModalOpen,
    setIsApiModalOpen,
    authUser,
    sessionStatus,
    candidateInfo,
    setCandidateInfo,
    activeSessionId,
    questionQueue,
    currentQuestionIndex,
    currentQuestion: questionQueue[currentQuestionIndex] || null,
    chatHistory,
    currentEvaluation,
    revealedWithoutAttempt,
    rubricScorecard,
    pastAttempts,
    apiError,
    setApiError,
    signIn,
    registerStudent,
    loginWithPreset,
    quickDemoLogin,
    continueAsGuest,
    signOut,
    startInterview,
    submitCurrentAnswer,
    markRevealedWithoutAttempt,
    addCustomQuestionToArena,
    proceedToNextQuestion,
    finishEarly,
    openScorecardFromHistory,
    retakeMockInterview,
    navigateTo,
  };

  return <InterviewContext.Provider value={value}>{children}</InterviewContext.Provider>;
}

export function useInterview() {
  const ctx = useContext(InterviewContext);
  if (!ctx) {
    throw new Error('useInterview must be used inside InterviewProvider');
  }
  return ctx;
}
