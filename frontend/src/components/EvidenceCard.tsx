interface EvidenceCardProps {
  reason: string;
  supportingStandards?: string[];
  confidence: number; // 0.0 - 1.0
  evidence?: string[];
  alternativeRecommendation?: string | null;
  riskNote?: string | null;
}

function ConfidenceDial({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const isLow = value < 0.5;
  const color = isLow ? "#B0421F" : "#1E8E5A";
  const circumference = 2 * Math.PI * 16;
  const offset = circumference * (1 - value);

  return (
    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
      <svg width="40" height="40" viewBox="0 0 40 40" className="-rotate-90">
        <circle cx="20" cy="20" r="16" fill="none" stroke="#DCE3DD" strokeWidth="3" />
        <circle
          cx="20"
          cy="20"
          r="16"
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute font-mono text-[10px] font-medium" style={{ color }}>
        {pct}
      </span>
    </div>
  );
}

export default function EvidenceCard({
  reason,
  supportingStandards = [],
  confidence,
  evidence = [],
  alternativeRecommendation,
  riskNote,
}: EvidenceCardProps) {
  const isLow = confidence < 0.5;
  return (
    <div
      className={`flex gap-3 rounded-sm border-l-2 bg-white p-4 ${
        isLow ? "border-caution" : "border-verified"
      }`}
    >
      <ConfidenceDial value={confidence} />
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-sm leading-relaxed text-ink-light">{reason}</p>

        {supportingStandards.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {supportingStandards.map((s, i) => (
              <span
                key={i}
                className="rounded-sm bg-ink px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-paper"
              >
                {s}
              </span>
            ))}
          </div>
        )}

        {evidence.map((e, i) => (
          <blockquote
            key={i}
            className="border-l border-line pl-2 font-mono text-xs italic text-ink-light/80"
          >
            "{e}"
          </blockquote>
        ))}

        {alternativeRecommendation && (
          <p className="text-xs text-ink-light/90">
            <span className="font-medium text-ink">Alternative: </span>
            {alternativeRecommendation}
          </p>
        )}

        {riskNote && (
          <p className="text-xs text-caution">
            <span className="font-medium">Risk: </span>
            {riskNote}
          </p>
        )}

        {isLow && (
          <p className="text-[11px] font-medium uppercase tracking-wide text-caution">
            Low confidence — verify against source standards before relying on this
          </p>
        )}
      </div>
    </div>
  );
}
