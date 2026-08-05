"""
Curriculum Generation Agent.

Retrieves grounding passages from ingested standards documents (RAG),
then prompts the LLM to produce a structured curriculum plus a parallel
explanation record for each major section: reason, supporting standards,
confidence, and evidence. This is what distinguishes generation here from
an ungrounded "write me a curriculum" prompt.
"""
from typing import List

from app import rag, llm
from app.schemas import GenerateCurriculumRequest

SYSTEM_PROMPT = """You are the Curriculum Generation Agent of an academic curriculum design platform.
You generate complete, standards-aligned academic curricula grounded strictly in the supplied
reference passages. Do not invent compliance with a standard you have no supporting passage for.

For every major section of the curriculum you generate, you must also produce an explanation
object containing: a short reason for the choices made, the specific supporting standards/frameworks
referenced, a confidence score from 0.0 to 1.0 reflecting how well-grounded the section is in the
supplied reference passages (use LOWER confidence when reference material is thin or absent),
and up to 2 short evidence excerpts (<=25 words each) quoted from the reference passages that
justify the section.

Return a single JSON object with exactly two top-level keys: "curriculum" and "explanations".

"curriculum" must match this shape:
{
  "programme_philosophy": str,
  "vision": str,
  "mission": str,
  "programme_objectives": [str, ...],
  "graduate_attributes": [str, ...],
  "programme_outcomes": [str, ...],
  "courses": [
    {
      "code": str, "title": str, "credit_units": int, "contact_hours": int,
      "semester": str, "prerequisites": [str,...], "description": str,
      "learning_outcomes": [str,...], "teaching_methods": [str,...],
      "assessment_strategy": str
    }, ...
  ],
  "admission_requirements": str,
  "graduation_requirements": str,
  "competencies": [str, ...]
}

"explanations" must be a dict keyed by section name (e.g. "programme_outcomes", "courses")
with values shaped like:
{
  "reason": str, "supporting_standards": [str,...], "supporting_references": [str,...],
  "confidence": float, "evidence": [str,...], "alternative_recommendation": str or null,
  "risk_note": str or null
}
"""


def _build_retrieval_query(request: GenerateCurriculumRequest) -> str:
    parts = [
        f"{request.level} curriculum standards for {request.discipline}",
        " ".join(request.target_frameworks),
    ]
    if request.notes:
        parts.append(request.notes)
    return " | ".join(p for p in parts if p)


def generate_curriculum(request: GenerateCurriculumRequest) -> dict:
    query = _build_retrieval_query(request)
    passages: List[dict] = rag.retrieve(query, frameworks=request.target_frameworks or None)

    if passages:
        context_block = "\n\n".join(
            f"[Source: {p['title']} / {p['framework']}]\n{p['text']}" for p in passages
        )
    else:
        context_block = (
            "NO MATCHING REFERENCE PASSAGES WERE RETRIEVED. Generate using general academic "
            "curriculum design best practice, but set confidence LOW on every section and note "
            "in each risk_note that no grounding standard was available."
        )

    user_prompt = f"""Generate a curriculum with the following parameters:
- Title: {request.title}
- Discipline: {request.discipline}
- Level: {request.level}
- Institution: {request.institution or "Not specified"}
- Target frameworks: {", ".join(request.target_frameworks) or "None specified"}
- Duration (years): {request.duration_years or "Not specified"}
- Additional notes: {request.notes or "None"}

Reference passages retrieved from the standards corpus:
---
{context_block}
---

Produce the JSON object described in the system prompt."""

    result = llm.complete_json(SYSTEM_PROMPT, user_prompt, max_tokens=8000)
    result.setdefault("curriculum", {})
    result.setdefault("explanations", {})
    result["_retrieved_sources"] = [
        {"title": p["title"], "framework": p["framework"], "score": p["score"]} for p in passages
    ]
    return result
