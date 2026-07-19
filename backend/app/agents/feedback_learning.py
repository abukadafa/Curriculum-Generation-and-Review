"""
Feedback Learning Agent.

This is the "continuous learning from expert feedback" loop described in
the proposal, implemented at the level that is actually validatable within
a PhD-scale project: logged expert corrections are turned into few-shot
guidance injected into future generation prompts, and low-rated feedback is
surfaced for review. Full fine-tuning/RLHF on this feedback is a documented
extension point (see docs) once enough corrections have been collected.
"""
from typing import List
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.models import Feedback, Curriculum


def build_fewshot_guidance(db: Session, discipline: str, limit: int = 5) -> str:
    """Pull recent expert corrections for this discipline and render them as
    natural-language guidance to prepend to a generation prompt."""
    rows: List[Feedback] = (
        db.query(Feedback)
        .join(Curriculum, Feedback.curriculum_id == Curriculum.id)
        .filter(Curriculum.discipline == discipline)
        .filter(Feedback.corrected_value.isnot(None))
        .order_by(desc(Feedback.created_at))
        .limit(limit)
        .all()
    )
    if not rows:
        return ""

    lines = ["Guidance from prior expert corrections on this discipline (apply similar judgment):"]
    for r in rows:
        if r.field_path:
            lines.append(
                f"- For '{r.field_path}', experts previously corrected "
                f"\"{(r.original_value or '')[:120]}\" to \"{(r.corrected_value or '')[:200]}\"."
            )
    return "\n".join(lines)


def average_rating(db: Session, discipline: str) -> float | None:
    rows = (
        db.query(Feedback.rating)
        .join(Curriculum, Feedback.curriculum_id == Curriculum.id)
        .filter(Curriculum.discipline == discipline, Feedback.rating.isnot(None))
        .all()
    )
    ratings = [r[0] for r in rows if r[0] is not None]
    if not ratings:
        return None
    return sum(ratings) / len(ratings)
