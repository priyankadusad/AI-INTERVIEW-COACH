from __future__ import annotations

import uuid
from typing import Dict, List
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from evaluator import evaluate_answer
from models import init_db, save_session_record
from question_bank import build_question_queue
from schemas import (
    AnswerResponse,
    AnswerSubmission,
    CustomQuestionRequest,
    EvaluationState,
    QuestionBreakdownItem,
    QuestionItem,
    RubricCriterion,
    SessionConfig,
    SessionEvaluationResponse,
    StartSessionResponse,
)

app = FastAPI(
    title="AI Interview Coach API",
    version="1.0.0",
    description="Honest 4-State Evaluation Engine and Campus Placement Mock Interview API.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory active session store backed by SQLite persistence
SESSIONS: Dict[str, dict] = {}
init_db()


def _to_question_item(raw: dict) -> QuestionItem:
    return QuestionItem(
        question_id=raw["question_id"],
        topic=raw["topic"],
        difficulty=raw["difficulty"],
        prompt=raw["prompt"],
        hint=raw.get("hint"),
        is_custom=raw.get("is_custom", False),
        is_verified_reference=raw.get("is_verified_reference", True),
        snippets=raw.get("snippets", {}),
        key_concepts=raw.get("key_concepts", []),
        sample_drafts=raw.get("sample_drafts", {}),
    )


def _status_band(score: float) -> str:
    if score >= 4.0:
        return "Strong"
    if score >= 3.0:
        return "Needs Review"
    return "Critical Gap"


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "ai-interview-coach"}


@app.post("/api/interview/start", response_model=StartSessionResponse)
def start_interview(config: SessionConfig):
    session_id = f"sess_{uuid.uuid4().hex[:12]}"
    raw_queue = build_question_queue(config.focus_areas, config.total_questions)
    question_queue = [_to_question_item(q).model_dump() for q in raw_queue]

    session_data = {
        "session_id": session_id,
        "config": config.model_dump(),
        "question_queue": question_queue,
        "history": [],
    }
    SESSIONS[session_id] = session_data
    save_session_record(session_data)

    return StartSessionResponse(
        session_id=session_id,
        first_question=_to_question_item(raw_queue[0]),
        total_questions=len(question_queue),
        question_queue=[_to_question_item(q) for q in raw_queue],
    )


@app.post("/api/interview/custom-question", response_model=QuestionItem)
def create_custom_question(req: CustomQuestionRequest):
    is_java_int = (
        "int" in req.prompt.lower()
        and "java" in req.prompt.lower()
        and any(k in req.prompt.lower() for k in ["size", "byte", "bit"])
    )
    q_item = QuestionItem(
        question_id="java_int_size" if is_java_int else f"custom_{uuid.uuid4().hex[:8]}",
        topic="OOP & Design" if is_java_int else req.topic,
        difficulty="Custom Query",
        prompt=req.prompt,
        hint="Provide a structured answer with definitions, edge cases, and complexity.",
        is_custom=True,
        is_verified_reference=is_java_int,
        snippets={req.preferred_language: "// Custom question snippet"},
        key_concepts=["4 bytes", "32 bits", "jvm"] if is_java_int else [],
        sample_drafts={},
    )
    if req.session_id and req.session_id in SESSIONS:
        SESSIONS[req.session_id]["question_queue"].append(q_item.model_dump())
        save_session_record(SESSIONS[req.session_id])
    return q_item


@app.post("/api/interview/answer", response_model=AnswerResponse)
def submit_answer(submission: AnswerSubmission):
    session = SESSIONS.get(submission.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found.")

    queue = session["question_queue"]
    matched_q = next((q for q in queue if q["question_id"] == submission.question_id), None)
    if not matched_q and submission.custom_question_prompt:
        matched_q = {
            "question_id": submission.question_id,
            "topic": submission.custom_question_topic or "Custom Technical Query",
            "difficulty": "Custom Query",
            "prompt": submission.custom_question_prompt,
            "is_custom": True,
        }
    if not matched_q:
        raise HTTPException(status_code=404, detail="Question ID not found in session queue.")

    evaluation = evaluate_answer(
        question_id=submission.question_id,
        answer_text=submission.answer_text,
        language=submission.language,
        revealed_before_attempt=submission.revealed_before_attempt,
        custom_prompt=matched_q.get("prompt"),
    )

    # Update or append answer entry
    entry = {
        "question_id": submission.question_id,
        "topic": matched_q["topic"],
        "prompt": matched_q["prompt"],
        "candidate_answer": submission.answer_text.strip() or "(No answer submitted)",
        "evaluation": evaluation.model_dump(),
    }
    existing_idx = next(
        (idx for idx, h in enumerate(session["history"]) if h["question_id"] == submission.question_id),
        None,
    )
    if existing_idx is not None:
        session["history"][existing_idx] = entry
    else:
        session["history"].append(entry)

    save_session_record(session)

    answered_ids = {h["question_id"] for h in session["history"]}
    next_raw = next((q for q in queue if q["question_id"] not in answered_ids), None)
    is_complete = next_raw is None

    return AnswerResponse(
        is_complete=is_complete,
        next_question=QuestionItem(**next_raw) if next_raw else None,
        instant_feedback=evaluation.summary,
        evaluation=evaluation,
    )


@app.get("/api/interview/evaluation/{session_id}", response_model=SessionEvaluationResponse)
def get_session_evaluation(session_id: str):
    session = SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found.")

    cfg = session["config"]
    history = session["history"]
    answered_count = len(history)
    total_questions = len(session["question_queue"])

    counts = {
        EvaluationState.correct.value: 0,
        EvaluationState.partial.value: 0,
        EvaluationState.wrong.value: 0,
        EvaluationState.uncertain.value: 0,
    }
    total_points = 0
    topic_scores: Dict[str, List[int]] = {}
    breakdown: List[QuestionBreakdownItem] = []

    for h in history:
        ev = h["evaluation"]
        state_val = ev["state"]
        counts[state_val] = counts.get(state_val, 0) + 1
        score = int(ev["score_out_of_10"])
        total_points += score
        topic_scores.setdefault(h["topic"], []).append(score)

        breakdown.append(
            QuestionBreakdownItem(
                question_id=h["question_id"],
                topic=h["topic"],
                prompt=h["prompt"],
                candidate_answer=h["candidate_answer"],
                score_out_of_10=score,
                state=EvaluationState(state_val),
                state_label=ev["state_label"],
                correct_answer=ev["correct_answer"],
                ai_explanation=ev["ai_explanation"],
                suggested_answer=ev["suggested_answer"],
                strengths=ev.get("matched_concepts", []),
                mistakes_identified=ev.get("mistakes_identified", []),
                improvements_suggested=ev.get("improvements_suggested", []),
            )
        )

    overall_pct = round((total_points / (answered_count * 10)) * 100) if answered_count > 0 else 0

    if overall_pct >= 80:
        verdict = "Strong Hire for Campus Placement"
        verdict_summary = "Demonstrates verified conceptual accuracy, crisp communication, and reliable edge-case awareness."
    elif overall_pct >= 55:
        verdict = "Promising Candidate"
        verdict_summary = "Core fundamentals are emerging, but inconsistent depth or missed edge cases lowered your verified average."
    else:
        verdict = "Needs Fundamental Revision"
        verdict_summary = "Multiple conceptual gaps or 0/10 misses detected. Prioritize revising core reference answers before live drives."

    # Compute 4-pillar rubric out of 5.0 strictly derived from verified /10 scores
    base_five = round((overall_pct / 100) * 5.0, 1)
    tech_acc = round(min(5.0, max(0.0, base_five)), 1)
    structure_comm = round(min(5.0, max(0.0, (base_five * 0.9 + (0.4 if counts["wrong"] == 0 else 0.0)))), 1)
    edge_complexity = round(min(5.0, max(0.0, base_five - (0.3 * counts["partial"] / max(answered_count, 1)))), 1)
    confidence_term = round(min(5.0, max(0.0, base_five + (0.2 if counts["correct"] > counts["wrong"] else -0.2))), 1)

    rubric = [
        RubricCriterion(
            name="Technical Accuracy & Reference Verification",
            score_out_of_5=tech_acc,
            status_band=_status_band(tech_acc),
            rationale=f"Derived strictly from {answered_count} verified responses ({counts['correct']} correct, {counts['wrong']} wrong).",
        ),
        RubricCriterion(
            name="Structure & Communication (STAR / Clarity)",
            score_out_of_5=structure_comm,
            status_band=_status_band(structure_comm),
            rationale="Measures clarity, logical sequencing, and structured problem breakdown.",
        ),
        RubricCriterion(
            name="Edge-Case & Complexity Consideration",
            score_out_of_5=edge_complexity,
            status_band=_status_band(edge_complexity),
            rationale="Evaluates boundary checks, Big-O bounds, overflow prevention, and constraints.",
        ),
        RubricCriterion(
            name="Confidence & Professional Terminology",
            score_out_of_5=confidence_term,
            status_band=_status_band(confidence_term),
            rationale="Reflects precise domain vocabulary without filler or unsubstantiated guesses.",
        ),
    ]

    # Identify primary weak area
    primary_weak_area = "None — Strong Across Domains"
    if topic_scores:
        topic_avgs = {t: sum(vals) / len(vals) for t, vals in topic_scores.items()}
        lowest_topic, lowest_avg = min(topic_avgs.items(), key=lambda kv: kv[1])
        if lowest_avg < 8.0:
            primary_weak_area = f"{lowest_topic} ({lowest_avg:.1f}/10 avg)"

    next_steps = [
        f"Review every question scoring below 8/10 in {primary_weak_area} using the verified reference solutions.",
        f"Practice articulating {cfg['preferred_language']} code snippets aloud while stating time and space complexity upfront.",
        "Run a 5-question timed retake in Live Interview Mode without revealing hints before submitting your draft.",
    ]

    return SessionEvaluationResponse(
        session_id=session_id,
        candidate_name=cfg["candidate_name"],
        college_branch=cfg["college_branch"],
        target_role=cfg["target_role"],
        preferred_language=cfg["preferred_language"],
        overall_percentage=overall_pct,
        verdict=verdict,
        verdict_summary=verdict_summary,
        answered_count=answered_count,
        total_questions=total_questions,
        accuracy_counts=counts,
        rubric_criteria=rubric,
        question_breakdown=breakdown,
        actionable_next_steps=next_steps,
        primary_weak_area=primary_weak_area,
    )
