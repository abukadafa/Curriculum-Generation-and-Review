from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Feedback, Curriculum, User
from app.schemas import FeedbackCreate, FeedbackOut
from app.auth import get_current_user

router = APIRouter(prefix="/feedback", tags=["feedback"])


@router.post("/", response_model=FeedbackOut)
def submit_feedback(
    payload: FeedbackCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
):
    curriculum = db.query(Curriculum).filter(Curriculum.id == payload.curriculum_id).first()
    if not curriculum:
        raise HTTPException(status_code=404, detail="Curriculum not found")

    entry = Feedback(
        curriculum_id=payload.curriculum_id,
        submitted_by=current_user.id,
        field_path=payload.field_path,
        original_value=payload.original_value,
        corrected_value=payload.corrected_value,
        rating=payload.rating,
        comment=payload.comment,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.get("/{curriculum_id}", response_model=List[FeedbackOut])
def list_feedback(curriculum_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(Feedback).filter(Feedback.curriculum_id == curriculum_id).order_by(
        Feedback.created_at.desc()
    ).all()
