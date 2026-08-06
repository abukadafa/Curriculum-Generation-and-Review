# Phase 2 addition: descriptor-level compliance classification

This note documents what changed in the codebase in response to the revised PhD proposal
(`ACE24240010_Abubakar_Bello_PhD_Artificial_Intelligence.docx`), and why, so the mapping from
research document to code isn't left implicit.

## What the revision added to the research

The revision is explicit, partly as a seminar follow-up, that the system is a **two-stage**
pipeline (Section 10.7) with two architecturally distinct components:

1. A fine-tuned **decoder** model (LLaMA 3) for open-ended curriculum drafting.
2. A separately fine-tuned **encoder-only** model (DeBERTa-v3) for compliance classification —
   interacted with via a structured, non-generative contract, not a prompt (Section 10.8,
   "Template B"): given a learning-outcome statement and a candidate accreditation descriptor,
   output `{label: aligned | partially_aligned | not_aligned, confidence, matched_descriptor_id}`.

Section 11 also broadened the regulatory framing beyond the original proposal's NUC/COREN/
ICAN/NBTE/UNESCO/Bologna list to explicitly name CPN, the NDPA 2023 and NDPC, NITDA and the
National AI Strategy (NAIS), NCAIR, and four ISO/IEC instruments (42001, TR 24028, 25010, 23053).

## What changed in the codebase

Before this change, review/gap-analysis was a single undifferentiated LLM call producing
free-text "findings" — there was no discrete, citable descriptor object to match a learning
outcome against, and no tri-label contract.

Added:
- `StandardDescriptor` (`app/models.py`) — a discrete, citable requirement/competency statement
  extracted from an ingested standards document, each with a stable `descriptor_id`.
- `rag.extract_descriptors()` (`app/rag.py`) — LLM-based extraction of those descriptors at
  ingestion time; best-effort, never blocks the existing RAG chunking/indexing path.
- `ComplianceClassification` (`app/models.py`) and `app/agents/classification.py` — the
  persisted, and generated, form of Template B: one classification per learning outcome per
  review, matched against the descriptor pool for the review's target frameworks.
- `GET /standards/{id}/descriptors`, and `classifications` on `ReviewReportOut` — API surface
  for the above.
- Frontend: an expandable descriptor list on the Standards page, a framework suggestion list
  reflecting the Section 11 additions, and a compliance-classification panel on the Review page.

## What this is, and isn't

`app/agents/classification.py` calls the same general-purpose LLM used for generation and
review (`app/llm.py`), not a fine-tuned DeBERTa-v3 checkpoint — building the labelled corpus and
fine-tuning that checkpoint is Objectives 2–3 of the research, not something a software build
substitutes for. The module is written specifically so that boundary is a clean seam:
`classify_outcomes(outcomes, descriptors)` is the only function a real fine-tuned classifier
would need to replace, with the same input/output contract already in place end-to-end (data
model, persistence, API, UI). Until then, its output should be read as an LLM-based baseline —
useful for exercising the pipeline and for producing the same category of evaluation data
Section 12.7 calls for, but not a claim of the classifier accuracy the fine-tuned model is
expected to achieve.
