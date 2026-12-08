from __future__ import annotations

from enum import Enum
from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class EvaluationState(str, Enum):
    correct = "correct"
    partial = "partial"
    wrong = "wrong"
    uncertain = "uncertain"


class SessionConfig(BaseModel):
    candidate_name: str = Field(..., min_length=1, max_length=120)
    college_branch: str = Field(..., min_length=1, max_length=160)
    target_role: str = Field(default="SDE-1 / Full Stack")
    focus_areas: List[str] = Field(..., min_length=1)
    preferred_language: str = Field(default="Java")
    interview_mode: str = Field(default="Standard Interactive Mode")
    difficulty: str = Field(default="Entry-level Campus")
    total_questions: int = Field(default=5, ge=1, le=20)
    resume_snippet: Optional[str] = Field(default="")


class AnswerSubmission(BaseModel):
    session_id: str
    question_id: str
    answer_text: str = Field(default="")
    language: str = Field(default="Java")
    revealed_before_attempt: bool = Field(default=False)
    custom_question_prompt: Optional[str] = Field(default=None)
    custom_question_topic: Optional[str] = Field(default=None)


class QuestionItem(BaseModel):
    question_id: str
    topic: str
    difficulty: str
    prompt: str
    hint: Optional[str] = None
    is_custom: bool = False
    is_verified_reference: bool = True
    snippets: Dict[str, str] = Field(default_factory=dict)
    key_concepts: List[str] = Field(default_factory=list)
    sample_drafts: Dict[str, str] = Field(default_factory=dict)


class EvaluationDetail(BaseModel):
    state: EvaluationState
    state_label: str
    score_out_of_10: int = Field(..., ge=0, le=10)
    score_caption: str
    summary: str
    correct_answer: str
    ai_explanation: str
    suggested_answer: str
    language_snippet: str
    mistakes_identified: List[str] = Field(default_factory=list)
    improvements_suggested: List[str] = Field(default_factory=list)
    matched_concepts: List[str] = Field(default_factory=list)
    verification_warning: Optional[str] = None


class StartSessionResponse(BaseModel):
    session_id: str
    first_question: QuestionItem
    total_questions: int
    question_queue: List[QuestionItem] = Field(default_factory=list)


class AnswerResponse(BaseModel):
    is_complete: bool
    next_question: Optional[QuestionItem] = None
    instant_feedback: str
    evaluation: EvaluationDetail


class RubricCriterion(BaseModel):
    name: str
    score_out_of_5: float
    status_band: str
    rationale: str


class QuestionBreakdownItem(BaseModel):
    question_id: str
    topic: str
    prompt: str
    candidate_answer: str
    score_out_of_10: int
    state: EvaluationState
    state_label: str
    correct_answer: str
    ai_explanation: str
    suggested_answer: str
    strengths: List[str]
    mistakes_identified: List[str]
    improvements_suggested: List[str]


class SessionEvaluationResponse(BaseModel):
    session_id: str
    candidate_name: str
    college_branch: str
    target_role: str
    preferred_language: str
    overall_percentage: int
    verdict: str
    verdict_summary: str
    answered_count: int
    total_questions: int
    accuracy_counts: Dict[str, int]
    rubric_criteria: List[RubricCriterion]
    question_breakdown: List[QuestionBreakdownItem]
    actionable_next_steps: List[str]
    primary_weak_area: str


class CustomQuestionRequest(BaseModel):
    session_id: Optional[str] = None
    prompt: str = Field(..., min_length=3)
    preferred_language: str = Field(default="Java")
    topic: str = Field(default="Custom Technical Query")
