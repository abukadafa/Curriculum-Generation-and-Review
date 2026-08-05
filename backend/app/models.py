import enum
import uuid
from datetime import datetime

from sqlalchemy import (
    Column, String, Text, DateTime, ForeignKey, Enum as SAEnum,
    Float, Integer, JSON, Boolean,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.database import Base


def gen_uuid():
    return str(uuid.uuid4())


class RoleEnum(str, enum.Enum):
    SUPER_ADMIN = "super_administrator"
    INSTITUTION_ADMIN = "institution_administrator"
    FACULTY_ADMIN = "faculty_administrator"
    DEPARTMENT_ADMIN = "department_administrator"
    CURRICULUM_DEVELOPER = "curriculum_developer"
    ACADEMIC_PLANNER = "academic_planner"
    ACCREDITATION_OFFICER = "accreditation_officer"
    QUALITY_ASSURANCE_OFFICER = "quality_assurance_officer"
    LECTURER = "lecturer"
    INDUSTRY_REVIEWER = "industry_reviewer"
    EXTERNAL_EXAMINER = "external_examiner"
    POLICY_MAKER = "policy_maker"
    RESEARCHER = "researcher"
    STUDENT = "student"
    GUEST_REVIEWER = "guest_reviewer"


class AlignmentLabel(str, enum.Enum):
    """Tri-label compliance-classification output, matching Template B (research
    proposal Section 10.8): the structured input/output contract for the
    encoder-only classification component (fine-tuned DeBERTa-v3, per Section 10.4-10.6).
    """
    ALIGNED = "aligned"
    PARTIALLY_ALIGNED = "partially_aligned"
    NOT_ALIGNED = "not_aligned"


class User(Base):
    __tablename__ = "users"
    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    email = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(SAEnum(RoleEnum), nullable=False, default=RoleEnum.CURRICULUM_DEVELOPER)
    institution = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    curricula = relationship("Curriculum", back_populates="created_by_user")


class StandardDocument(Base):
    """A source-of-truth document ingested for RAG grounding (NUC BMAS, ABET, UNESCO, etc.)."""
    __tablename__ = "standard_documents"
    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    title = Column(String, nullable=False)
    framework = Column(String, nullable=False)  # e.g. "NUC BMAS", "ABET", "UNESCO ESD", "Bologna Process"
    source_type = Column(String, nullable=False)  # pdf, docx, html, api, etc.
    discipline = Column(String, nullable=True)
    uploaded_by = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=True)
    raw_text_length = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    chunks = relationship("DocumentChunk", back_populates="document", cascade="all, delete-orphan")
    descriptors = relationship("StandardDescriptor", back_populates="document", cascade="all, delete-orphan")


class StandardDescriptor(Base):
    """A single, discrete, citable requirement/competency statement extracted from a
    StandardDocument -- e.g. one NUC CCMAS learning-outcome descriptor. This is the
    unit the classification layer matches curriculum learning outcomes against
    (research Section 10.4/10.8, Template B's `matched_descriptor_id`).

    Extraction here is LLM-based (see app.rag.extract_descriptors), a software
    stand-in for the ground-truth labelled corpus described in Objective 2 of the
    research proposal, pending the actual dataset-development and fine-tuning phases.
    """
    __tablename__ = "standard_descriptors"
    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    document_id = Column(UUID(as_uuid=False), ForeignKey("standard_documents.id"), nullable=False)
    descriptor_id = Column(String, nullable=False, index=True)  # human-readable code, e.g. "NUC-CCMAS-CS-042"
    text = Column(Text, nullable=False)
    framework = Column(String, nullable=False)
    discipline = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    document = relationship("StandardDocument", back_populates="descriptors")


class DocumentChunk(Base):
    """Metadata for a chunk whose embedding lives in the vector store (Qdrant).
    point_id links this row to the corresponding vector."""
    __tablename__ = "document_chunks"
    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    document_id = Column(UUID(as_uuid=False), ForeignKey("standard_documents.id"), nullable=False)
    point_id = Column(String, nullable=False, unique=True)
    chunk_index = Column(Integer, nullable=False)
    text = Column(Text, nullable=False)

    document = relationship("StandardDocument", back_populates="chunks")


class Curriculum(Base):
    __tablename__ = "curricula"
    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    title = Column(String, nullable=False)
    discipline = Column(String, nullable=False)
    level = Column(String, nullable=False)  # undergraduate, postgraduate, TVET, etc.
    institution = Column(String, nullable=True)
    status = Column(String, default="draft")  # draft, in_review, approved
    generated_content = Column(JSON, nullable=False)  # structured curriculum (see schemas.CurriculumContent)
    explanations = Column(JSON, nullable=True)  # per-field explainability records
    quality_score = Column(Float, nullable=True)
    created_by = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    created_by_user = relationship("User", back_populates="curricula")
    review_reports = relationship("ReviewReport", back_populates="curriculum", cascade="all, delete-orphan")
    feedback_entries = relationship("Feedback", back_populates="curriculum", cascade="all, delete-orphan")


class ReviewReport(Base):
    __tablename__ = "review_reports"
    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    curriculum_id = Column(UUID(as_uuid=False), ForeignKey("curricula.id"), nullable=False)
    overall_score = Column(Float, nullable=True)
    summary = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    curriculum = relationship("Curriculum", back_populates="review_reports")
    findings = relationship("ReviewFinding", back_populates="report", cascade="all, delete-orphan")
    classifications = relationship("ComplianceClassification", back_populates="report", cascade="all, delete-orphan")


class ReviewFinding(Base):
    __tablename__ = "review_findings"
    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    report_id = Column(UUID(as_uuid=False), ForeignKey("review_reports.id"), nullable=False)
    category = Column(String, nullable=False)  # e.g. "missing_outcome", "outdated_course", "accreditation_issue"
    severity = Column(String, nullable=False)  # low, medium, high
    description = Column(Text, nullable=False)
    reason = Column(Text, nullable=False)
    supporting_standard = Column(String, nullable=True)
    evidence = Column(Text, nullable=True)
    confidence = Column(Float, nullable=False, default=0.0)
    recommendation = Column(Text, nullable=True)
    alternative_recommendation = Column(Text, nullable=True)
    matched_descriptor_id = Column(String, nullable=True)  # StandardDescriptor.descriptor_id, if matched

    report = relationship("ReviewReport", back_populates="findings")


class ComplianceClassification(Base):
    """Per-learning-outcome classification record: the persisted form of Template B's
    output contract (research Section 10.8) -- {label, confidence, matched_descriptor_id}
    for one (learning-outcome, candidate descriptor) pair. Produced by
    app.agents.classification and attached to a ReviewReport.
    """
    __tablename__ = "compliance_classifications"
    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    report_id = Column(UUID(as_uuid=False), ForeignKey("review_reports.id"), nullable=False)
    course_code = Column(String, nullable=True)
    outcome_text = Column(Text, nullable=False)
    label = Column(SAEnum(AlignmentLabel), nullable=False)
    confidence = Column(Float, nullable=False, default=0.0)
    matched_descriptor_id = Column(String, nullable=True)
    matched_descriptor_text = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    report = relationship("ReviewReport", back_populates="classifications")


class Feedback(Base):
    """Expert corrections / ratings captured for the continuous-feedback learning loop."""
    __tablename__ = "feedback"
    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    curriculum_id = Column(UUID(as_uuid=False), ForeignKey("curricula.id"), nullable=False)
    submitted_by = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=True)
    field_path = Column(String, nullable=True)  # e.g. "courses[3].learning_outcomes[1]"
    original_value = Column(Text, nullable=True)
    corrected_value = Column(Text, nullable=True)
    rating = Column(Integer, nullable=True)  # 1-5 expert satisfaction rating
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    curriculum = relationship("Curriculum", back_populates="feedback_entries")
