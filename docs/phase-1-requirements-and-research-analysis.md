# Phase 1 — Requirements Engineering and Research Analysis

## AI-Powered Platform for Dynamic Curriculum Generation and Intelligent Curriculum Review

---

## 1. Purpose of This Phase

This document is the Phase 1 deliverable of the master prompt's ten-phase development process. It converts the master prompt's goals into a requirements baseline the rest of the build will trace back to: functional requirements, non-functional requirements, the research contributions being claimed, user roles, and the knowledge sources the system will ingest. Phase 2 (System Architecture Design) will be built directly on top of this document.

---

## 2. Problem Statement (synthesized from the PhD proposal)

Traditional curriculum development is manual, slow, and episodic. Institutions struggle to keep curricula current against fast-moving accreditation standards, industry skill demand, and pedagogical best practice, and existing curriculum-management tools function as static repositories rather than intelligent systems. The platform must replace this with a continuously-updatable, standards-grounded, explainable, AI-driven process for generating and reviewing curricula.

---

## 3. Objectives (traced to proposal Section 4)

| # | Objective | Platform capability it drives |
|---|---|---|
| O1 | Domain-specific LLM trained on curriculum standards, accreditation guidelines, pedagogical frameworks, and industry competencies | Fine-tuning/RAG pipeline over an ingested standards corpus |
| O2 | Intelligent curriculum generation across disciplines/levels | Curriculum Generation Agent + supporting sub-generators |
| O3 | Automated review and revision detection | Curriculum Review Agent, Gap Analysis Agent |
| O4 | Accreditation and QA compliance (NUC, TVET, Bologna, UNESCO ESD, etc.) | Accreditation Mapping Agent, Compliance Verification Agent |
| O5 | User-friendly platform for real-time interaction | Web application, role-based workflows |

---

## 4. Functional Requirements

### 4.1 Curriculum Generation
The system shall generate, per the full list in the master prompt: programme philosophy, vision, mission, objectives, graduate attributes, programme outcomes, course learning outcomes, course descriptions, weekly breakdowns, teaching methods, assessment strategy, prerequisites, credit units, contact hours, course sequence, semester structure, reading lists, lab/project/internship/industrial-training requirements, research components, capstone projects, and competency/skills components (digital, soft, AI, entrepreneurship, sustainability).

### 4.2 Curriculum Review
The system shall detect: outdated courses, missing skills, duplicate topics, poor alignment, weak assessments, missing outcomes, missing labs, policy violations, accreditation issues, industry mismatch, technology gaps, assessment imbalance, redundancy, and learning-outcome gaps — and shall produce a structured review report for each.

### 4.3 Explainability
Every generated element and every review finding shall carry: a reason, supporting standard(s), supporting reference(s)/source document(s), a confidence score, evidence excerpt, at least one alternative recommendation where applicable, and a risk/impact note.

### 4.4 Roles and Access
The system shall implement role-based access control for the sixteen roles listed in the master prompt (Super Administrator through Guest Reviewer), each with a distinct permission set to be defined in Phase 2's RBAC matrix.

### 4.5 Knowledge Ingestion
The system shall ingest standards and reference material from the sources listed in the master prompt (NUC BMAS, CCMAS, ABET, UNESCO, Bologna Process, Washington Accord, CDIO, AQRF, EQF, professional-body standards, institutional templates, graduate-attribute frameworks, industry/labour-market data, research publications, government policy) in PDF, Word, Excel, PowerPoint, HTML, XML, JSON, CSV, and via API.

### 4.6 Document Generation
The system shall export programme handbooks, curriculum handbooks, accreditation reports, review reports, gap-analysis reports, compliance reports, course files, assessment blueprints, and department/faculty reports in PDF, DOCX, HTML, Markdown, and LaTeX.

### 4.7 Collaboration
The system shall support real-time collaboration, comments, suggestions, version history, approval workflows, digital signatures, review tracking, audit logs, and notifications.

### 4.8 Analytics
The system shall provide dashboards for curriculum quality score, accreditation score, programme health, course distribution, skill coverage, industry alignment, faculty contributions, review statistics, student feedback, and AI confidence metrics.

### 4.9 Continuous Learning
The system shall log expert corrections and feedback and use them to improve future generation/review output over time (feedback learning loop).

---

## 5. Non-Functional Requirements

Per the master prompt: 99.99% uptime target, horizontal scalability, high availability, microservices-oriented architecture, caching, load balancing, API-first design, event-driven architecture, CQRS where appropriate, Domain-Driven Design, Clean Architecture, SOLID principles, test-driven development, comprehensive documentation, WCAG 2.2 AA accessibility, dark/light mode, internationalization.

**Security:** OAuth, SSO, MFA, JWT, encryption at rest and in transit, audit trail, RBAC, API security hardening, OWASP compliance, GDPR, FERPA, ISO 27001 alignment, backups, disaster recovery.

---

## 6. Research Contribution Inventory

The following are the claimed novel contributions, each of which needs a corresponding evaluation method (to be detailed in the Phase 4/AI System Design and later Testing phases):

1. Domain-specific LLM
2. Retrieval-Augmented Generation (RAG)
3. Multi-agent AI architecture
4. Explainable AI layer
5. Curriculum Knowledge Graph
6. Curriculum Similarity Engine
7. Accreditation Compliance Engine
8. Dynamic Learning Outcome Generator
9. Industry Skill Alignment Engine
10. AI Curriculum Reviewer
11. Continuous Feedback Learning
12. Curriculum Version Intelligence
13. AI Recommendation Engine
14. Curriculum Quality Scoring
15. Competency Mapping
16. Bloom's Taxonomy Intelligence
17. Graduate Attribute Generator
18. Outcome Mapping Engine

---

## 7. User Roles (RBAC scope for Phase 2)

Super Administrator, Institution Administrator, Faculty Administrator, Department Administrator, Curriculum Developer, Academic Planner, Accreditation Officer, Quality Assurance Officer, Lecturer, Industry Reviewer, External Examiner, Policy Maker, Researcher, Student (Read-only), Guest Reviewer.

Each role's permission matrix (create/read/update/delete/approve per resource type) will be defined as a deliverable of Phase 2.

---

## 8. AI Agent Inventory (scope for Phase 4/AI System Design)

Curriculum Generation Agent, Curriculum Review Agent, Policy Analysis Agent, Accreditation Mapping Agent, Course Generator, Learning Outcome Generator, Assessment Generator, Bloom's Taxonomy Agent, Skill Mapping Agent, Industry Trend Agent, Lab Requirement Agent, Bibliography Generator, Citation Validator, Research Recommendation Agent, Compliance Verification Agent, Gap Analysis Agent, Feedback Learning Agent, Document Formatter, Curriculum Comparison Agent.

---

## 9. Tech Stack Baseline (carried into Phase 2)

- **Frontend:** Next.js, React, TypeScript, TailwindCSS, ShadCN UI, React Query, Redux Toolkit, D3.js, Monaco Editor
- **Backend:** Python (FastAPI), Node.js, GraphQL, REST
- **AI/ML:** Llama 3, GPT-4.1/GPT-5 class models, Mistral, DeepSeek, Sentence Transformers, LangChain, LlamaIndex, Haystack
- **Vector DB:** Qdrant, Weaviate, Pinecone
- **Data:** PostgreSQL, MongoDB, Redis, Neo4j
- **Infrastructure:** Docker, Kubernetes, GitHub Actions, Terraform, NGINX
- **Observability:** Prometheus, Grafana, ELK Stack, OpenTelemetry

Phase 2 will select specific tools from within each category and justify the selection against alternatives, as the master prompt requires at the end of every phase.

---

## 10. Known Risks Carried Forward

| Risk | Notes |
|---|---|
| Scope breadth vs. delivery timeline | The requirement set spans enterprise-platform scope; each phase must explicitly track what's built vs. deferred |
| Data availability | Several knowledge sources (job-market data, labour-market reports, some professional-body standards) may not be freely obtainable — sourcing plan needed in Phase 2/3 |
| Model access | GPT-4.1/GPT-5-class and Llama 3 access depends on licensing/API availability at build time |
| Evaluation validity | 18 claimed research contributions each need a defensible evaluation method — this should be mapped explicitly before Phase 9 (Testing) |
| Institutional data / ethics | Real curricula and institutional data for benchmarking will likely require data-sharing agreements and possibly ethics approval |

These are logged, not resolved, in Phase 1 — they carry forward for handling in the relevant later phase.

---

## 11. Phase 1 Sign-off

This document defines the requirements baseline. Per the master prompt's process, Phase 2 (System Architecture Design) begins on approval of this phase.
