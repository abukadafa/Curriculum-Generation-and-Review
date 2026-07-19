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

interface ReviewReport {
  id: string;
  curriculum_id: string;
  overall_score: number | null;
  summary: string | null;
  findings: Finding[];
  created_at: string;
}

const severityColor: Record<string, string> = {
  high: "bg-caution text-white",
  medium: "bg-caution-light text-caution",
  low: "bg-verified-light text-verified",
};

export default function Review() {
  const [searchParams] = useSearchParams();
  const curriculumIdFromUrl = searchParams.get("curriculum_id") || "";

  const [curriculumId, setCurriculumId] = useState(curriculumIdFromUrl);
  const [rawText, setRawText] = useState("");
  const [mode, setMode] = useState<"existing" | "paste">(curriculumIdFromUrl ? "existing" : "existing");
  const [reports, setReports] = useState<ReviewReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
          ? { curriculum_id: curriculumId, target_frameworks: [] }
          : { raw_curriculum_text: rawText, target_frameworks: [] };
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
      <h1 className="mb-1 font-display text-2xl font-medium text-ink">Curriculum review</h1>
      <p className="mb-6 text-sm text-ink-light/70">
        Detects outdated content, missing outcomes, weak assessments, and accreditation gaps
        against the ingested standards corpus.
      </p>

      <div className="mb-6 rounded-sm border border-line bg-white p-6">
        <div className="mb-4 flex gap-2">
          <button
            onClick={() => setMode("existing")}
            className={`rounded-sm px-3 py-1.5 text-xs ${
              mode === "existing" ? "bg-ink text-paper" : "border border-line text-ink-light/70"
            }`}
          >
            Review a generated curriculum
          </button>
          <button
            onClick={() => setMode("paste")}
            className={`rounded-sm px-3 py-1.5 text-xs ${
              mode === "paste" ? "bg-ink text-paper" : "border border-line text-ink-light/70"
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
                <div className="font-mono text-[10px] uppercase tracking-wide text-ink-light/50">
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
                  <span className="font-mono text-[10px] uppercase tracking-wide text-ink-light/50">
                    {f.category.replace(/_/g, " ")}
                  </span>
                  <span className="ml-auto font-mono text-[10px] text-ink-light/40">
                    confidence {(f.confidence * 100).toFixed(0)}%
                  </span>
                </div>
                <p className="mb-1 text-sm text-ink">{f.description}</p>
                <p className="mb-1 text-xs text-ink-light/70">{f.reason}</p>
                {f.evidence && (
                  <blockquote className="mb-1 border-l border-line pl-2 font-mono text-xs italic text-ink-light/60">
                    "{f.evidence}"
                  </blockquote>
                )}
                {f.recommendation && (
                  <p className="text-xs text-verified">→ {f.recommendation}</p>
                )}
              </div>
            ))}
            {report.findings.length === 0 && (
              <p className="text-sm text-ink-light/50">No issues found.</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
