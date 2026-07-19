# Curriculum AI Platform

An AI-powered platform for dynamic curriculum generation and intelligent curriculum review,
built as the software implementation of the accompanying PhD proposal and master prompt.

This is a working system, not a mockup: RAG-grounded generation, an explainability layer with
per-section confidence scores, a review/gap-analysis engine, RBAC across the full role list,
and a feedback-learning loop are all implemented and tested end-to-end.

---

## What's implemented

**Backend (FastAPI, `/backend`)**
- Auth: registration, JWT login, `/auth/me` (`app/auth.py`, `app/routers/auth.py`)
- RBAC: full 15-role enum (`app/models.py::RoleEnum`) enforced via `require_roles()` dependency
- Standards ingestion: PDF/DOCX/text upload → chunking → embedding → Qdrant indexing
  (`app/rag.py`, `app/routers/standards.py`)
- Curriculum Generation Agent: RAG-grounded generation producing structured curriculum content
  **and** a parallel per-section explanation object (reason, supporting standards, confidence,
  evidence, alternative recommendation, risk note) (`app/agents/generation.py`)
- Curriculum Review Agent: gap analysis against the standards corpus across all 14 finding
  categories from the master prompt, each with the same explainability shape
  (`app/agents/review.py`)
- Feedback Learning Agent: logs expert corrections/ratings and folds prior corrections into
  future generation prompts as few-shot guidance (`app/agents/feedback_learning.py`)
- Quality scoring derived from explanation confidence scores
- Full persistence layer: users, standards documents + chunks, curricula, review reports +
  findings, feedback (`app/models.py`)

**Frontend (React + TypeScript + Tailwind, `/frontend`)**
- Auth flow (login/register), curriculum dashboard, generation form, curriculum detail view
  with an explainability sidebar, review workflow, standards ingestion UI
- Signature UI element: the `EvidenceCard` component (`src/components/EvidenceCard.tsx`) — every
  AI-generated claim in the interface is shown with a confidence dial, supporting standard tags,
  and a quoted evidence excerpt, so the explainability requirement is visible, not just logged

**Infrastructure**
- `docker-compose.yml`: Postgres, Qdrant, backend, frontend — one command to run the full stack
- Dockerfiles for both services

## What's deliberately not yet built

Per the master prompt's own instruction ("do not generate the entire application at once... work
in phases"), this covers Phases 1–7 of the ten-phase process (requirements, architecture,
database, AI system, and a working UI/backend/frontend). Not yet implemented, and intentionally
left as the next increment:

- Kubernetes manifests, Terraform, CI/CD pipeline (Phase 10 — deployment)
- Full observability stack (Prometheus/Grafana/ELK/OpenTelemetry)
- Additional AI sub-agents beyond generation/review/feedback-learning (Bloom's Taxonomy agent,
  Industry Trend agent, Curriculum Comparison agent, etc.) — the current agents are structured so
  these can be added as additional prompted functions without changing the architecture
  (Phase 9 — AI integration/testing)
- Fine-tuning/RLHF on collected feedback (the feedback loop currently uses few-shot prompting;
  the data model already captures what fine-tuning would need)
- SSO/MFA, formal OWASP/GDPR/FERPA/ISO 27001 audit
- Automated test suite beyond the manual end-to-end verification run during this build

---

## Running it locally

### 1. Configure environment

```bash
cp backend/.env.example backend/.env
# edit backend/.env and set ANTHROPIC_API_KEY (required for generation/review)

cp frontend/.env.example frontend/.env
```

### 2. Start the stack

```bash
docker compose up --build
```

This starts:
- Postgres on `5432`
- Qdrant on `6333`
- Backend API on `8000` (docs at `http://localhost:8000/docs`)
- Frontend on `5173`

### 3. Use it

1. Open `http://localhost:5173`, register an account (pick a role like `curriculum_developer`
   or `academic_planner` — generation/review are RBAC-restricted to relevant roles).
2. Go to **Standards** and ingest at least one standards document (PDF/DOCX/text). Generation
   quality and confidence depend directly on what's in this corpus — with nothing ingested,
   the system still generates, but flags every section as low-confidence.
3. Go to **Generate**, fill in discipline/level/frameworks, and generate a curriculum.
4. Open the generated curriculum to see content alongside its explanation cards.
5. Click **Run review** to get a gap-analysis report against the same corpus.
6. Leave feedback on a curriculum — it's logged and surfaces as guidance in future generations
   for the same discipline.

### Running without Docker (backend only, for development)

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
# requires a local Postgres and Qdrant, or point DATABASE_URL/QDRANT_HOST elsewhere
uvicorn app.main:app --reload
```

```bash
cd frontend
npm install
npm run dev
```

---

## Architecture at a glance

```
┌─────────────┐      ┌──────────────────────────────────────┐
│  Frontend   │─────▶│  FastAPI backend                      │
│  (React)    │      │  ┌────────────┐  ┌──────────────────┐ │
└─────────────┘      │  │ auth/RBAC  │  │ generation agent │ │
                      │  ├────────────┤  ├──────────────────┤ │
                      │  │ standards  │  │ review agent     │ │
                      │  │ ingestion  │  ├──────────────────┤ │
                      │  ├────────────┤  │ feedback learning│ │
                      │  │ curricula  │  └──────────────────┘ │
                      │  │ / review   │           │           │
                      │  │ / feedback │           ▼           │
                      │  └────────────┘   ┌────────────────┐  │
                      │        │          │  Anthropic API  │  │
                      │        ▼          └────────────────┘  │
                      │  ┌────────────┐           ▲           │
                      │  │ PostgreSQL │           │           │
                      │  └────────────┘   ┌────────────────┐  │
                      │        ▲          │ RAG (rag.py)   │  │
                      │        └──────────┤ embed+retrieve │  │
                      │                   └───────┬────────┘  │
                      └───────────────────────────┼───────────┘
                                                   ▼
                                          ┌────────────────┐
                                          │     Qdrant      │
                                          └────────────────┘
```

## Repo layout

```
backend/
  app/
    agents/           # Generation, Review, Feedback Learning agents
    routers/           # auth, standards, curricula, review, feedback
    main.py, models.py, schemas.py, auth.py, rag.py, llm.py, config.py, database.py
  requirements.txt, Dockerfile, .env.example

frontend/
  src/
    pages/             # Login, Register, Dashboard, Generate, CurriculumDetail, Review, Standards
    components/         # Layout, EvidenceCard
    context/AuthContext.tsx
    api.ts
  package.json, Dockerfile, nginx.conf, .env.example

docs/
  phase-1-requirements-and-research-analysis.md

docker-compose.yml
```
