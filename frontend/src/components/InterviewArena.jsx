import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  Eraser,
  Eye,
  HelpCircle,
  Lightbulb,
  MessageSquarePlus,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Square,
  Video,
  VideoOff,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useInterview } from '../context/InterviewContext';
import { computeLiveConceptMatch, evaluateAnswerLocally, findQuestionSpec } from '../utils/evaluator';

function formatTimer(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function InterviewArena() {
  const {
    candidateInfo,
    questionQueue,
    currentQuestionIndex,
    currentQuestion,
    currentEvaluation,
    sessionStatus,
    submitCurrentAnswer,
    markRevealedWithoutAttempt,
    addCustomQuestionToArena,
    proceedToNextQuestion,
    finishEarly,
    apiError,
  } = useInterview();

  const [draftText, setDraftText] = useState('');
  const [codeMode, setCodeMode] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showFinishModal, setShowFinishModal] = useState(false);

  // Assistant drawers / panels
  const [showCustomDrawer, setShowCustomDrawer] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [showCorrectPanel, setShowCorrectPanel] = useState(false);
  const [showExplainPanel, setShowExplainPanel] = useState(false);
  const [improveCritique, setImproveCritique] = useState(null);

  // Live Studio state (TTS, STT, Webcam)
  const [studioEnabled, setStudioEnabled] = useState(() =>
    candidateInfo.interviewMode.includes('Live')
  );
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [micNotice, setMicNotice] = useState('');
  const [camActive, setCamActive] = useState(false);
  const [camError, setCamError] = useState('');

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const recognitionRef = useRef(null);

  // Reset per-question UI state when advancing questions
  useEffect(() => {
    setDraftText('');
    setShowCorrectPanel(false);
    setShowExplainPanel(false);
    setImproveCritique(null);
  }, [currentQuestionIndex, currentQuestion?.question_id]);

  // Elapsed timer
  useEffect(() => {
    const id = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Webcam management with strict cleanup
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCamActive(false);
  };

  const startCamera = async () => {
    setCamError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCamError('Camera preview is unavailable in this browser context.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCamActive(true);
    } catch {
      setCamError('Camera permission denied or device unavailable. You can continue via text or voice.');
      setCamActive(false);
    }
  };

  useEffect(() => {
    if (!studioEnabled) {
      stopCamera();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      setIsListening(false);
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
      }
    }
  }, [studioEnabled]);

  useEffect(() => {
    return () => {
      stopCamera();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSpeakQuestion = () => {
    if (!currentQuestion) return;
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      setMicNotice('Text-to-Speech is not supported in this browser.');
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(currentQuestion.prompt);
    utterance.rate = 1.0;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleToggleVoiceDictation = () => {
    setMicNotice('');
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicNotice('Speech recognition is unavailable in this browser. Please type your answer.');
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;

    let finalTranscript = draftText ? `${draftText.trim()} ` : '';
    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += `${transcript} `;
        } else {
          interim += transcript;
        }
      }
      setDraftText((finalTranscript + interim).trimStart());
    };
    recognition.onerror = () => {
      setMicNotice('Microphone permission denied or speech capture interrupted.');
      setIsListening(false);
    };
    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const liveMatchPercent = useMemo(() => {
    return computeLiveConceptMatch(currentQuestion, draftText);
  }, [currentQuestion, draftText]);

  const wordCount = useMemo(() => {
    const trimmed = draftText.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [draftText]);

  const spec = useMemo(() => {
    return findQuestionSpec(currentQuestion?.question_id, currentQuestion?.prompt);
  }, [currentQuestion]);

  if (!currentQuestion) {
    return null;
  }

  const progressPct = Math.round(((currentQuestionIndex + 1) / Math.max(questionQueue.length, 1)) * 100);
  const isEvaluating = sessionStatus === 'evaluating';

  const handleFillTestDraft = (variant) => {
    if (spec?.sample_drafts?.[variant]) {
      setDraftText(spec.sample_drafts[variant]);
      return;
    }
    if (variant === 'correct') {
      setDraftText(
        `A complete technical approach defines the core mechanism, analyzes time and space complexity, and handles edge cases such as null inputs or boundary limits.`
      );
    } else if (variant === 'partial') {
      setDraftText('It works by checking the main condition step by step.');
    } else {
      setDraftText("I don't know");
    }
  };

  const handleSubmitAnswer = async () => {
    setImproveCritique(null);
    await submitCurrentAnswer(draftText, false);
  };

  const handleShowCorrectAnswer = async () => {
    setShowCorrectPanel(true);
    if (!currentEvaluation) {
      await markRevealedWithoutAttempt(draftText);
    }
  };

  const handleExplainAnswer = () => {
    setShowExplainPanel((prev) => !prev);
  };

  const handleImproveMyAnswer = () => {
    const previewEval = evaluateAnswerLocally({
      questionId: currentQuestion.question_id,
      answerText: draftText,
      language: candidateInfo.preferredLanguage,
      revealedBeforeAttempt: false,
      customPrompt: currentQuestion.prompt,
    });
    setImproveCritique(previewEval);
  };

  const handleLoadCustomQuestion = async (promptToUse) => {
    const finalPrompt = (promptToUse || customInput).trim();
    if (!finalPrompt) return;
    await addCustomQuestionToArena(finalPrompt);
    setCustomInput('');
    setShowCustomDrawer(false);
  };

  const renderStateBanner = (evaluation) => {
    if (!evaluation) return null;
    const styles = {
      correct: {
        wrap: 'border-emerald-300 bg-emerald-50/90 text-emerald-950 dark:border-emerald-700/60 dark:bg-emerald-950/35 dark:text-emerald-100',
        icon: CheckCircle2,
        iconColor: 'text-emerald-600 dark:text-emerald-400',
      },
      partial: {
        wrap: 'border-amber-300 bg-amber-50/90 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/35 dark:text-amber-100',
        icon: AlertTriangle,
        iconColor: 'text-amber-600 dark:text-amber-400',
      },
      wrong: {
        wrap: 'border-rose-300 bg-rose-50/90 text-rose-950 dark:border-rose-700/60 dark:bg-rose-950/35 dark:text-rose-100',
        icon: XCircle,
        iconColor: 'text-rose-600 dark:text-rose-400',
      },
      uncertain: {
        wrap: 'border-sky-300 bg-sky-50/90 text-sky-950 dark:border-sky-700/60 dark:bg-sky-950/35 dark:text-sky-100',
        icon: HelpCircle,
        iconColor: 'text-sky-600 dark:text-sky-400',
      },
    };
    const cfg = styles[evaluation.state] || styles.partial;
    const StateIcon = cfg.icon;

    return (
      <div className={`rounded-2xl border p-5 ${cfg.wrap}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <StateIcon className={`mt-0.5 h-5 w-5 shrink-0 ${cfg.iconColor}`} />
            <div>
              <p className="font-display text-base font-bold">{evaluation.state_label}</p>
              <p className="mt-1 text-sm leading-relaxed opacity-90">{evaluation.summary}</p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <p className="font-mono text-xl font-bold tabular-nums">
              Your Score: {evaluation.score_out_of_10}/10
            </p>
            <p className="text-xs opacity-80">{evaluation.score_caption}</p>
          </div>
        </div>

        {evaluation.verification_warning && (
          <p className="mt-3 rounded-lg bg-white/70 px-3 py-2 text-xs font-medium dark:bg-black/25">
            {evaluation.verification_warning}
          </p>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-current/15 pt-4 md:grid-cols-2">
          <div>
            <p className="text-xs font-semibold opacity-80 mb-1">Verified Correct Answer</p>
            <p className="text-sm font-medium">{evaluation.correct_answer}</p>
          </div>
          <div>
            <p className="text-xs font-semibold opacity-80 mb-1">Key Improvements &amp; Gaps</p>
            <ul className="space-y-1 text-xs">
              {(evaluation.mistakes_identified || []).map((m, idx) => (
                <li key={`m-${idx}`}>• Mistake: {m}</li>
              ))}
              {(evaluation.improvements_suggested || []).map((imp, idx) => (
                <li key={`i-${idx}`}>• Upgrade: {imp}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-3 border-t border-current/15 pt-4">
          <button
            type="button"
            onClick={proceedToNextQuestion}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0d9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f766e] dark:bg-[#14b8a6] dark:text-[#04151f] dark:hover:bg-[#2dd4bf] cursor-pointer transition-colors"
          >
            <span>
              {currentQuestionIndex + 1 < questionQueue.length
                ? 'Proceed to Next Question'
                : 'Finish & View Evaluation Scorecard'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Top HUD */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-[#163b4d] dark:bg-[#0b2230]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="font-mono font-semibold tabular-nums text-[#0d9488] dark:text-[#14b8a6]">
                Question {currentQuestionIndex + 1} of {questionQueue.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.topic}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{candidateInfo.preferredLanguage}</span>
              <span aria-hidden="true">·</span>
              <span>{currentQuestion.difficulty}</span>
            </div>
            <div className="h-1.5 w-64 max-w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#04151f]">
              <div
                className="h-full rounded-full bg-[#0d9488] transition-all duration-200 dark:bg-[#14b8a6]"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setStudioEnabled((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                studioEnabled
                  ? 'border-[#0d9488] bg-teal-50 text-[#0d9488] dark:border-[#14b8a6] dark:bg-[#04151f] dark:text-[#14b8a6]'
                  : 'border-slate-200 text-slate-700 hover:border-[#0d9488] dark:border-[#163b4d] dark:text-slate-300'
              }`}
            >
              <Video className="h-3.5 w-3.5" />
              <span>{studioEnabled ? 'Live Studio On' : 'Enable Live Studio'}</span>
            </button>

            <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs font-semibold tabular-nums text-[#0f172a] dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#f0fdfa]">
              {formatTimer(elapsedSeconds)}
            </span>

            <button
              type="button"
              onClick={() => setShowFinishModal(true)}
              className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              Finish Early
            </button>
          </div>
        </div>
      </div>

      {apiError && (
        <div className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-200">
          {apiError}
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left / Primary Question & Editor Stage */}
        <div className="space-y-5 lg:col-span-8">
          {/* Question Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#163b4d] dark:bg-[#0b2230]">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#0d9488] dark:text-[#14b8a6]">
                  {currentQuestion.is_custom ? 'Custom Candidate Question' : 'Verified Reference Prompt'}
                  <span aria-hidden="true"> · </span>
                  <span>{currentQuestion.topic}</span>
                </p>
                <h2 className="font-display text-xl font-bold leading-snug text-[#0f172a] dark:text-[#f0fdfa] sm:text-2xl [text-wrap:balance]">
                  {currentQuestion.prompt}
                </h2>
              </div>

              {/* Button 1: Ask My Own Question */}
              <button
                type="button"
                onClick={() => setShowCustomDrawer((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50/70 px-3 py-2 text-xs font-semibold text-[#0d9488] hover:border-[#0d9488] dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#14b8a6] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                <span>Ask My Own Question</span>
              </button>
            </div>

            {currentQuestion.hint && (
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
                Interviewer Cue: {currentQuestion.hint}
              </p>
            )}

            {/* Inline Custom Question Drawer */}
            {showCustomDrawer && (
              <div className="mt-5 rounded-xl border border-teal-200 bg-teal-50/50 p-4 dark:border-[#163b4d] dark:bg-[#04151f]">
                <p className="text-xs font-semibold text-[#0f172a] dark:text-[#f0fdfa] mb-2">
                  Ask Any Technical or Behavioral Question
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    placeholder="Type a custom interview question..."
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0f172a] focus:border-[#0d9488] focus:outline-none dark:border-[#163b4d] dark:bg-[#0b2230] dark:text-[#f0fdfa]"
                  />
                  <button
                    type="button"
                    onClick={() => handleLoadCustomQuestion()}
                    className="rounded-lg bg-[#0d9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f766e] dark:bg-[#14b8a6] dark:text-[#04151f] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Load Question
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">1-Click Benchmark Preset:</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleLoadCustomQuestion('What is the size of the int data type in Java?')
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#0d9488] hover:border-[#0d9488] dark:border-[#163b4d] dark:bg-[#0b2230] dark:text-[#14b8a6] cursor-pointer"
                  >
                    What is the size of the int data type in Java?
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Interactive Draft Tester, Match Meter & Answer Area */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#163b4d] dark:bg-[#0b2230]">
            {/* Draft Tester Chips & Live Match Meter */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-[#163b4d]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleFillTestDraft('correct')}
                  className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300 cursor-pointer"
                >
                  Fill Verified Correct Draft
                </button>
                <button
                  type="button"
                  onClick={() => handleFillTestDraft('partial')}
                  className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300 cursor-pointer"
                >
                  Fill Partial Draft
                </button>
                <button
                  type="button"
                  onClick={() => handleFillTestDraft('wrong')}
                  className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300 cursor-pointer"
                >
                  Fill Wrong Draft (0/10 Test)
                </button>
              </div>

              <div className="font-mono text-xs font-semibold tabular-nums text-[#0d9488] dark:text-[#14b8a6]">
                Live Concept Match: {liveMatchPercent}%
              </div>
            </div>

            {/* Editor Toolbar */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCodeMode((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    codeMode
                      ? 'border-[#0d9488] bg-teal-50 text-[#0d9488] dark:border-[#14b8a6] dark:bg-[#04151f] dark:text-[#14b8a6]'
                      : 'border-slate-200 text-slate-600 dark:border-[#163b4d] dark:text-slate-300'
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  <span>Code Snippet Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDraftText('')}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-rose-600 dark:border-[#163b4d] dark:text-slate-300 cursor-pointer"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span>Clear Draft</span>
                </button>
              </div>

              <div className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {wordCount} words · {draftText.length} chars
              </div>
            </div>

            <textarea
              rows={7}
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder="Write your technical answer, complexity analysis, or STAR response here..."
              className={`mt-3 w-full rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-[#0f172a] focus:border-[#0d9488] focus:bg-white focus:outline-none dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#f0fdfa] ${
                codeMode ? 'font-mono text-xs' : ''
              }`}
            />

            {/* Smart Answer Assistant — Remaining 4 Required UI Buttons */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              {/* Button 2: Submit Answer */}
              <button
                type="button"
                disabled={isEvaluating}
                onClick={handleSubmitAnswer}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0d9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f766e] dark:bg-[#14b8a6] dark:text-[#04151f] dark:hover:bg-[#2dd4bf] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 transition-colors"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{isEvaluating ? 'Evaluating...' : 'Submit Answer'}</span>
              </button>

              {/* Button 3: Show Correct Answer */}
              <button
                type="button"
                onClick={handleShowCorrectAnswer}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0f172a] hover:border-[#0d9488] hover:text-[#0d9488] dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#f0fdfa] dark:hover:border-[#14b8a6] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Show Correct Answer</span>
              </button>

              {/* Button 4: Explain This Answer */}
              <button
                type="button"
                onClick={handleExplainAnswer}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0f172a] hover:border-[#0d9488] hover:text-[#0d9488] dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#f0fdfa] dark:hover:border-[#14b8a6] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Explain This Answer</span>
              </button>

              {/* Button 5: Improve My Answer */}
              <button
                type="button"
                onClick={handleImproveMyAnswer}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0f172a] hover:border-[#0d9488] hover:text-[#0d9488] dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#f0fdfa] dark:hover:border-[#14b8a6] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Improve My Answer</span>
              </button>
            </div>
          </div>

          {/* 4-State Evaluation Result Card */}
          {currentEvaluation && renderStateBanner(currentEvaluation)}

          {/* Show Correct Answer Drawer */}
          {showCorrectPanel && (
            <div className="rounded-2xl border border-teal-200 bg-white p-5 dark:border-[#163b4d] dark:bg-[#0b2230]">
              <h3 className="font-display text-sm font-bold text-[#0d9488] dark:text-[#14b8a6]">
                Verified Reference Solution ({candidateInfo.preferredLanguage})
              </h3>
              <p className="mt-2 text-sm font-semibold text-[#0f172a] dark:text-[#f0fdfa]">
                {spec?.correct_answer || currentEvaluation?.correct_answer || 'Cross-check against official language documentation.'}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {spec?.suggested_answer || currentEvaluation?.suggested_answer}
              </p>
              <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-slate-950 p-3.5 font-mono text-xs text-teal-200 dark:border-[#163b4d]">
                <code>
                  {spec?.snippets?.[candidateInfo.preferredLanguage] ||
                    currentEvaluation?.language_snippet ||
                    '// Reference snippet unavailable for custom topic'}
                </code>
              </pre>
            </div>
          )}

          {/* Explain This Answer Drawer */}
          {showExplainPanel && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#163b4d] dark:bg-[#0b2230]">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0f172a] dark:text-[#f0fdfa]">
                <Lightbulb className="h-4 w-4 text-[#0d9488] dark:text-[#14b8a6]" />
                <span>Plain-Language Conceptual Explanation</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {spec?.ai_explanation ||
                  'Break the problem into core definitions, underlying data structures or OS rules, time/space complexity, and one concrete failure edge case.'}
              </p>
            </div>
          )}

          {/* Improve My Answer Critique Drawer */}
          {improveCritique && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-800/60 dark:bg-[#0b2230]">
              <h3 className="font-display text-sm font-bold text-amber-800 dark:text-amber-300">
                Draft Critique &amp; Keyword Upgrades (Pre-Submission Coach)
              </h3>
              <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                Estimated current standing: <span className="font-mono font-bold">{improveCritique.score_out_of_10}/10</span> — {improveCritique.summary}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                <div>
                  <p className="font-semibold text-[#0f172a] dark:text-[#f0fdfa] mb-1">Detected Gaps</p>
                  <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                    {(improveCritique.mistakes_identified.length > 0
                      ? improveCritique.mistakes_identified
                      : ['No factual errors detected in current draft.']
                    ).map((m, idx) => (
                      <li key={idx}>• {m}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-[#0f172a] dark:text-[#f0fdfa] mb-1">Suggested Upgrades</p>
                  <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                    {improveCritique.improvements_suggested.map((imp, idx) => (
                      <li key={idx}>• {imp}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Live Interview Studio & Session Progress */}
        <aside className="space-y-5 lg:col-span-4">
          {studioEnabled ? (
            <div className="rounded-2xl border border-teal-200 bg-white p-5 dark:border-[#163b4d] dark:bg-[#0b2230]">
              <h3 className="font-display text-base font-bold text-[#0f172a] dark:text-[#f0fdfa]">
                Live Interview Studio
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Rehearse verbal clarity with Text-to-Speech, voice dictation, and mirrored self-view.
              </p>

              {/* Voice Controls */}
              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  onClick={handleSpeakQuestion}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-[#0f172a] hover:border-[#0d9488] dark:border-[#163b4d] dark:bg-[#04151f] dark:text-[#f0fdfa] cursor-pointer"
                >
                  {isSpeaking ? <Square className="h-3.5 w-3.5 text-rose-500" /> : <Volume2 className="h-3.5 w-3.5 text-[#0d9488] dark:text-[#14b8a6]" />}
                  <span>{isSpeaking ? 'Stop Audio Playback' : 'Speak Question Aloud'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleVoiceDictation}
                  className={`flex w-full items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                    isListening
                      ? 'bg-rose-600 text-white hover:bg-rose-700'
                      : 'bg-[#0d9488] text-white hover:bg-[#0f766e] dark:bg-[#14b8a6] dark:text-[#04151f]'
                  }`}
                >
                  {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                  <span>{isListening ? 'Stop Voice Dictation' : 'Start Voice Answer (Mic)'}</span>
                </button>

                {micNotice && (
                  <p className="text-xs text-amber-700 dark:text-amber-300">{micNotice}</p>
                )}
              </div>

              {/* Webcam Self-View */}
              <div className="mt-5 border-t border-slate-200 pt-4 dark:border-[#163b4d]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-[#0f172a] dark:text-[#f0fdfa]">
                    Webcam Self-View
                  </span>
                  <button
                    type="button"
                    onClick={camActive ? stopCamera : startCamera}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0d9488] dark:text-[#14b8a6] cursor-pointer"
                  >
                    {camActive ? <VideoOff className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
                    <span>{camActive ? 'Turn Off Cam' : 'Enable Camera'}</span>
                  </button>
                </div>

                <div className="relative aspect-video overflow-hidden rounded-xl border border-slate-200 bg-slate-950 dark:border-[#163b4d]">
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className={`h-full w-full -scale-x-100 object-cover ${camActive ? 'block' : 'hidden'}`}
                  />
                  {!camActive && (
                    <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-xs text-slate-300">
                      <VideoOff className="h-6 w-6 text-slate-500 mb-2" />
                      <p>{camError || 'Camera preview is off. Click Enable Camera to check framing and eye contact.'}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#163b4d] dark:bg-[#0b2230]">
              <h3 className="font-display text-base font-bold text-[#0f172a] dark:text-[#f0fdfa]">
                Honest Evaluation Rules
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <li>• <strong className="text-emerald-700 dark:text-emerald-400">Correct (8–10/10):</strong> Verified facts + complexity or edge cases.</li>
                <li>• <strong className="text-amber-700 dark:text-amber-400">Partial (4–7/10):</strong> Core idea present, missing depth.</li>
                <li>• <strong className="text-rose-700 dark:text-rose-400">Wrong (0/10):</strong> Factually wrong, blank, or revealed before attempting.</li>
                <li>• <strong className="text-sky-700 dark:text-sky-400">Uncertain (4–8/10):</strong> Open-ended custom queries flagged for doc verification.</li>
              </ul>
            </div>
          )}

          {/* Queue Outline */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#163b4d] dark:bg-[#0b2230]">
            <h3 className="font-display text-sm font-bold text-[#0f172a] dark:text-[#f0fdfa] mb-3">
              Session Question Queue
            </h3>
            <div className="space-y-2">
              {questionQueue.map((q, idx) => {
                const isCurrent = idx === currentQuestionIndex;
                return (
                  <div
                    key={q.question_id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                      isCurrent
                        ? 'border-[#0d9488] bg-teal-50/70 font-semibold text-[#0f172a] dark:border-[#14b8a6] dark:bg-[#04151f] dark:text-[#f0fdfa]'
                        : 'border-slate-200 text-slate-600 dark:border-[#163b4d] dark:text-slate-400'
                    }`}
                  >
                    <span className="truncate">
                      <span className="font-mono mr-1.5">{idx + 1}.</span>
                      {q.topic}
                    </span>
                    <span className="font-mono text-[11px] shrink-0">
                      {isCurrent ? 'Active' : idx < currentQuestionIndex ? 'Done' : 'Queued'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* Finish Early Safety Modal */}
      {showFinishModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-[#163b4d] dark:bg-[#0b2230]">
            <h3 className="font-display text-lg font-bold text-[#0f172a] dark:text-[#f0fdfa]">
              End Mock Interview Early?
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Choose whether to keep practicing, discard this session, or generate a genuine scorecard from your submitted answers so far.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setShowFinishModal(false)}
                className="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-[#0f172a] hover:bg-slate-50 dark:border-[#163b4d] dark:text-[#f0fdfa] dark:hover:bg-[#04151f] cursor-pointer"
              >
                Continue Interview
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowFinishModal(false);
                  stopCamera();
                  finishEarly('evaluate');
                }}
                className="w-full rounded-lg bg-[#0d9488] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0f766e] dark:bg-[#14b8a6] dark:text-[#04151f] cursor-pointer"
              >
                Evaluate Submitted Answers
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowFinishModal(false);
                  stopCamera();
                  finishEarly('discard');
                }}
                className="w-full rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300 cursor-pointer"
              >
                Discard Session
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
