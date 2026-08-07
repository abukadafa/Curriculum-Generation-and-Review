import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";

interface CurriculumSummary {
  id: string;
  title: string;
  discipline: string;
  level: string;
  status: string;
  quality_score: number | null;
  created_at: string;
}

export default function Dashboard() {
  const [curricula, setCurricula] = useState<CurriculumSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listCurricula()
      .then(setCurricula)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Curricula</h1>
          <p className="text-sm text-ink-light/80">
            Generated and reviewed programmes, grounded in ingested standards.
          </p>
        </div>
        <Link
          to="/generate"
          className="rounded-sm bg-ink px-4 py-2 text-sm text-paper hover:bg-ink-light"
        >
          + Generate curriculum
        </Link>
      </div>

      {loading && <p className="text-sm text-ink-light/72">Loading…</p>}
      {error && <p className="text-sm text-caution">{error}</p>}

      {!loading && curricula.length === 0 && (
        <div className="rounded-sm border border-dashed border-line bg-white p-10 text-center">
          <p className="text-sm text-ink-light/80">
            No curricula yet. Generate one to get started — it will be grounded in whatever
            standards documents have been ingested under "Standards".
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {curricula.map((c) => (
          <Link
            key={c.id}
            to={`/curricula/${c.id}`}
            className="block rounded-sm border border-line bg-white p-4 transition-colors hover:border-ink"
          >
            <div className="mb-2 flex items-start justify-between gap-2">
              <h2 className="font-display text-base font-semibold leading-snug text-ink">
                {c.title}
              </h2>
              {c.quality_score !== null && (
                <span
                  className={`shrink-0 rounded-sm px-1.5 py-0.5 font-mono text-[10px] ${
                    c.quality_score >= 60
                      ? "bg-verified-light text-verified"
                      : "bg-caution-light text-caution"
                  }`}
                >
                  {c.quality_score.toFixed(0)}
                </span>
              )}
            </div>
            <p className="text-xs text-ink-light/72">
              {c.discipline} · {c.level}
            </p>
            <p className="mt-2 font-mono text-[10px] uppercase tracking-wide text-ink-light/65">
              {c.status}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
