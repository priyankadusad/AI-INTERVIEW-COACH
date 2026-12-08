import axios from 'axios';
import { buildLocalQuestionQueue } from '../data/questionBank';
import { buildLocalSessionEvaluation, evaluateAnswerLocally } from '../utils/evaluator';

export let USE_MOCK = true;

const DEFAULT_API_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) ||
  'http://localhost:8000/api';

const apiClient = axios.create({
  baseURL: DEFAULT_API_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// In-memory store for offline mock sessions
const mockSessions = new Map();

export function setUseMockMode(flag) {
  USE_MOCK = Boolean(flag);
}

export function getUseMockMode() {
  return USE_MOCK;
}

export function setApiBaseUrl(url) {
  const cleaned = (url || '').trim().replace(/\/+$/, '');
  if (cleaned) {
    apiClient.defaults.baseURL = cleaned;
  }
}

export function getApiBaseUrl() {
  return apiClient.defaults.baseURL;
}

export async function checkBackendHealth() {
  const response = await apiClient.get('/health');
  return response.data;
}

export async function startInterviewSession(config) {
  if (!USE_MOCK) {
    const response = await apiClient.post('/interview/start', config);
    return response.data;
  }

  const sessionId = `mock_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const questionQueue = buildLocalQuestionQueue(config.focus_areas, config.total_questions);

  mockSessions.set(sessionId, {
    session_id: sessionId,
    config,
    question_queue: questionQueue,
    history: [],
  });

  return {
    session_id: sessionId,
    first_question: questionQueue[0],
    total_questions: questionQueue.length,
    question_queue: questionQueue,
  };
}

export async function registerCustomQuestion({ sessionId, prompt, preferredLanguage, topic = 'Custom Technical Query' }) {
  if (!USE_MOCK) {
    const response = await apiClient.post('/interview/custom-question', {
      session_id: sessionId,
      prompt,
      preferred_language: preferredLanguage,
      topic,
    });
    return response.data;
  }

  const lower = prompt.toLowerCase();
  const isJavaInt =
    lower.includes('int') && lower.includes('java') && (lower.includes('size') || lower.includes('byte') || lower.includes('bit'));

  const qItem = isJavaInt
    ? {
        ...buildLocalQuestionQueue(['OOP & Design'], 1)[0],
        question_id: `java_int_size__custom_${Date.now().toString(36)}`,
        is_custom: true,
      }
    : {
        question_id: `custom_${Date.now().toString(36)}`,
        topic,
        difficulty: 'Custom Query',
        prompt,
        hint: 'Provide a structured answer with definitions, edge cases, and complexity.',
        is_custom: true,
        is_verified_reference: false,
        snippets: { [preferredLanguage]: '// Verify custom topic implementation against official documentation' },
        key_concepts: [],
        sample_drafts: {},
      };

  const session = mockSessions.get(sessionId);
  if (session) {
    session.question_queue.push(qItem);
  }
  return qItem;
}

export async function submitInterviewAnswer(submission) {
  if (!USE_MOCK) {
    const response = await apiClient.post('/interview/answer', submission);
    return response.data;
  }

  const session = mockSessions.get(submission.session_id);
  if (!session) {
    throw new Error('Mock interview session not found.');
  }

  let matchedQ = session.question_queue.find((q) => q.question_id === submission.question_id);
  if (!matchedQ && submission.custom_question_prompt) {
    matchedQ = {
      question_id: submission.question_id,
      topic: submission.custom_question_topic || 'Custom Technical Query',
      difficulty: 'Custom Query',
      prompt: submission.custom_question_prompt,
      is_custom: true,
    };
  }

  const evaluation = evaluateAnswerLocally({
    questionId: submission.question_id,
    answerText: submission.answer_text,
    language: submission.language,
    revealedBeforeAttempt: submission.revealed_before_attempt,
    customPrompt: matchedQ?.prompt || submission.custom_question_prompt || '',
  });

  const entry = {
    question_id: submission.question_id,
    topic: matchedQ?.topic || 'Technical',
    prompt: matchedQ?.prompt || '',
    candidate_answer: (submission.answer_text || '').trim() || '(No answer submitted)',
    evaluation,
  };

  const existingIdx = session.history.findIndex((h) => h.question_id === submission.question_id);
  if (existingIdx >= 0) {
    session.history[existingIdx] = entry;
  } else {
    session.history.push(entry);
  }

  const answeredIds = new Set(session.history.map((h) => h.question_id));
  const nextQuestion = session.question_queue.find((q) => !answeredIds.has(q.question_id)) || null;

  return {
    is_complete: !nextQuestion,
    next_question: nextQuestion,
    instant_feedback: evaluation.summary,
    evaluation,
  };
}

export async function fetchSessionEvaluation(sessionId) {
  if (!USE_MOCK) {
    const response = await apiClient.get(`/interview/evaluation/${sessionId}`);
    return response.data;
  }

  const session = mockSessions.get(sessionId);
  if (!session) {
    throw new Error('Mock interview session not found.');
  }

  return buildLocalSessionEvaluation({
    sessionId,
    config: session.config,
    questionQueue: session.question_queue,
    history: session.history,
  });
}

export default apiClient;
