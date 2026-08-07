import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";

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

export default function Generate() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "",
    discipline: "",
    level: "undergraduate",
    institution: "",
    duration_years: 4,
    notes: "",
  });
  const [frameworks, setFrameworks] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleFramework = (fw: string) => {
    setFrameworks((prev) => (prev.includes(fw) ? prev.filter((f) => f !== fw) : [...prev, fw]));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await api.generateCurriculum({
        ...form,
        target_frameworks: frameworks,
      });
      navigate(`/curricula/${result.id}`);
    } catch (err: any) {
      setError(err.message || "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-1 font-display text-2xl font-semibold text-ink">Generate a curriculum</h1>
      <p className="mb-6 text-sm text-ink-light/80">
        Output is grounded in whatever standards documents have been ingested for the frameworks
        you select below. Generation with no matching standards will run at low confidence — see
        the Standards page to ingest source material first.
      </p>

      <form onSubmit={onSubmit} className="space-y-5 rounded-sm border border-line bg-white p-6">
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
            Programme title
          </label>
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. BSc Computer Science"
            className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
              Discipline
            </label>
            <input
              required
              value={form.discipline}
              onChange={(e) => setForm({ ...form, discipline: e.target.value })}
              placeholder="e.g. Computer Science"
              className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
              Level
            </label>
            <select
              value={form.level}
              onChange={(e) => setForm({ ...form, level: e.target.value })}
              className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
            >
              <option value="undergraduate">Undergraduate</option>
              <option value="postgraduate">Postgraduate</option>
              <option value="TVET">TVET</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
              Institution (optional)
            </label>
            <input
              value={form.institution}
              onChange={(e) => setForm({ ...form, institution: e.target.value })}
              className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
              Duration (years)
            </label>
            <input
              type="number"
              min={1}
              max={8}
              value={form.duration_years}
              onChange={(e) => setForm({ ...form, duration_years: Number(e.target.value) })}
              className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
            Target frameworks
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

        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
            Additional notes (optional)
          </label>
          <textarea
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            rows={3}
            className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
            placeholder="e.g. emphasis on AI/ML electives, industry placement in year 3"
          />
        </div>

        {error && <p className="text-xs text-caution">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-sm bg-ink py-2.5 text-sm text-paper hover:bg-ink-light disabled:opacity-50"
        >
          {loading ? "Generating…" : "Generate curriculum"}
        </button>
      </form>
    </div>
  );
}
