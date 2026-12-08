from __future__ import annotations

import re
from typing import Dict, List, Optional, Tuple
from question_bank import QUESTION_BANK
from schemas import EvaluationDetail, EvaluationState


EMPTY_OR_GIVEUP_PATTERNS = [
    r"^\s*$",
    r"^\s*(i\s+don'?t\s+know|idk|no\s+idea|not\s+sure|skip|pass|none|n/a)\s*[.!?]*\s*$",
]


def _find_question_spec(question_id: str, custom_prompt: Optional[str] = None) -> Optional[dict]:
    base_id = question_id.split("__r")[0]
    for item in QUESTION_BANK:
        if item["question_id"] == base_id:
            return item
    if custom_prompt:
        lower = custom_prompt.lower()
        if "int" in lower and "java" in lower and ("size" in lower or "byte" in lower or "bit" in lower):
            return QUESTION_BANK[0]
    return None


def _evaluate_java_int(answer_lower: str, spec: dict, language: str) -> EvaluationDetail:
    snippet = spec["snippets"].get(language) or spec["snippets"]["Java"]

    # Strict anti-inflation wrong answers
    wrong_hits = [p for p in spec["wrong_patterns"] if p in answer_lower]
    if wrong_hits:
        return EvaluationDetail(
            state=EvaluationState.wrong,
            state_label="Wrong answer",
            score_out_of_10=0,
            score_caption="Illustrative score for this question.",
            summary=(
                "Incorrect specification: Java's int primitive is never 2 bytes (16 bits), 64 bits, or OS-dependent. "
                "The Java Language Specification strictly mandates 4 bytes (32 bits)."
            ),
            correct_answer=spec["correct_answer"],
            ai_explanation=spec["ai_explanation"],
            suggested_answer=spec["suggested_answer"],
            language_snippet=snippet,
            mistakes_identified=[
                f"Factually incorrect size/platform claim detected ({wrong_hits[0]}).",
                "Confused Java's fixed 32-bit int with C/C++ architecture-dependent int or Java short/long.",
            ],
            improvements_suggested=[
                "State explicitly: 4 bytes (32 bits).",
                "Explain that the JVM enforces a fixed signed range (-2^31 to 2^31 - 1) across all platforms.",
            ],
            matched_concepts=[],
        )

    has_size = bool(
        re.search(r"\b(4|four)\s*bytes?\b", answer_lower)
        or re.search(r"\b32\s*[-\s]?bits?\b", answer_lower)
    )

    if not has_size:
        # Check if they talked vaguely about JVM without stating the size
        if "jvm" in answer_lower or "platform" in answer_lower:
            return EvaluationDetail(
                state=EvaluationState.partial,
                state_label="Partial understanding",
                score_out_of_10=4,
                score_caption="Core JVM context mentioned, but exact bit/byte size is missing.",
                summary="You mentioned JVM platform independence, but missed the core fact: Java int is 4 bytes (32 bits).",
                correct_answer=spec["correct_answer"],
                ai_explanation=spec["ai_explanation"],
                suggested_answer=spec["suggested_answer"],
                language_snippet=snippet,
                mistakes_identified=["Missing exact size (4 bytes / 32 bits)."],
                improvements_suggested=[
                    "Lead directly with '4 bytes (32 bits)'.",
                    "Include the signed two's-complement range (-2^31 to 2^31 - 1).",
                ],
                matched_concepts=["JVM / platform-independent"],
            )
        return EvaluationDetail(
            state=EvaluationState.wrong,
            state_label="Wrong answer",
            score_out_of_10=0,
            score_caption="Illustrative score for this question.",
            summary="Your answer did not identify the required 4-byte (32-bit) size of Java's int type.",
            correct_answer=spec["correct_answer"],
            ai_explanation=spec["ai_explanation"],
            suggested_answer=spec["suggested_answer"],
            language_snippet=snippet,
            mistakes_identified=["Did not state 4 bytes (32 bits) or JVM platform independence."],
            improvements_suggested=[
                "State '4 bytes (32 bits)' clearly.",
                "Explain why the JVM enforces fixed primitive sizes.",
            ],
            matched_concepts=[],
        )

    has_jvm_or_platform = any(
        k in answer_lower for k in ["jvm", "virtual machine", "platform-independent", "platform independent", "specification", "cross-platform"]
    )
    has_range_or_signed = any(
        k in answer_lower for k in ["signed", "2^31", "2,147,483,647", "two's complement", "twos complement", "range"]
    )

    matched = ["4 bytes (32 bits)"]
    if has_jvm_or_platform:
        matched.append("JVM platform independence")
    if has_range_or_signed:
        matched.append("Signed 32-bit range (-2^31 to 2^31 - 1)")

    if has_jvm_or_platform and has_range_or_signed:
        score = 10
        summary = "Complete, interview-ready answer covering exact 4-byte (32-bit) width, signed range, and JVM enforcement."
        improvements = ["Great precision—keep this concise structure in live interviews."]
    elif has_jvm_or_platform or has_range_or_signed:
        score = 9
        summary = "Strong accurate answer stating 4 bytes (32 bits) with solid supporting detail."
        improvements = [
            "Mention both JVM specification enforcement and the signed range (-2^31 to 2^31 - 1) for a full 10/10."
        ]
    else:
        score = 8
        summary = "Factually correct size (4 bytes / 32 bits). Add JVM platform-independence and signed range for full depth."
        improvements = [
            "Explain *why* it is platform-independent (JVM specification vs C/C++ compiler dependence).",
            "Add the signed range (-2^31 to 2^31 - 1).",
        ]

    return EvaluationDetail(
        state=EvaluationState.correct,
        state_label="Correct answer",
        score_out_of_10=score,
        score_caption="Verified against Java Language Specification.",
        summary=summary,
        correct_answer=spec["correct_answer"],
        ai_explanation=spec["ai_explanation"],
        suggested_answer=spec["suggested_answer"],
        language_snippet=snippet,
        mistakes_identified=[],
        improvements_suggested=improvements,
        matched_concepts=matched,
    )


def evaluate_answer(
    question_id: str,
    answer_text: str,
    language: str = "Java",
    revealed_before_attempt: bool = False,
    custom_prompt: Optional[str] = None,
) -> EvaluationDetail:
    cleaned = (answer_text or "").strip()
    lower = cleaned.lower()
    spec = _find_question_spec(question_id, custom_prompt)

    default_snippet = (
        spec["snippets"].get(language) or next(iter(spec["snippets"].values()), "")
        if spec
        else "// Verify reference implementation against official language documentation."
    )
    correct_answer = (
        spec["correct_answer"]
        if spec
        else "Unverified custom topic — cross-check exact specification against official documentation."
    )
    ai_explanation = (
        spec["ai_explanation"]
        if spec
        else "This custom question does not have a locked reference specification in the verified bank. Review core definitions, complexity bounds, and edge cases."
    )
    suggested_answer = (
        spec["suggested_answer"]
        if spec
        else "Structure your answer with a clear definition, time/space complexity or architectural trade-offs, and a concrete example."
    )

    # Rule 1: Revealed before attempting OR empty / "I don't know" => strictly 0/10 Wrong
    is_empty_or_giveup = any(re.match(pat, lower) for pat in EMPTY_OR_GIVEUP_PATTERNS)
    if revealed_before_attempt or is_empty_or_giveup:
        reason = (
            "Answer was revealed before submitting an independent attempt."
            if revealed_before_attempt
            else "No valid technical attempt was provided."
        )
        return EvaluationDetail(
            state=EvaluationState.wrong,
            state_label="Wrong answer",
            score_out_of_10=0,
            score_caption="Illustrative score for this question.",
            summary=f"{reason} Honest scoring awards 0/10 when no valid attempt is made.",
            correct_answer=correct_answer,
            ai_explanation=ai_explanation,
            suggested_answer=suggested_answer,
            language_snippet=default_snippet,
            mistakes_identified=[reason],
            improvements_suggested=[
                "Attempt your own explanation before revealing the reference solution.",
                "Even a partial hypothesis helps diagnose real conceptual gaps.",
            ],
            matched_concepts=[],
        )

    # Rule 2: Special benchmark rule for Java int
    if spec and spec["question_id"] == "java_int_size":
        return _evaluate_java_int(lower, spec, language)

    # Rule 3: Custom / open-ended question without locked reference spec => uncertain (4-8/10)
    if spec is None:
        word_count = len(cleaned.split())
        has_structure = any(
            kw in lower
            for kw in ["because", "o(", "complexity", "example", "trade-off", "therefore", "step", "first", "advantage"]
        )
        if word_count < 8:
            score = 4
            summary = "Brief response on an open-ended custom question. Expand with concrete mechanisms and edge cases."
        elif has_structure and word_count >= 25:
            score = 8
            summary = "Well-structured explanation on a custom question, though unverified against a locked reference spec."
        elif word_count >= 16:
            score = 6
            summary = "Reasonable explanation on a custom question; verify specific claims against trusted docs."
        else:
            score = 5
            summary = "Moderate draft on a custom question; add complexity, examples, or edge-case analysis."

        return EvaluationDetail(
            state=EvaluationState.uncertain,
            state_label="Uncertain / Verify",
            score_out_of_10=score,
            score_caption="Open-ended custom question — verify against trusted documentation.",
            summary=summary,
            correct_answer=correct_answer,
            ai_explanation=ai_explanation,
            suggested_answer=suggested_answer,
            language_snippet=default_snippet,
            mistakes_identified=["Custom prompt lacks a locked deterministic rubric in the reference bank."],
            improvements_suggested=[
                "Verify technical constants, APIs, and edge cases against official documentation.",
                "Include time/space complexity or concrete production examples.",
            ],
            matched_concepts=["Structured reasoning" if has_structure else "Initial attempt"],
            verification_warning="Flagged as Uncertain: Custom questions do not have a locked reference specification. Cross-check against official docs.",
        )

    # Rule 4: Standard verified reference bank evaluation
    wrong_hits = [p for p in spec.get("wrong_patterns", []) if p in lower]
    if wrong_hits:
        return EvaluationDetail(
            state=EvaluationState.wrong,
            state_label="Wrong answer",
            score_out_of_10=0,
            score_caption="Illustrative score for this question.",
            summary=f"Factually incorrect claim detected ('{wrong_hits[0]}'). Review the verified reference answer below.",
            correct_answer=correct_answer,
            ai_explanation=ai_explanation,
            suggested_answer=suggested_answer,
            language_snippet=default_snippet,
            mistakes_identified=[f"Contradicts core principle: '{wrong_hits[0]}'."],
            improvements_suggested=[
                f"Anchor your answer around: {spec['correct_answer']}",
                "Explicitly verify edge cases and complexity constraints.",
            ],
            matched_concepts=[],
        )

    concepts = spec.get("key_concepts", [])
    matched_concepts = [c for c in concepts if c in lower]
    ratio = len(matched_concepts) / max(len(concepts), 1)
    word_count = len(cleaned.split())

    if word_count < 5 and len(matched_concepts) == 0:
        return EvaluationDetail(
            state=EvaluationState.wrong,
            state_label="Wrong answer",
            score_out_of_10=0,
            score_caption="Illustrative score for this question.",
            summary="Answer is too vague or missing core technical concepts required for this question.",
            correct_answer=correct_answer,
            ai_explanation=ai_explanation,
            suggested_answer=suggested_answer,
            language_snippet=default_snippet,
            mistakes_identified=["Missing essential domain terminology and reasoning."],
            improvements_suggested=[
                f"Cover key concepts: {', '.join(concepts[:4])}.",
            ],
            matched_concepts=[],
        )

    if ratio >= 0.5 or (len(matched_concepts) >= 4 and word_count >= 18):
        score = 10 if ratio >= 0.72 and word_count >= 24 else (9 if ratio >= 0.58 else 8)
        missing = [c for c in concepts if c not in matched_concepts][:3]
        return EvaluationDetail(
            state=EvaluationState.correct,
            state_label="Correct answer",
            score_out_of_10=score,
            score_caption="Strong reference concept coverage.",
            summary="Accurate and well-grounded response covering core concepts and technical depth.",
            correct_answer=correct_answer,
            ai_explanation=ai_explanation,
            suggested_answer=suggested_answer,
            language_snippet=default_snippet,
            mistakes_identified=[],
            improvements_suggested=(
                [f"Optional extra polish: mention {', '.join(missing)}."]
                if missing
                else ["Excellent depth and clarity."]
            ),
            matched_concepts=matched_concepts,
        )

    if len(matched_concepts) >= 1 or word_count >= 12:
        score = min(7, max(4, 4 + len(matched_concepts)))
        missing = [c for c in concepts if c not in matched_concepts][:4]
        return EvaluationDetail(
            state=EvaluationState.partial,
            state_label="Partial understanding",
            score_out_of_10=score,
            score_caption="Core idea present, but omits key depth or edge cases.",
            summary="You captured part of the concept, but omitted important edge cases, complexity, or technical mechanisms.",
            correct_answer=correct_answer,
            ai_explanation=ai_explanation,
            suggested_answer=suggested_answer,
            language_snippet=default_snippet,
            mistakes_identified=[f"Missing key concepts: {', '.join(missing)}."],
            improvements_suggested=[
                f"Incorporate: {', '.join(missing[:3])}.",
                "State complexity or concrete verification steps explicitly.",
            ],
            matched_concepts=matched_concepts,
        )

    return EvaluationDetail(
        state=EvaluationState.wrong,
        state_label="Wrong answer",
        score_out_of_10=0,
        score_caption="Illustrative score for this question.",
        summary="Answer did not align with the verified technical criteria.",
        correct_answer=correct_answer,
        ai_explanation=ai_explanation,
        suggested_answer=suggested_answer,
        language_snippet=default_snippet,
        mistakes_identified=["No verified reference concepts detected in the submitted answer."],
        improvements_suggested=[f"Review core concepts: {', '.join(concepts[:4])}."],
        matched_concepts=[],
    )
