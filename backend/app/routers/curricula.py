from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Curriculum, User, RoleEnum
from app.schemas import GenerateCurriculumRequest, CurriculumOut
from app.auth import require_roles, get_current_user
from app.agents import generation as generation_agent
from app.agents import feedback_learning

router = APIRouter(prefix="/curricula", tags=["curricula"])

GENERATE_ROLES = (
    RoleEnum.SUPER_ADMIN,
    RoleEnum.CURRICULUM_DEVELOPER,
    RoleEnum.ACADEMIC_PLANNER,
    RoleEnum.INSTITUTION_ADMIN,
    RoleEnum.FACULTY_ADMIN,
    RoleEnum.DEPARTMENT_ADMIN,
)


def _quality_score_from_explanations(explanations: dict) -> float | None:
    confidences = [
        v.get("confidence") for v in explanations.values()
        if isinstance(v, dict) and isinstance(v.get("confidence"), (int, float))
    ]
    if not confidences:
        return None
    return round(100 * sum(confidences) / len(confidences), 1)


@router.post("/generate", response_model=CurriculumOut)
def generate(
    payload: GenerateCurriculumRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(*GENERATE_ROLES)),
):
    # Fold in guidance from prior expert feedback for this discipline (continuous learning loop)
    guidance = feedback_learning.build_fewshot_guidance(db, payload.discipline)
    if guidance:
        payload.notes = f"{payload.notes or ''}\n\n{guidance}".strip()

    result = generation_agent.generate_curriculum(payload)
    content = result.get("curriculum", {})
    explanations = result.get("explanations", {})
    explanations["_retrieved_sources"] = result.get("_retrieved_sources", [])

    curriculum = Curriculum(
        title=payload.title,
        discipline=payload.discipline,
        level=payload.level,
        institution=payload.institution,
        status="draft",
        generated_content=content,
        explanations=explanations,
        quality_score=_quality_score_from_explanations(explanations),
        created_by=current_user.id,
    )
    db.add(curriculum)
    db.commit()
    db.refresh(curriculum)
    return curriculum


@router.get("/", response_model=List[CurriculumOut])
def list_curricula(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(Curriculum).order_by(Curriculum.created_at.desc()).all()


@router.get("/{curriculum_id}", response_model=CurriculumOut)
def get_curriculum(curriculum_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    curriculum = db.query(Curriculum).filter(Curriculum.id == curriculum_id).first()
    if not curriculum:
        raise HTTPException(status_code=404, detail="Curriculum not found")
    return curriculum
