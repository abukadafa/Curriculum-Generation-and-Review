import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";

interface Finding {
  category: string;
  severity: string;
  description: string;
  reason: string;
  supporting_standard?: string | null;
  evidence?: string | null;
  confidence: number;
  recommendation?: string | null;
  alternative_recommendation?: string | null;
}

interface Classification {
  course_code?: string | null;
  outcome_text: string;
  label: "aligned" | "partially_aligned" | "not_aligned";
  confidence: number;
  matched_descriptor_id?: string | null;
  matched_descriptor_text?: string | null;
}

interface ReviewReport {
  id: string;
  curriculum_id: string;
  overall_score: number | null;
  summary: string | null;
  findings: Finding[];
  classifications: Classification[];
  created_at: string;
}

const severityColor: Record<string, string> = {
  high: "bg-caution text-white",
  medium: "bg-caution-light text-caution",
  low: "bg-verified-light text-verified",
};

const labelStyle: Record<string, string> = {
  aligned: "bg-verified-light text-verified",
  partially_aligned: "bg-caution-light text-caution",
  not_aligned: "bg-caution text-white",
};

const labelText: Record<string, string> = {
  aligned: "Aligned",
  partially_aligned: "Partially aligned",
  not_aligned: "Not aligned",
};

const FRAMEWORK_OPTIONS = [
  "NUC BMAS",
  "NUC CCMAS",
  "COREN",
  "ICAN",
  "NBTE",
  "CPN",
  "ABET",
  "UNESCO ESD",
  "Bologna Process",
  "NDPA 2023",
  "NITDA / NAIS",
  "ISO/IEC 42001",
  "ISO/IEC TR 24028",
  "ISO/IEC 25010",
  "ISO/IEC 23053",
];

export default function Review() {
  const [searchParams] = useSearchParams();
  const curriculumIdFromUrl = searchParams.get("curriculum_id") || "";

  const [curriculumId, setCurriculumId] = useState(curriculumIdFromUrl);
  const [rawText, setRawText] = useState("");
  const [mode, setMode] = useState<"existing" | "paste">(curriculumIdFromUrl ? "existing" : "existing");
  const [reports, setReports] = useState<ReviewReport[]>([]);
  const [frameworks, setFrameworks] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleFramework = (fw: string) => {
    setFrameworks((prev) => (prev.includes(fw) ? prev.filter((f) => f !== fw) : [...prev, fw]));
  };

  const loadReports = async (id: string) => {
    if (!id) return;
    const data = await api.listReviews(id);
    setReports(data);
  };

  useEffect(() => {
    if (curriculumIdFromUrl) loadReports(curriculumIdFromUrl);
  }, [curriculumIdFromUrl]);

  const runReview = async () => {
    setError(null);
    setLoading(true);
    try {
      const payload =
        mode === "existing"
          ? { curriculum_id: curriculumId, target_frameworks: frameworks }
          : { raw_curriculum_text: rawText, target_frameworks: frameworks };
      const report = await api.runReview(payload);
      setReports((prev) => [report, ...prev]);
      if (mode === "existing") setCurriculumId(curriculumId);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="mb-1 font-display text-2xl font-semibold text-ink">Curriculum review</h1>
      <p className="mb-6 text-sm text-ink-light/80">
        Detects outdated content, missing outcomes, weak assessments, and accreditation gaps
        against the ingested standards corpus.
      </p>

      <div className="mb-6 rounded-sm border border-line bg-white p-6">
        <div className="mb-4 flex gap-2">
          <button
            onClick={() => setMode("existing")}
            className={`rounded-sm px-3 py-1.5 text-xs ${
              mode === "existing" ? "bg-ink text-paper" : "border border-line text-ink-light/80"
            }`}
          >
            Review a generated curriculum
          </button>
          <button
            onClick={() => setMode("paste")}
            className={`rounded-sm px-3 py-1.5 text-xs ${
              mode === "paste" ? "bg-ink text-paper" : "border border-line text-ink-light/80"
            }`}
          >
            Paste external curriculum text
          </button>
        </div>

        {mode === "existing" ? (
          <input
            value={curriculumId}
            onChange={(e) => setCurriculumId(e.target.value)}
            placeholder="Curriculum ID"
            className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
          />
        ) : (
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={6}
            placeholder="Paste the curriculum text to review…"
            className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
          />
        )}

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
            Target frameworks for review
          </label>
          <div className="flex flex-wrap gap-2">
            {FRAMEWORK_OPTIONS.map((fw) => (
              <button
                type="button"
                key={fw}
                onClick={() => toggleFramework(fw)}
                className={`rounded-sm border px-2.5 py-1 font-mono text-[11px] ${
                  frameworks.includes(fw)
                    ? "border-ink bg-ink text-paper"
                    : "border-line text-ink-light/80 hover:border-ink"
                }`}
              >
                {fw}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="mt-2 text-xs text-caution">{error}</p>}

        <button
          onClick={runReview}
          disabled={loading || (mode === "existing" ? !curriculumId : !rawText)}
          className="mt-4 rounded-sm bg-ink px-4 py-2 text-sm text-paper hover:bg-ink-light disabled:opacity-50"
        >
          {loading ? "Analyzing…" : "Run review"}
        </button>
      </div>

      {reports.map((report) => (
        <div key={report.id} className="mb-6 rounded-sm border border-line bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm text-ink-light">{report.summary}</p>
            {report.overall_score !== null && (
              <div className="text-right">
                <div className="font-display text-xl text-ink">
                  {report.overall_score?.toFixed(0)}
                </div>
                <div className="font-mono text-[10px] uppercase tracking-wide text-ink-light/65">
                  overall score
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3">
            {report.findings.map((f, i) => (
              <div key={i} className="rounded-sm border border-line p-3">
                <div className="mb-1 flex items-center gap-2">
                  <span
                    className={`rounded-sm px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                      severityColor[f.severity] || "bg-line text-ink"
                    }`}
                  >
                    {f.severity}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wide text-ink-light/65">
                    {f.category.replace(/_/g, " ")}
                  </span>
                  <span className="ml-auto font-mono text-[10px] text-ink-light/60">
                    confidence {(f.confidence * 100).toFixed(0)}%
                  </span>
                </div>
                <p className="mb-1 text-sm text-ink">{f.description}</p>
                <p className="mb-1 text-xs text-ink-light/80">{f.reason}</p>
                {f.evidence && (
                  <blockquote className="mb-1 border-l border-line pl-2 font-mono text-xs italic text-ink-light/72">
                    "{f.evidence}"
                  </blockquote>
                )}
                {f.recommendation && (
                  <p className="text-xs text-verified">→ {f.recommendation}</p>
                )}
              </div>
            ))}
            {report.findings.length === 0 && (
              <p className="text-sm text-ink-light/65">No issues found.</p>
            )}
          </div>

          {report.classifications && report.classifications.length > 0 && (
            <div className="mt-6 border-t border-line pt-4">
              <p className="mb-1 font-mono text-[10px] uppercase tracking-wide text-ink-light/65">
                Compliance classification — outcome vs. matched descriptor
              </p>
              <p className="mb-3 text-xs text-ink-light/72">
                Each learning outcome checked one-to-one against the closest descriptor in the
                standards corpus for the selected frameworks.
              </p>
              <div className="space-y-2">
                {report.classifications.map((c, i) => (
                  <div key={i} className="rounded-sm border border-line p-3">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className={`rounded-sm px-1.5 py-0.5 font-mono text-[10px] uppercase ${labelStyle[c.label] || "bg-line text-ink"}`}>
                        {labelText[c.label] || c.label}
                      </span>
                      {c.course_code && (
                        <span className="font-mono text-[10px] uppercase tracking-wide text-ink-light/65">
                          {c.course_code}
                        </span>
                      )}
                      {c.matched_descriptor_id && (
                        <span className="rounded-sm bg-ink px-1.5 py-0.5 font-mono text-[10px] text-paper">
                          {c.matched_descriptor_id}
                        </span>
                      )}
                      <span className="ml-auto font-mono text-[10px] text-ink-light/60">
                        confidence {(c.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                    <p className="mb-1 text-sm text-ink">{c.outcome_text}</p>
                    {c.matched_descriptor_text && (
                      <blockquote className="border-l border-line pl-2 font-mono text-xs italic text-ink-light/72">
                        "{c.matched_descriptor_text}"
                      </blockquote>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
