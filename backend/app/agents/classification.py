"""
Compliance Classification Agent.

Implements the structured input/output contract described as "Template B" in the
research proposal (Section 10.8): given a learning-outcome statement and a set of
candidate accreditation descriptors, produce a tri-label alignment classification
(aligned | partially_aligned | not_aligned), a confidence score, and the id of the
descriptor the outcome was actually matched against.

Research context (Section 10.4-10.6): the proposal specifies this classification
step as the job of a *separate*, fine-tuned encoder-only transformer (DeBERTa-v3),
architecturally distinct from the decoder-based generative model -- because encoder
models are naturally suited to judging/labelling a complete input rather than
open-ended generation. This module is the software realization of that contract
ahead of the actual fine-tuning work (Objective 3 of the research): it calls the
same LLM used elsewhere in this codebase, but under a strict, non-generative,
structured-output prompt so the *interface* -- the JSON contract, the persisted
ComplianceClassification rows, the descriptor ids -- is already the shape the real
DeBERTa-v3 classifier is meant to fill. Swapping in the fine-tuned model later means
replacing `classify_outcomes` below without touching any caller.
"""
from typing import List, Optional

from app import llm

SYSTEM_PROMPT = """You are the Compliance Classification component of an academic curriculum platform.
You are NOT a generative writing assistant here: your only job is to label each supplied learning-outcome
statement against the single best-matching candidate descriptor from the list provided, exactly as a
fine-tuned sequence-classification model would. Do not invent descriptors that are not in the candidate
list, and do not rewrite or improve the learning outcome.

For each learning outcome, in order, pick the single candidate descriptor it most closely matches (if any)
and output:
{
  "label": "aligned" | "partially_aligned" | "not_aligned",
  "confidence": float,          // 0.0-1.0
  "matched_descriptor_id": str or null,   // must be one of the supplied candidate descriptor_ids, or null
  "matched_descriptor_text": str or null  // the text of that descriptor, or null
}

Labelling rule: "aligned" only if the outcome clearly and substantively satisfies the matched descriptor;
"partially_aligned" if it relates to the descriptor but is incomplete, vague, or only tangentially covers
it; "not_aligned" if no candidate descriptor is a reasonable match, or the outcome clearly fails one it
resembles. If there are no candidate descriptors at all, or none are a plausible match, use "not_aligned"
with matched_descriptor_id null and confidence reflecting only how far a reasonable person could judge
that with no reference material (this should be LOW, since there is nothing to check against).

Return a single JSON object: {"classifications": [ <one object per learning outcome, same order>, ... ]}
"""


def _format_descriptors(descriptors: List[dict]) -> str:
    if not descriptors:
        return "NO CANDIDATE DESCRIPTORS AVAILABLE for this discipline/framework in the standards corpus."
    return "\n".join(f"- [{d['descriptor_id']}] {d['text']}" for d in descriptors)


def classify_outcomes(
    outcomes: List[dict],
    descriptors: List[dict],
    max_outcomes: int = 40,
) -> List[dict]:
    """Classify a batch of learning outcomes against a shared candidate-descriptor pool.

    outcomes: [{"course_code": str|None, "outcome_text": str}, ...]
    descriptors: [{"descriptor_id": str, "text": str}, ...] (already filtered by
        discipline/framework by the caller)

    Returns one classification dict per outcome, in the same order, each shaped like
    the "classifications" objects in SYSTEM_PROMPT, with the original course_code and
    outcome_text merged back in for persistence.

    Capped at `max_outcomes` per call to keep latency and token usage predictable for a
    single review run; callers reviewing larger curricula should batch across multiple
    calls if needed (not required at current typical curriculum sizes of a few dozen
    outcomes per programme).
    """
    if not outcomes:
        return []

    truncated = outcomes[:max_outcomes]
    outcome_lines = "\n".join(
        f"{i + 1}. [{o.get('course_code') or 'N/A'}] {o['outcome_text']}"
        for i, o in enumerate(truncated)
    )

    user_prompt = f"""Candidate descriptors (the full pool available for this review; every outcome must be
matched against this same list, not against each other):
---
{_format_descriptors(descriptors)}
---

Learning outcomes to classify, in order:
---
{outcome_lines}
---

Return exactly {len(truncated)} classification objects, in the same order, as instructed."""

    try:
        result = llm.complete_json(SYSTEM_PROMPT, user_prompt, max_tokens=4096)
    except Exception:
        # Classification failure should degrade gracefully rather than block the review report
        # that findings-generation (agents/review.py) already produced.
        return [
            {
                "course_code": o.get("course_code"),
                "outcome_text": o["outcome_text"],
                "label": "not_aligned",
                "confidence": 0.0,
                "matched_descriptor_id": None,
                "matched_descriptor_text": None,
            }
            for o in truncated
        ]

    raw_classifications = result.get("classifications", [])
    merged = []
    for i, o in enumerate(truncated):
        c = raw_classifications[i] if i < len(raw_classifications) else {}
        label = c.get("label") if c.get("label") in ("aligned", "partially_aligned", "not_aligned") else "not_aligned"
        merged.append({
            "course_code": o.get("course_code"),
            "outcome_text": o["outcome_text"],
            "label": label,
            "confidence": float(c.get("confidence") or 0.0),
            "matched_descriptor_id": c.get("matched_descriptor_id"),
            "matched_descriptor_text": c.get("matched_descriptor_text"),
        })
    return merged


def outcomes_from_curriculum_content(content: Optional[dict]) -> List[dict]:
    """Flatten a structured curriculum dict's courses into the outcomes list
    classify_outcomes expects."""
    outcomes = []
    for course in (content or {}).get("courses", []):
        for lo in course.get("learning_outcomes", []) or []:
            outcomes.append({"course_code": course.get("code"), "outcome_text": lo})
    return outcomes


def outcomes_from_raw_text(raw_text: Optional[str]) -> List[dict]:
    """Extract learning outcomes and course codes from unstructured curriculum text using LLM."""
    if not raw_text or not raw_text.strip():
        return []

    system_prompt = """You are the Outcome Extractor component of an academic curriculum platform.
Analyze the provided curriculum text and extract all course learning-outcome statements.
For each outcome statement, capture the course code (if visible, e.g. "CSC 101", otherwise null) and the outcome text itself.

Return a single JSON object:
{"outcomes": [{"course_code": str or null, "outcome_text": str}, ...]}
"""
    try:
        result = llm.complete_json(system_prompt, f"Curriculum text:\n{raw_text}", max_tokens=4096)
        return result.get("outcomes", [])
    except Exception:
        return []
