from datetime import datetime
from typing import Optional, List, Any

from pydantic import BaseModel, EmailStr

from app.models import RoleEnum, AlignmentLabel


# ---------- Auth ----------

class UserCreate(BaseModel):
    email: EmailStr
    full_name: str
    password: str
    role: RoleEnum = RoleEnum.CURRICULUM_DEVELOPER
    institution: Optional[str] = None


class UserOut(BaseModel):
    id: str
    email: EmailStr
    full_name: str
    role: RoleEnum
    institution: Optional[str] = None

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---------- Explainability ----------

class Explanation(BaseModel):
    reason: str
    supporting_standards: List[str] = []
    supporting_references: List[str] = []
    confidence: float
    evidence: List[str] = []
    alternative_recommendation: Optional[str] = None
    risk_note: Optional[str] = None


# ---------- Curriculum content (structured generation output) ----------

class CourseItem(BaseModel):
    code: Optional[str] = None
    title: str
    credit_units: Optional[int] = None
    contact_hours: Optional[int] = None
    semester: Optional[str] = None
    prerequisites: List[str] = []
    description: Optional[str] = None
    learning_outcomes: List[str] = []
    teaching_methods: List[str] = []
    assessment_strategy: Optional[str] = None


class CurriculumContent(BaseModel):
    programme_philosophy: Optional[str] = None
    vision: Optional[str] = None
    mission: Optional[str] = None
    programme_objectives: List[str] = []
    graduate_attributes: List[str] = []
    programme_outcomes: List[str] = []
    courses: List[CourseItem] = []
    admission_requirements: Optional[str] = None
    graduation_requirements: Optional[str] = None
    competencies: List[str] = []  # digital / soft / AI / entrepreneurship / sustainability skills


class GenerateCurriculumRequest(BaseModel):
    title: str
    discipline: str
    level: str  # e.g. "undergraduate", "postgraduate", "TVET"
    institution: Optional[str] = None
    target_frameworks: List[str] = []  # e.g. ["NUC BMAS", "ABET"]
    duration_years: Optional[int] = None
    notes: Optional[str] = None


class CurriculumUpdate(BaseModel):
    """Partial update for an existing curriculum: content edits and/or a status
    transition (draft -> in_review -> approved, or back to draft for revision).
    Only the fields provided are changed; role and transition legality are
    enforced in the router, not here."""
    title: Optional[str] = None
    institution: Optional[str] = None
    generated_content: Optional[CurriculumContent] = None
    status: Optional[str] = None  # "draft" | "in_review" | "approved"


class CurriculumOut(BaseModel):
    id: str
    title: str
    discipline: str
    level: str
    status: str
    generated_content: CurriculumContent
    explanations: Optional[dict] = None
    quality_score: Optional[float] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Review ----------

class ReviewRequest(BaseModel):
    curriculum_id: Optional[str] = None
    raw_curriculum_text: Optional[str] = None  # for reviewing an uploaded/pasted curriculum not yet in the system
    target_frameworks: List[str] = []


class FindingOut(BaseModel):
    category: str
    severity: str
    description: str
    reason: str
    supporting_standard: Optional[str] = None
    evidence: Optional[str] = None
    confidence: float
    recommendation: Optional[str] = None
    alternative_recommendation: Optional[str] = None
    matched_descriptor_id: Optional[str] = None

    class Config:
        from_attributes = True


# ---------- Compliance classification (Template B, research Section 10.8) ----------

class ComplianceClassificationOut(BaseModel):
    course_code: Optional[str] = None
    outcome_text: str
    label: AlignmentLabel
    confidence: float
    matched_descriptor_id: Optional[str] = None
    matched_descriptor_text: Optional[str] = None

    class Config:
        from_attributes = True


class ReviewReportOut(BaseModel):
    id: str
    curriculum_id: str
    overall_score: Optional[float] = None
    summary: Optional[str] = None
    findings: List[FindingOut] = []
    classifications: List[ComplianceClassificationOut] = []
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Feedback ----------

class FeedbackCreate(BaseModel):
    curriculum_id: str
    field_path: Optional[str] = None
    original_value: Optional[str] = None
    corrected_value: Optional[str] = None
    rating: Optional[int] = None
    comment: Optional[str] = None


class FeedbackOut(FeedbackCreate):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Standards ingestion ----------

class StandardDocumentOut(BaseModel):
    id: str
    title: str
    framework: str
    source_type: str
    discipline: Optional[str] = None
    raw_text_length: int
    created_at: datetime

    class Config:
        from_attributes = True


class DescriptorOut(BaseModel):
    id: str
    descriptor_id: str
    text: str
    framework: str
    discipline: Optional[str] = None

    class Config:
        from_attributes = True
