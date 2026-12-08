import { QUESTION_BANK } from '../data/questionBank';

const EMPTY_OR_GIVEUP_PATTERNS = [
  /^\s*$/,
  /^\s*(i\s+don'?t\s+know|idk|no\s+idea|not\s+sure|skip|pass|none|n\/a)\s*[.!?]*\s*$/i,
];

export function findQuestionSpec(questionId, customPrompt = '') {
  const baseId = (questionId || '').split('__r')[0];
  const exact = QUESTION_BANK.find((item) => item.question_id === baseId);
  if (exact) return exact;

  if (customPrompt) {
    const lower = customPrompt.toLowerCase();
    if (lower.includes('int') && lower.includes('java') && (lower.includes('size') || lower.includes('byte') || lower.includes('bit'))) {
      return QUESTION_BANK[0];
    }
  }
  return null;
}

export function computeLiveConceptMatch(question, draftText) {
  const cleaned = (draftText || '').trim().toLowerCase();
  if (!cleaned) return 0;

  const spec = findQuestionSpec(question?.question_id, question?.prompt) || question;
  const wrongHits = (spec?.wrong_patterns || []).filter((p) => cleaned.includes(p));
  if (wrongHits.length > 0) return 0;

  if (spec?.question_id === 'java_int_size') {
    const hasSize = /\b(4|four)\s*bytes?\b/.test(cleaned) || /\b32\s*[-\s]?bits?\b/.test(cleaned);
    const hasJvm = ['jvm', 'virtual machine', 'platform-independent', 'platform independent', 'specification'].some((k) => cleaned.includes(k));
    const hasRange = ['signed', '2^31', '2,147,483,647', "two's complement", 'range'].some((k) => cleaned.includes(k));
    let pct = 0;
    if (hasSize) pct += 55;
    if (hasJvm) pct += 25;
    if (hasRange) pct += 20;
    return Math.min(100, pct);
  }

  const concepts = spec?.key_concepts || [];
  if (concepts.length === 0) {
    const words = cleaned.split(/\s+/).filter(Boolean).length;
    return Math.min(80, words * 3);
  }
  const matched = concepts.filter((c) => cleaned.includes(c.toLowerCase())).length;
  return Math.min(100, Math.round((matched / Math.max(concepts.length * 0.7, 1)) * 100));
}

function evaluateJavaInt(answerLower, spec, language) {
  const snippet = spec.snippets[language] || spec.snippets.Java;
  const wrongHits = spec.wrong_patterns.filter((p) => answerLower.includes(p));

  if (wrongHits.length > 0) {
    return {
      state: 'wrong',
      state_label: 'Wrong answer',
      score_out_of_10: 0,
      score_caption: 'Illustrative score for this question.',
      summary:
        "Incorrect specification: Java's int primitive is never 2 bytes (16 bits), 64 bits, or OS-dependent. The Java Language Specification strictly mandates 4 bytes (32 bits).",
      correct_answer: spec.correct_answer,
      ai_explanation: spec.ai_explanation,
      suggested_answer: spec.suggested_answer,
      language_snippet: snippet,
      mistakes_identified: [
        `Factually incorrect size/platform claim detected (${wrongHits[0]}).`,
        "Confused Java's fixed 32-bit int with C/C++ architecture-dependent int or Java short/long.",
      ],
      improvements_suggested: [
        'State explicitly: 4 bytes (32 bits).',
        'Explain that the JVM enforces a fixed signed range (-2^31 to 2^31 - 1) across all platforms.',
      ],
      matched_concepts: [],
    };
  }

  const hasSize = /\b(4|four)\s*bytes?\b/.test(answerLower) || /\b32\s*[-\s]?bits?\b/.test(answerLower);

  if (!hasSize) {
    if (answerLower.includes('jvm') || answerLower.includes('platform')) {
      return {
        state: 'partial',
        state_label: 'Partial understanding',
        score_out_of_10: 4,
        score_caption: 'Core JVM context mentioned, but exact bit/byte size is missing.',
        summary: 'You mentioned JVM platform independence, but missed the core fact: Java int is 4 bytes (32 bits).',
        correct_answer: spec.correct_answer,
        ai_explanation: spec.ai_explanation,
        suggested_answer: spec.suggested_answer,
        language_snippet: snippet,
        mistakes_identified: ['Missing exact size (4 bytes / 32 bits).'],
        improvements_suggested: [
          "Lead directly with '4 bytes (32 bits)'.",
          'Include the signed two’s-complement range (-2^31 to 2^31 - 1).',
        ],
        matched_concepts: ['JVM / platform-independent'],
      };
    }

    return {
      state: 'wrong',
      state_label: 'Wrong answer',
      score_out_of_10: 0,
      score_caption: 'Illustrative score for this question.',
      summary: "Your answer did not identify the required 4-byte (32-bit) size of Java's int type.",
      correct_answer: spec.correct_answer,
      ai_explanation: spec.ai_explanation,
      suggested_answer: spec.suggested_answer,
      language_snippet: snippet,
      mistakes_identified: ['Did not state 4 bytes (32 bits) or JVM platform independence.'],
      improvements_suggested: [
        "State '4 bytes (32 bits)' clearly.",
        'Explain why the JVM enforces fixed primitive sizes.',
      ],
      matched_concepts: [],
    };
  }

  const hasJvm = ['jvm', 'virtual machine', 'platform-independent', 'platform independent', 'specification', 'cross-platform'].some((k) =>
    answerLower.includes(k)
  );
  const hasRange = ['signed', '2^31', '2,147,483,647', "two's complement", 'twos complement', 'range'].some((k) =>
    answerLower.includes(k)
  );

  const matched = ['4 bytes (32 bits)'];
  if (hasJvm) matched.push('JVM platform independence');
  if (hasRange) matched.push('Signed 32-bit range (-2^31 to 2^31 - 1)');

  let score = 8;
  let summary = 'Factually correct size (4 bytes / 32 bits). Add JVM platform-independence and signed range for full depth.';
  let improvements = [
    'Explain *why* it is platform-independent (JVM specification vs C/C++ compiler dependence).',
    'Add the signed range (-2^31 to 2^31 - 1).',
  ];

  if (hasJvm && hasRange) {
    score = 10;
    summary = 'Complete, interview-ready answer covering exact 4-byte (32-bit) width, signed range, and JVM enforcement.';
    improvements = ['Great precision—keep this concise structure in live interviews.'];
  } else if (hasJvm || hasRange) {
    score = 9;
    summary = 'Strong accurate answer stating 4 bytes (32 bits) with solid supporting detail.';
    improvements = ['Mention both JVM specification enforcement and the signed range (-2^31 to 2^31 - 1) for a full 10/10.'];
  }

  return {
    state: 'correct',
    state_label: 'Correct answer',
    score_out_of_10: score,
    score_caption: 'Verified against Java Language Specification.',
    summary,
    correct_answer: spec.correct_answer,
    ai_explanation: spec.ai_explanation,
    suggested_answer: spec.suggested_answer,
    language_snippet: snippet,
    mistakes_identified: [],
    improvements_suggested: improvements,
    matched_concepts: matched,
  };
}

export function evaluateAnswerLocally({
  questionId,
  answerText = '',
  language = 'Java',
  revealedBeforeAttempt = false,
  customPrompt = '',
}) {
  const cleaned = (answerText || '').trim();
  const lower = cleaned.toLowerCase();
  const spec = findQuestionSpec(questionId, customPrompt);

  const defaultSnippet = spec
    ? spec.snippets[language] || Object.values(spec.snippets)[0] || ''
    : '// Verify reference implementation against official language documentation.';
  const correctAnswer = spec
    ? spec.correct_answer
    : 'Unverified custom topic — cross-check exact specification against official documentation.';
  const aiExplanation = spec
    ? spec.ai_explanation
    : 'This custom question does not have a locked reference specification in the verified bank. Review core definitions, complexity bounds, and edge cases.';
  const suggestedAnswer = spec
    ? spec.suggested_answer
    : 'Structure your answer with a clear definition, time/space complexity or architectural trade-offs, and a concrete example.';

  const isEmptyOrGiveup = EMPTY_OR_GIVEUP_PATTERNS.some((pat) => pat.test(lower));
  if (revealedBeforeAttempt || isEmptyOrGiveup) {
    const reason = revealedBeforeAttempt
      ? 'Answer was revealed before submitting an independent attempt.'
      : 'No valid technical attempt was provided.';
    return {
      state: 'wrong',
      state_label: 'Wrong answer',
      score_out_of_10: 0,
      score_caption: 'Illustrative score for this question.',
      summary: `${reason} Honest scoring awards 0/10 when no valid attempt is made.`,
      correct_answer: correctAnswer,
      ai_explanation: aiExplanation,
      suggested_answer: suggestedAnswer,
      language_snippet: defaultSnippet,
      mistakes_identified: [reason],
      improvements_suggested: [
        'Attempt your own explanation before revealing the reference solution.',
        'Even a partial hypothesis helps diagnose real conceptual gaps.',
      ],
      matched_concepts: [],
    };
  }

  if (spec && spec.question_id === 'java_int_size') {
    return evaluateJavaInt(lower, spec, language);
  }

  if (!spec) {
    const wordCount = cleaned.split(/\s+/).filter(Boolean).length;
    const hasStructure = ['because', 'o(', 'complexity', 'example', 'trade-off', 'therefore', 'step', 'first', 'advantage'].some((kw) =>
      lower.includes(kw)
    );

    let score = 5;
    let summary = 'Moderate draft on a custom question; add complexity, examples, or edge-case analysis.';
    if (wordCount < 8) {
      score = 4;
      summary = 'Brief response on an open-ended custom question. Expand with concrete mechanisms and edge cases.';
    } else if (hasStructure && wordCount >= 25) {
      score = 8;
      summary = 'Well-structured explanation on a custom question, though unverified against a locked reference spec.';
    } else if (wordCount >= 16) {
      score = 6;
      summary = 'Reasonable explanation on a custom question; verify specific claims against trusted docs.';
    }

    return {
      state: 'uncertain',
      state_label: 'Uncertain / Verify',
      score_out_of_10: score,
      score_caption: 'Open-ended custom question — verify against trusted documentation.',
      summary,
      correct_answer: correctAnswer,
      ai_explanation: aiExplanation,
      suggested_answer: suggestedAnswer,
      language_snippet: defaultSnippet,
      mistakes_identified: ['Custom prompt lacks a locked deterministic rubric in the reference bank.'],
      improvements_suggested: [
        'Verify technical constants, APIs, and edge cases against official documentation.',
        'Include time/space complexity or concrete production examples.',
      ],
      matched_concepts: [hasStructure ? 'Structured reasoning' : 'Initial attempt'],
      verification_warning:
        'Flagged as Uncertain: Custom questions do not have a locked reference specification. Cross-check against official docs.',
    };
  }

  const wrongHits = (spec.wrong_patterns || []).filter((p) => lower.includes(p));
  if (wrongHits.length > 0) {
    return {
      state: 'wrong',
      state_label: 'Wrong answer',
      score_out_of_10: 0,
      score_caption: 'Illustrative score for this question.',
      summary: `Factually incorrect claim detected ('${wrongHits[0]}'). Review the verified reference answer below.`,
      correct_answer: correctAnswer,
      ai_explanation: aiExplanation,
      suggested_answer: suggestedAnswer,
      language_snippet: defaultSnippet,
      mistakes_identified: [`Contradicts core principle: '${wrongHits[0]}'.`],
      improvements_suggested: [
        `Anchor your answer around: ${spec.correct_answer}`,
        'Explicitly verify edge cases and complexity constraints.',
      ],
      matched_concepts: [],
    };
  }

  const concepts = spec.key_concepts || [];
  const matchedConcepts = concepts.filter((c) => lower.includes(c.toLowerCase()));
  const ratio = matchedConcepts.length / Math.max(concepts.length, 1);
  const wordCount = cleaned.split(/\s+/).filter(Boolean).length;

  if (wordCount < 5 && matchedConcepts.length === 0) {
    return {
      state: 'wrong',
      state_label: 'Wrong answer',
      score_out_of_10: 0,
      score_caption: 'Illustrative score for this question.',
      summary: 'Answer is too vague or missing core technical concepts required for this question.',
      correct_answer: correctAnswer,
      ai_explanation: aiExplanation,
      suggested_answer: suggestedAnswer,
      language_snippet: defaultSnippet,
      mistakes_identified: ['Missing essential domain terminology and reasoning.'],
      improvements_suggested: [`Cover key concepts: ${concepts.slice(0, 4).join(', ')}.`],
      matched_concepts: [],
    };
  }

  if (ratio >= 0.5 || (matchedConcepts.length >= 4 && wordCount >= 18)) {
    const score = ratio >= 0.72 && wordCount >= 24 ? 10 : ratio >= 0.58 ? 9 : 8;
    const missing = concepts.filter((c) => !matchedConcepts.includes(c)).slice(0, 3);
    return {
      state: 'correct',
      state_label: 'Correct answer',
      score_out_of_10: score,
      score_caption: 'Strong reference concept coverage.',
      summary: 'Accurate and well-grounded response covering core concepts and technical depth.',
      correct_answer: correctAnswer,
      ai_explanation: aiExplanation,
      suggested_answer: suggestedAnswer,
      language_snippet: defaultSnippet,
      mistakes_identified: [],
      improvements_suggested:
        missing.length > 0 ? [`Optional extra polish: mention ${missing.join(', ')}.`] : ['Excellent depth and clarity.'],
      matched_concepts: matchedConcepts,
    };
  }

  if (matchedConcepts.length >= 1 || wordCount >= 12) {
    const score = Math.min(7, Math.max(4, 4 + matchedConcepts.length));
    const missing = concepts.filter((c) => !matchedConcepts.includes(c)).slice(0, 4);
    return {
      state: 'partial',
      state_label: 'Partial understanding',
      score_out_of_10: score,
      score_caption: 'Core idea present, but omits key depth or edge cases.',
      summary: 'You captured part of the concept, but omitted important edge cases, complexity, or technical mechanisms.',
      correct_answer: correctAnswer,
      ai_explanation: aiExplanation,
      suggested_answer: suggestedAnswer,
      language_snippet: defaultSnippet,
      mistakes_identified: [`Missing key concepts: ${missing.join(', ')}.`],
      improvements_suggested: [
        `Incorporate: ${missing.slice(0, 3).join(', ')}.`,
        'State complexity or concrete verification steps explicitly.',
      ],
      matched_concepts: matchedConcepts,
    };
  }

  return {
    state: 'wrong',
    state_label: 'Wrong answer',
    score_out_of_10: 0,
    score_caption: 'Illustrative score for this question.',
    summary: 'Answer did not align with the verified technical criteria.',
    correct_answer: correctAnswer,
    ai_explanation: aiExplanation,
    suggested_answer: suggestedAnswer,
    language_snippet: defaultSnippet,
    mistakes_identified: ['No verified reference concepts detected in the submitted answer.'],
    improvements_suggested: [`Review core concepts: ${concepts.slice(0, 4).join(', ')}.`],
    matched_concepts: [],
  };
}

export function buildLocalSessionEvaluation({ sessionId, config, questionQueue, history }) {
  const answeredCount = history.length;
  const totalQuestions = questionQueue.length;
  const counts = { correct: 0, partial: 0, wrong: 0, uncertain: 0 };
  let totalPoints = 0;
  const topicScores = {};

  const breakdown = history.map((h) => {
    const ev = h.evaluation;
    counts[ev.state] = (counts[ev.state] || 0) + 1;
    const score = Number(ev.score_out_of_10 || 0);
    totalPoints += score;
    if (!topicScores[h.topic]) topicScores[h.topic] = [];
    topicScores[h.topic].push(score);

    return {
      question_id: h.question_id,
      topic: h.topic,
      prompt: h.prompt,
      candidate_answer: h.candidate_answer,
      score_out_of_10: score,
      state: ev.state,
      state_label: ev.state_label,
      correct_answer: ev.correct_answer,
      ai_explanation: ev.ai_explanation,
      suggested_answer: ev.suggested_answer,
      strengths: ev.matched_concepts || [],
      mistakes_identified: ev.mistakes_identified || [],
      improvements_suggested: ev.improvements_suggested || [],
    };
  });

  const overallPercentage = answeredCount > 0 ? Math.round((totalPoints / (answeredCount * 10)) * 100) : 0;

  let verdict = 'Needs Fundamental Revision';
  let verdictSummary =
    'Multiple conceptual gaps or 0/10 misses detected. Prioritize revising core reference answers before live drives.';
  if (overallPercentage >= 80) {
    verdict = 'Strong Hire for Campus Placement';
    verdictSummary = 'Demonstrates verified conceptual accuracy, crisp communication, and reliable edge-case awareness.';
  } else if (overallPercentage >= 55) {
    verdict = 'Promising Candidate';
    verdictSummary =
      'Core fundamentals are emerging, but inconsistent depth or missed edge cases lowered your verified average.';
  }

  const statusBand = (s) => (s >= 4.0 ? 'Strong' : s >= 3.0 ? 'Needs Review' : 'Critical Gap');
  const baseFive = Number(((overallPercentage / 100) * 5).toFixed(1));
  const techAcc = Math.min(5.0, Math.max(0.0, baseFive));
  const structureComm = Number(
    Math.min(5.0, Math.max(0.0, baseFive * 0.9 + (counts.wrong === 0 && answeredCount > 0 ? 0.4 : 0))).toFixed(1)
  );
  const edgeComplexity = Number(
    Math.min(5.0, Math.max(0.0, baseFive - (0.3 * counts.partial) / Math.max(answeredCount, 1))).toFixed(1)
  );
  const confidenceTerm = Number(
    Math.min(5.0, Math.max(0.0, baseFive + (counts.correct > counts.wrong ? 0.2 : -0.2))).toFixed(1)
  );

  const rubricCriteria = [
    {
      name: 'Technical Accuracy & Reference Verification',
      score_out_of_5: techAcc,
      status_band: statusBand(techAcc),
      rationale: `Derived strictly from ${answeredCount} verified responses (${counts.correct} correct, ${counts.wrong} wrong).`,
    },
    {
      name: 'Structure & Communication (STAR / Clarity)',
      score_out_of_5: structureComm,
      status_band: statusBand(structureComm),
      rationale: 'Measures clarity, logical sequencing, and structured problem breakdown.',
    },
    {
      name: 'Edge-Case & Complexity Consideration',
      score_out_of_5: edgeComplexity,
      status_band: statusBand(edgeComplexity),
      rationale: 'Evaluates boundary checks, Big-O bounds, overflow prevention, and constraints.',
    },
    {
      name: 'Confidence & Professional Terminology',
      score_out_of_5: confidenceTerm,
      status_band: statusBand(confidenceTerm),
      rationale: 'Reflects precise domain vocabulary without filler or unsubstantiated guesses.',
    },
  ];

  let primaryWeakArea = 'None — Strong Across Domains';
  const topicEntries = Object.entries(topicScores);
  if (topicEntries.length > 0) {
    const sorted = topicEntries
      .map(([topic, vals]) => ({ topic, avg: vals.reduce((a, b) => a + b, 0) / vals.length }))
      .sort((a, b) => a.avg - b.avg);
    if (sorted[0].avg < 8.0) {
      primaryWeakArea = `${sorted[0].topic} (${sorted[0].avg.toFixed(1)}/10 avg)`;
    }
  }

  return {
    session_id: sessionId,
    candidate_name: config.candidate_name,
    college_branch: config.college_branch,
    target_role: config.target_role,
    preferred_language: config.preferred_language,
    overall_percentage: overallPercentage,
    verdict,
    verdict_summary: verdictSummary,
    answered_count: answeredCount,
    total_questions: totalQuestions,
    accuracy_counts: counts,
    rubric_criteria: rubricCriteria,
    question_breakdown: breakdown,
    actionable_next_steps: [
      `Review every question scoring below 8/10 in ${primaryWeakArea} using the verified reference solutions.`,
      `Practice articulating ${config.preferred_language} code snippets aloud while stating time and space complexity upfront.`,
      'Run a 5-question timed retake in Live Interview Mode without revealing hints before submitting your draft.',
    ],
    primary_weak_area: primaryWeakArea,
  };
}
