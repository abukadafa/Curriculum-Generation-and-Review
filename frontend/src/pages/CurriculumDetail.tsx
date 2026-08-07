import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api";
import EvidenceCard from "../components/EvidenceCard";
import { useAuth } from "../context/AuthContext";

// Mirrors backend/app/routers/curricula.py -- keep these two in sync.
const EDITOR_ROLES = [
  "super_administrator",
  "curriculum_developer",
  "academic_planner",
  "institution_administrator",
  "faculty_administrator",
  "department_administrator",
];
const APPROVER_ROLES = [
  "super_administrator",
  "institution_administrator",
  "faculty_administrator",
  "department_administrator",
  "accreditation_officer",
  "quality_assurance_officer",
];
const STATUS_TRANSITIONS: Record<string, { to: string; label: string; roles: string[] }[]> = {
  draft: [{ to: "in_review", label: "Submit for review", roles: EDITOR_ROLES }],
  in_review: [
    { to: "approved", label: "Approve", roles: APPROVER_ROLES },
    { to: "draft", label: "Send back for revision", roles: [...EDITOR_ROLES, ...APPROVER_ROLES] },
  ],
  approved: [{ to: "draft", label: "Reopen for revision", roles: APPROVER_ROLES }],
};

interface Course {
  code?: string;
  title: string;
  credit_units?: number;
  contact_hours?: number;
  semester?: string;
  prerequisites?: string[];
  description?: string;
  learning_outcomes?: string[];
  teaching_methods?: string[];
  assessment_strategy?: string;
}

interface Curriculum {
  id: string;
  title: string;
  discipline: string;
  level: string;
  status: string;
  quality_score: number | null;
  generated_content: {
    programme_philosophy?: string;
    vision?: string;
    mission?: string;
    programme_objectives?: string[];
    graduate_attributes?: string[];
    programme_outcomes?: string[];
    courses?: Course[];
    admission_requirements?: string;
    graduation_requirements?: string;
    competencies?: string[];
  };
  explanations: Record<string, any> | null;
}

function ListSection({ title, items }: { title: string; items?: string[] }) {
  if (!items || items.length === 0) return null;
  return (
    <div>
      <h3 className="mb-1.5 font-mono text-[11px] uppercase tracking-wide text-ink-light/65">
        {title}
      </h3>
      <ul className="list-inside list-disc space-y-1 text-sm text-ink-light">
        {items.map((it, i) => (
          <li key={i}>{it}</li>
        ))}
      </ul>
    </div>
  );
}

export default function CurriculumDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [curriculum, setCurriculum] = useState<Curriculum | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState<number | null>(null);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [feedbackSent, setFeedbackSent] = useState(false);

  useEffect(() => {
    if (!id) return;
    api
      .getCurriculum(id)
      .then(setCurriculum)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const runReview = async () => {
    if (!id || !curriculum) return;
    setReviewing(true);
    try {
      const sources = (curriculum.explanations || {})["_retrieved_sources"] || [];
      const frameworks = Array.from(new Set(sources.map((s: any) => s.framework).filter(Boolean))) as string[];
      await api.runReview({ curriculum_id: id, target_frameworks: frameworks });
      window.location.href = `/review?curriculum_id=${id}`;
    } catch (err: any) {
      setError(err.message);
    } finally {
      setReviewing(false);
    }
  };

  const transitionStatus = async (to: string) => {
    if (!id) return;
    setStatusUpdating(true);
    setError(null);
    try {
      const updated = await api.updateCurriculum(id, { status: to });
      setCurriculum(updated);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setStatusUpdating(false);
    }
  };

  const sendFeedback = async () => {
    if (!id) return;
    try {
      await api.submitFeedback({
        curriculum_id: id,
        rating: feedbackRating,
        comment: feedbackComment,
      });
      setFeedbackSent(true);
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) return <p className="text-sm text-ink-light/72">Loading…</p>;
  if (error) return <p className="text-sm text-caution">{error}</p>;
  if (!curriculum) return null;

  const content = curriculum.generated_content;
  const explanations = curriculum.explanations || {};
  const sources = explanations["_retrieved_sources"] || [];

  return (
    <div>
      <Link to="/" className="mb-4 inline-block text-xs text-ink-light/72 hover:text-ink">
        ← All curricula
      </Link>

      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">{curriculum.title}</h1>
          <p className="text-sm text-ink-light/72">
            {curriculum.discipline} · {curriculum.level} · {curriculum.status}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {curriculum.quality_score !== null && (
            <div className="text-right">
              <div className="font-display text-2xl text-ink">
                {curriculum.quality_score?.toFixed(0)}
              </div>
              <div className="font-mono text-[10px] uppercase tracking-wide text-ink-light/65">
                quality score
              </div>
            </div>
          )}
          {(STATUS_TRANSITIONS[curriculum.status] || [])
            .filter((t) => !!user && t.roles.includes(user.role))
            .map((t) => (
              <button
                key={t.to}
                onClick={() => transitionStatus(t.to)}
                disabled={statusUpdating}
                className="rounded-sm border border-line px-3 py-2 text-xs text-ink-light hover:border-ink hover:text-ink disabled:opacity-50"
              >
                {statusUpdating ? "Updating…" : t.label}
              </button>
            ))}
          <button
            onClick={runReview}
            disabled={reviewing}
            className="rounded-sm border border-ink px-3 py-2 text-xs text-ink hover:bg-ink hover:text-paper disabled:opacity-50"
          >
            {reviewing ? "Reviewing…" : "Run review"}
          </button>
        </div>
      </div>

      {sources.length > 0 && (
        <div className="mb-6 rounded-sm bg-verified-light p-3">
          <p className="font-mono text-[11px] uppercase tracking-wide text-verified">
            Grounded in {sources.length} retrieved source passage{sources.length !== 1 ? "s" : ""}:{" "}
            {sources.map((s: any) => s.title).join(", ")}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {content.programme_philosophy && (
            <div>
              <h3 className="mb-1.5 font-mono text-[11px] uppercase tracking-wide text-ink-light/65">
                Philosophy
              </h3>
              <p className="text-sm text-ink-light">{content.programme_philosophy}</p>
            </div>
          )}
          {content.vision && (
            <div>
              <h3 className="mb-1.5 font-mono text-[11px] uppercase tracking-wide text-ink-light/65">
                Vision
              </h3>
              <p className="text-sm text-ink-light">{content.vision}</p>
            </div>
          )}
          {content.mission && (
            <div>
              <h3 className="mb-1.5 font-mono text-[11px] uppercase tracking-wide text-ink-light/65">
                Mission
              </h3>
              <p className="text-sm text-ink-light">{content.mission}</p>
            </div>
          )}

          <ListSection title="Programme objectives" items={content.programme_objectives} />
          <ListSection title="Graduate attributes" items={content.graduate_attributes} />
          <ListSection title="Programme outcomes" items={content.programme_outcomes} />
          <ListSection title="Competencies" items={content.competencies} />

          {content.courses && content.courses.length > 0 && (
            <div>
              <h3 className="mb-2 font-mono text-[11px] uppercase tracking-wide text-ink-light/65">
                Courses ({content.courses.length})
              </h3>
              <div className="space-y-3">
                {content.courses.map((c, i) => (
                  <div key={i} className="rounded-sm border border-line bg-white p-4">
                    <div className="mb-1 flex items-baseline justify-between">
                      <h4 className="font-display text-base text-ink">
                        {c.code ? `${c.code} — ` : ""}
                        {c.title}
                      </h4>
                      <span className="font-mono text-xs text-ink-light/72">
                        {c.credit_units ?? "?"} units · {c.semester ?? "?"}
                      </span>
                    </div>
                    {c.description && (
                      <p className="mb-2 text-sm text-ink-light">{c.description}</p>
                    )}
                    {c.learning_outcomes && c.learning_outcomes.length > 0 && (
                      <ul className="list-inside list-disc text-xs text-ink-light/90">
                        {c.learning_outcomes.map((o, j) => (
                          <li key={j}>{o}</li>
                        ))}
                      </ul>
                    )}
                    {c.assessment_strategy && (
                      <p className="mt-2 text-xs text-ink-light/72">
                        Assessment: {c.assessment_strategy}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-sm border border-line bg-white p-4">
            <h3 className="mb-2 font-mono text-[11px] uppercase tracking-wide text-ink-light/65">
              Give feedback on this curriculum
            </h3>
            {feedbackSent ? (
              <p className="text-sm text-verified">Thanks — this feeds the learning loop.</p>
            ) : (
              <div className="space-y-3">
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      onClick={() => setFeedbackRating(n)}
                      className={`h-8 w-8 rounded-sm border font-mono text-xs ${
                        feedbackRating === n
                          ? "border-ink bg-ink text-paper"
                          : "border-line text-ink-light/72"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <textarea
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  rows={2}
                  placeholder="Optional comment or correction"
                  className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
                />
                <button
                  onClick={sendFeedback}
                  className="rounded-sm bg-ink px-3 py-1.5 text-xs text-paper hover:bg-ink-light"
                >
                  Submit feedback
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="font-mono text-[11px] uppercase tracking-wide text-ink-light/65">
            Explainability
          </h3>
          {Object.entries(explanations)
            .filter(([key]) => key !== "_retrieved_sources")
            .map(([key, exp]: [string, any]) => (
              <div key={key}>
                <p className="mb-1 text-xs font-medium capitalize text-ink">
                  {key.replace(/_/g, " ")}
                </p>
                <EvidenceCard
                  reason={exp.reason}
                  supportingStandards={exp.supporting_standards}
                  confidence={exp.confidence}
                  evidence={exp.evidence}
                  alternativeRecommendation={exp.alternative_recommendation}
                  riskNote={exp.risk_note}
                />
              </div>
            ))}
          {Object.keys(explanations).filter((k) => k !== "_retrieved_sources").length === 0 && (
            <p className="text-xs text-ink-light/65">No explanation records available.</p>
          )}
        </div>
      </div>
    </div>
  );
}
