from typing import List

from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import StandardDocument, DocumentChunk, StandardDescriptor, User, RoleEnum
from app.schemas import StandardDocumentOut, DescriptorOut
from app.auth import require_roles, get_current_user
from app import rag

router = APIRouter(prefix="/standards", tags=["standards"])

# Roles permitted to add source-of-truth standards documents to the corpus.
INGEST_ROLES = (
    RoleEnum.SUPER_ADMIN,
    RoleEnum.INSTITUTION_ADMIN,
    RoleEnum.ACCREDITATION_OFFICER,
    RoleEnum.QUALITY_ASSURANCE_OFFICER,
    RoleEnum.CURRICULUM_DEVELOPER,
)


@router.post("/upload", response_model=StandardDocumentOut)
async def upload_standard(
    file: UploadFile = File(...),
    title: str = Form(...),
    framework: str = Form(...),
    discipline: str = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(*INGEST_ROLES)),
):
    raw_bytes = await file.read()
    text = rag.extract_text(file.filename, raw_bytes)
    if not text.strip():
        raise HTTPException(status_code=400, detail="Could not extract any text from this file.")

    doc = StandardDocument(
        title=title,
        framework=framework,
        source_type=file.filename.split(".")[-1].lower(),
        discipline=discipline,
        uploaded_by=current_user.id,
        raw_text_length=len(text),
    )
    db.add(doc)
    db.flush()  # get doc.id before commit

    chunks = rag.chunk_text(text)
    indexed = rag.index_document_chunks(doc.id, framework, title, chunks)
    for point_id, idx, chunk_text in indexed:
        db.add(DocumentChunk(document_id=doc.id, point_id=point_id, chunk_index=idx, text=chunk_text))

    # Also extract discrete, citable descriptors (Section 10.8 "Template B" candidates)
    # so the classification layer has something concrete to match learning outcomes
    # against. Best-effort: never blocks ingestion if extraction fails or finds nothing.
    for d in rag.extract_descriptors(text, framework, title):
        db.add(StandardDescriptor(
            document_id=doc.id,
            descriptor_id=d["descriptor_id"],
            text=d["text"],
            framework=framework,
            discipline=discipline,
        ))

    db.commit()
    db.refresh(doc)
    return doc


@router.get("/{document_id}/descriptors", response_model=List[DescriptorOut])
def list_descriptors(
    document_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
):
    doc = db.query(StandardDocument).filter(StandardDocument.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Standards document not found")
    return db.query(StandardDescriptor).filter(
        StandardDescriptor.document_id == document_id
    ).order_by(StandardDescriptor.descriptor_id).all()


@router.get("/", response_model=List[StandardDocumentOut])
def list_standards(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(StandardDocument).order_by(StandardDocument.created_at.desc()).all()
