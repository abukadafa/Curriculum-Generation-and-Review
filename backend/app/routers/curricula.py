from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Curriculum, User, RoleEnum
from app.schemas import GenerateCurriculumRequest, CurriculumUpdate, CurriculumOut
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

# Roles allowed to edit draft content (same population that can generate it).
EDITOR_ROLES = GENERATE_ROLES

# Roles allowed to approve a curriculum or send an approved one back for revision.
# Deliberately narrower than EDITOR_ROLES: the people who draft content shouldn't
# also be the only people who can sign off on it.
APPROVER_ROLES = (
    RoleEnum.SUPER_ADMIN,
    RoleEnum.INSTITUTION_ADMIN,
    RoleEnum.FACULTY_ADMIN,
    RoleEnum.DEPARTMENT_ADMIN,
    RoleEnum.ACCREDITATION_OFFICER,
    RoleEnum.QUALITY_ASSURANCE_OFFICER,
)

VALID_STATUSES = {"draft", "in_review", "approved"}

# (from_status, to_status) -> roles allowed to make that specific transition.
STATUS_TRANSITIONS = {
    ("draft", "in_review"): EDITOR_ROLES,        # submit for review
    ("in_review", "draft"): EDITOR_ROLES + APPROVER_ROLES,  # withdraw / send back for changes
    ("in_review", "approved"): APPROVER_ROLES,   # sign off
    ("approved", "draft"): APPROVER_ROLES,       # reopen an approved curriculum for revision
}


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


@router.patch("/{curriculum_id}", response_model=CurriculumOut)
def update_curriculum(
    curriculum_id: str,
    payload: CurriculumUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    curriculum = db.query(Curriculum).filter(Curriculum.id == curriculum_id).first()
    if not curriculum:
        raise HTTPException(status_code=404, detail="Curriculum not found")

    editing_content = payload.title is not None or payload.institution is not None or payload.generated_content is not None
    if editing_content:
        if curriculum.status == "approved":
            raise HTTPException(
                status_code=409,
                detail="This curriculum is approved. Reopen it (status -> draft) before editing content.",
            )
        if current_user.role not in EDITOR_ROLES:
            raise HTTPException(
                status_code=403,
                detail=f"Role '{current_user.role.value}' is not permitted to edit curriculum content.",
            )
        if payload.title is not None:
            curriculum.title = payload.title
        if payload.institution is not None:
            curriculum.institution = payload.institution
        if payload.generated_content is not None:
            curriculum.generated_content = payload.generated_content.model_dump()

    if payload.status is not None:
        if payload.status not in VALID_STATUSES:
            raise HTTPException(
                status_code=422,
                detail=f"Invalid status '{payload.status}'. Must be one of: {sorted(VALID_STATUSES)}.",
            )
        if payload.status == curriculum.status:
            pass  # no-op transition, allow silently
        else:
            transition = (curriculum.status, payload.status)
            allowed_roles = STATUS_TRANSITIONS.get(transition)
            if allowed_roles is None:
                raise HTTPException(
                    status_code=409,
                    detail=f"Cannot transition curriculum from '{curriculum.status}' to '{payload.status}'.",
                )
            if current_user.role not in allowed_roles:
                raise HTTPException(
                    status_code=403,
                    detail=f"Role '{current_user.role.value}' cannot move a curriculum from "
                    f"'{curriculum.status}' to '{payload.status}'.",
                )
            curriculum.status = payload.status

    db.commit()
    db.refresh(curriculum)
    return curriculum
