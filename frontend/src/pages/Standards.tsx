import { useEffect, useState } from "react";
import { api } from "../api";

interface StandardDoc {
  id: string;
  title: string;
  framework: string;
  source_type: string;
  discipline?: string;
  raw_text_length: number;
  created_at: string;
}

export default function Standards() {
  const [docs, setDocs] = useState<StandardDoc[]>([]);
  const [title, setTitle] = useState("");
  const [framework, setFramework] = useState("NUC BMAS");
  const [discipline, setDiscipline] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => api.listStandards().then(setDocs).catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  const onUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", title);
      formData.append("framework", framework);
      if (discipline) formData.append("discipline", discipline);
      await api.uploadStandard(formData);
      setTitle("");
      setFile(null);
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <h1 className="mb-1 font-display text-2xl font-medium text-ink">Standards corpus</h1>
      <p className="mb-6 text-sm text-ink-light/70">
        Documents ingested here are chunked, embedded, and retrieved to ground generation and
        review. Generation confidence for a section is only as good as the corpus behind it.
      </p>

      <form
        onSubmit={onUpload}
        className="mb-8 space-y-4 rounded-sm border border-line bg-white p-6"
      >
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/60">
            Document title
          </label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. NUC BMAS Computer Science 2022"
            className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/60">
              Framework
            </label>
            <input
              required
              value={framework}
              onChange={(e) => setFramework(e.target.value)}
              className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/60">
              Discipline (optional)
            </label>
            <input
              value={discipline}
              onChange={(e) => setDiscipline(e.target.value)}
              className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/60">
            File (PDF, DOCX, or text)
          </label>
          <input
            type="file"
            required
            accept=".pdf,.docx,.txt,.md,.html,.csv,.json,.xml"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full text-sm"
          />
        </div>
        {error && <p className="text-xs text-caution">{error}</p>}
        <button
          type="submit"
          disabled={uploading}
          className="rounded-sm bg-ink px-4 py-2 text-sm text-paper hover:bg-ink-light disabled:opacity-50"
        >
          {uploading ? "Ingesting…" : "Ingest document"}
        </button>
      </form>

      <div className="space-y-2">
        {docs.map((d) => (
          <div
            key={d.id}
            className="flex items-center justify-between rounded-sm border border-line bg-white px-4 py-3"
          >
            <div>
              <p className="text-sm text-ink">{d.title}</p>
              <p className="font-mono text-[10px] uppercase tracking-wide text-ink-light/50">
                {d.framework} · {d.source_type} {d.discipline ? `· ${d.discipline}` : ""}
              </p>
            </div>
            <span className="font-mono text-xs text-ink-light/50">
              {d.raw_text_length.toLocaleString()} chars
            </span>
          </div>
        ))}
        {docs.length === 0 && (
          <p className="text-sm text-ink-light/50">No standards documents ingested yet.</p>
        )}
      </div>
    </div>
  );
}
