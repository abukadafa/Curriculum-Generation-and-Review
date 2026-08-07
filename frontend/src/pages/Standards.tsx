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

interface Descriptor {
  id: string;
  descriptor_id: string;
  text: string;
  framework: string;
  discipline?: string;
}

// Regulatory/standards bodies the platform is designed against (research proposal
// Section 11: accreditation, data-protection, AI-governance, and ISO/IEC instruments).
const FRAMEWORK_SUGGESTIONS = [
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

export default function Standards() {
  const [docs, setDocs] = useState<StandardDoc[]>([]);
  const [title, setTitle] = useState("");
  const [framework, setFramework] = useState("NUC BMAS");
  const [discipline, setDiscipline] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedDoc, setExpandedDoc] = useState<string | null>(null);
  const [descriptors, setDescriptors] = useState<Record<string, Descriptor[]>>({});
  const [loadingDescriptors, setLoadingDescriptors] = useState(false);

  const toggleDescriptors = async (docId: string) => {
    if (expandedDoc === docId) {
      setExpandedDoc(null);
      return;
    }
    setExpandedDoc(docId);
    if (!descriptors[docId]) {
      setLoadingDescriptors(true);
      try {
        const data = await api.listDescriptors(docId);
        setDescriptors((prev) => ({ ...prev, [docId]: data }));
      } catch {
        setDescriptors((prev) => ({ ...prev, [docId]: [] }));
      } finally {
        setLoadingDescriptors(false);
      }
    }
  };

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
      <h1 className="mb-1 font-display text-2xl font-semibold text-ink">Standards corpus</h1>
      <p className="mb-6 text-sm text-ink-light/80">
        Documents ingested here are chunked, embedded, and retrieved to ground generation and
        review. Generation confidence for a section is only as good as the corpus behind it.
      </p>

      <form
        onSubmit={onUpload}
        className="mb-8 space-y-4 rounded-sm border border-line bg-white p-6"
      >
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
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
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
              Framework
            </label>
            <input
              required
              value={framework}
              onChange={(e) => setFramework(e.target.value)}
              list="framework-suggestions"
              className="w-full rounded-sm border border-line px-3 py-2 text-sm focus:border-ink"
            />
            <datalist id="framework-suggestions">
              {FRAMEWORK_SUGGESTIONS.map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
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
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-light/72">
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
          <div key={d.id} className="rounded-sm border border-line bg-white">
            <button
              type="button"
              onClick={() => toggleDescriptors(d.id)}
              className="flex w-full items-center justify-between px-4 py-3 text-left"
            >
              <div>
                <p className="text-sm text-ink">{d.title}</p>
                <p className="font-mono text-[10px] uppercase tracking-wide text-ink-light/65">
                  {d.framework} · {d.source_type} {d.discipline ? `· ${d.discipline}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-ink-light/65">
                  {d.raw_text_length.toLocaleString()} chars
                </span>
                <span className="text-xs text-ink-light/72">
                  {expandedDoc === d.id ? "Hide descriptors" : "View descriptors"}
                </span>
              </div>
            </button>
            {expandedDoc === d.id && (
              <div className="border-t border-line bg-paper/60 px-4 py-3">
                {loadingDescriptors && !descriptors[d.id] ? (
                  <p className="text-xs text-ink-light/65">Loading extracted descriptors…</p>
                ) : (descriptors[d.id] || []).length === 0 ? (
                  <p className="text-xs text-ink-light/65">
                    No discrete descriptors were extracted from this document (it may be narrative
                    rather than requirement-structured text).
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {(descriptors[d.id] || []).map((desc) => (
                      <li key={desc.id} className="flex gap-2 text-xs">
                        <span className="shrink-0 rounded-sm bg-ink px-1.5 py-0.5 font-mono text-[10px] text-paper">
                          {desc.descriptor_id}
                        </span>
                        <span className="text-ink-light/90">{desc.text}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        ))}
        {docs.length === 0 && (
          <p className="text-sm text-ink-light/65">No standards documents ingested yet.</p>
        )}
      </div>
    </div>
  );
}
