from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    Curriculum, ReviewReport, ReviewFinding, ComplianceClassification,
    StandardDescriptor, User, RoleEnum,
)
from app.schemas import ReviewRequest, ReviewReportOut
from app.auth import require_roles, get_current_user
from app.agents import review as review_agent
from app.agents import classification as classification_agent

router = APIRouter(prefix="/review", tags=["review"])

REVIEW_ROLES = (
    RoleEnum.SUPER_ADMIN,
    RoleEnum.CURRICULUM_DEVELOPER,
    RoleEnum.ACADEMIC_PLANNER,
    RoleEnum.ACCREDITATION_OFFICER,
    RoleEnum.QUALITY_ASSURANCE_OFFICER,
    RoleEnum.EXTERNAL_EXAMINER,
    RoleEnum.INDUSTRY_REVIEWER,
)


@router.post("/", response_model=ReviewReportOut)
def run_review(
    payload: ReviewRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(*REVIEW_ROLES)),
):
    curriculum = None
    discipline_hint = "general"
    content = None

    if payload.curriculum_id:
        curriculum = db.query(Curriculum).filter(Curriculum.id == payload.curriculum_id).first()
        if not curriculum:
            raise HTTPException(status_code=404, detail="Curriculum not found")
        content = curriculum.generated_content
        discipline_hint = curriculum.discipline
    elif not payload.raw_curriculum_text:
        raise HTTPException(
            status_code=400,
            detail="Provide either curriculum_id (an existing curriculum) or raw_curriculum_text.",
        )
    else:
        # Reviewing an external/pasted curriculum not yet stored: create a lightweight
        # placeholder curriculum record so the review report has something to attach to.
        curriculum = Curriculum(
            title="Uploaded curriculum for review",
            discipline="unspecified",
            level="unspecified",
            status="external",
            generated_content={},
        )
        db.add(curriculum)
        db.flush()

    result = review_agent.review_curriculum(
        curriculum_content=content,
        raw_text=payload.raw_curriculum_text,
        discipline_hint=discipline_hint,
        target_frameworks=payload.target_frameworks,
    )

    report = ReviewReport(
        curriculum_id=curriculum.id,
        overall_score=result.get("overall_score"),
        summary=result.get("summary"),
    )
    db.add(report)
    db.flush()

    for f in result.get("findings", []):
        db.add(ReviewFinding(
            report_id=report.id,
            category=f.get("category", "unspecified"),
            severity=f.get("severity", "medium"),
            description=f.get("description", ""),
            reason=f.get("reason", ""),
            supporting_standard=f.get("supporting_standard"),
            evidence=f.get("evidence"),
            confidence=f.get("confidence", 0.0),
            recommendation=f.get("recommendation"),
            alternative_recommendation=f.get("alternative_recommendation"),
            matched_descriptor_id=f.get("matched_descriptor_id"),
        ))

    # Stage 2 of the hybrid pipeline (research Section 10.7): classify each learning
    # outcome against the standards-descriptor pool for this review's frameworks/
    # discipline, and persist the Template B contract per outcome.
    if content:
        outcomes = classification_agent.outcomes_from_curriculum_content(content)
    else:
        outcomes = classification_agent.outcomes_from_raw_text(payload.raw_curriculum_text)

    if outcomes:
        descriptor_query = db.query(StandardDescriptor)
        if payload.target_frameworks:
            descriptor_query = descriptor_query.filter(
                StandardDescriptor.framework.in_(payload.target_frameworks)
            )
        candidate_descriptors = [
            {"descriptor_id": d.descriptor_id, "text": d.text}
            for d in descriptor_query.limit(200).all()
        ]
        classifications = classification_agent.classify_outcomes(outcomes, candidate_descriptors)
        for c in classifications:
            db.add(ComplianceClassification(
                report_id=report.id,
                course_code=c.get("course_code"),
                outcome_text=c["outcome_text"],
                label=c["label"],
                confidence=c.get("confidence", 0.0),
                matched_descriptor_id=c.get("matched_descriptor_id"),
                matched_descriptor_text=c.get("matched_descriptor_text"),
            ))

    db.commit()
    db.refresh(report)
    return report


@router.get("/{curriculum_id}", response_model=List[ReviewReportOut])
def list_reviews_for_curriculum(
    curriculum_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
):
    return db.query(ReviewReport).filter(ReviewReport.curriculum_id == curriculum_id).order_by(
        ReviewReport.created_at.desc()
    ).all()
