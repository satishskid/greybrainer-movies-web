"use client";

import { useState } from "react";
import { Check, Share2, ArrowDown } from "lucide-react";
import type { SiteArticle, CraftCriterionResult } from "@/lib/articleTypes";

interface Props {
  article: SiteArticle;
  publishedDate: string | null;
}

const ORDERED_CRITERIA: Array<[string, string, "Screenplay" | "Editing"]> = [
  ["motivation", "Character motivation", "Screenplay"],
  ["causality", "Causal coherence", "Screenplay"],
  ["payoff", "Setup and payoff", "Screenplay"],
  ["dialogue", "Dialogue function", "Screenplay"],
  ["continuity", "Continuity", "Editing"],
  ["information", "Information flow", "Editing"],
  ["rhythm", "Rhythm and intent", "Editing"],
  ["transitions", "Transitions", "Editing"],
];

const LAYER_COLORS = ["#b62b35", "#c2871e", "#0e7c7b"];

export function CreativeVerdictCard({ article, publishedDate }: Props) {
  const [copied, setCopied] = useState(false);

  const finding = article.searchHeadline || article.verdict || article.excerpt;
  const cardImage = article.posterImageUrl || article.coverImageUrl;
  const isLandscapeThumb = !article.posterImageUrl && !!article.coverImageUrl;
  const layers = article.layers ?? [];
  const criteria = article.craftmatics ?? [];

  const craftRows: Array<{ id: string; label: string; group: "Screenplay" | "Editing"; score: number | null; item?: CraftCriterionResult }> =
    ORDERED_CRITERIA.map(([id, label, group]) => {
      const found = criteria.find((c) => c.id === id);
      const valid =
        found &&
        found.status === "reviewed" &&
        typeof found.score === "number" &&
        Number.isInteger(found.score) &&
        found.score >= 0 &&
        found.score <= 4 &&
        !!found.evidence;
      return { id, label, group, score: valid ? found.score! : null, item: found };
    });

  const scoredRows = craftRows.filter((r) => r.score !== null);
  const topRevisionRow = [...scoredRows]
    .filter((r) => r.item?.improvement)
    .sort((a, b) => (a.score ?? 4) - (b.score ?? 4))[0];

  const handleCopy = async () => {
    const shareUrl = `https://movies.greybrain.in/reviews/${article.slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <section
      aria-label="The Creative Verdict summary card"
      className="overflow-hidden rounded-2xl border border-slate-700/80 bg-[#FAF7F2] text-[#14181F] shadow-2xl"
    >
      {/* Signature Masthead */}
      <div className="border-t-4 border-[#B62B35] bg-[#0B0F17] px-5 py-3 text-white flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="font-bold tracking-[0.14em] text-sm text-white">GREYBRAINER</span>
          <span className="hidden sm:inline text-[11px] uppercase tracking-[0.16em] text-slate-400">
            Film Intelligence
          </span>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#E6B86A]">
          The Creative Verdict
        </span>
      </div>

      {/* Main Card Body */}
      <div className="p-5 sm:p-7">
        {/* Identity + Takeaway */}
        <div className={`grid gap-5 ${cardImage ? (isLandscapeThumb ? "sm:grid-cols-[180px_1fr]" : "sm:grid-cols-[120px_1fr]") : ""}`}>
          {cardImage && (
            <img
              src={cardImage}
              alt={`${article.title} artwork`}
              width={isLandscapeThumb ? 180 : 120}
              height={isLandscapeThumb ? 112 : 180}
              className={`${isLandscapeThumb ? "aspect-[16/10] w-full sm:w-[180px]" : "aspect-[2/3] w-24 sm:w-[120px]"} rounded-lg object-cover shadow-md`}
            />
          )}
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.15em] text-[#B62B35]">
              Beyond the Star Rating{article.year ? ` · ${article.year}` : ""}
            </p>
            <h1 className="mt-1.5 font-serif text-2xl sm:text-4xl font-bold leading-tight text-[#0D1117]">
              {article.title}
            </h1>
            {finding && (
              <div className="mt-3 border-l-[3px] border-[#B62B35] pl-3.5">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#646B73]">
                  The Takeaway
                </p>
                <p className="mt-0.5 text-sm sm:text-[15px] leading-relaxed font-medium text-[#1F242D]">
                  {finding}
                </p>
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#596069]">
              {article.cast && <span><strong>Featuring:</strong> {article.cast}</span>}
              {publishedDate && <span>Published {publishedDate}</span>}
            </div>
          </div>
        </div>

        {/* Three-Layer Macro Scores */}
        {layers.length > 0 && (
          <div className="mt-6 grid gap-4 border-t border-[#E4DDD2] pt-5 sm:grid-cols-3">
            {layers.map((layer, idx) => (
              <div key={layer.label}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-[#232933]">{layer.label}</span>
                  <span className="font-mono text-base font-bold text-[#0D1117] tabular-nums">
                    {Number(layer.score).toFixed(1)}
                    <span className="text-[11px] font-normal text-[#68707A]">/10</span>
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E6E0D6]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, Math.max(0, layer.score * 10))}%`,
                      backgroundColor: LAYER_COLORS[idx % LAYER_COLORS.length],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Compact 8-Point Craftmatics Matrix */}
        {scoredRows.length > 0 && (
          <div className="mt-6 border-t border-[#E4DDD2] pt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#0D1117]">
                Craftmatics <span className="font-normal text-[#646B73]">· Rubric / 4</span>
              </h2>
              <a
                href="#craft-appendix"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E7C7B] hover:underline"
              >
                Full evidence &amp; credits <ArrowDown className="h-3 w-3" />
              </a>
            </div>
            <div className="mt-3.5 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
              {craftRows.map((row) => (
                <div key={row.id}>
                  <div className="flex items-baseline justify-between gap-1 text-xs">
                    <span className="truncate font-medium text-[#2A303B]" title={row.label}>
                      {row.label}
                    </span>
                    <span className="shrink-0 font-mono font-bold text-[#0D1117] tabular-nums">
                      {row.score !== null ? `${row.score}/4` : "—"}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#E6E0D6]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: row.score !== null ? `${row.score * 25}%` : "0%",
                        backgroundColor: row.group === "Screenplay" ? "#B62B35" : "#0E7C7B",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Single Sharpest Revision Callout */}
        {topRevisionRow?.item?.improvement && (
          <div className="mt-5 rounded-xl border border-[#E4DDD2] bg-[#F2ECE2] px-4 py-3">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A5A12]">
              How It Could Improve · {topRevisionRow.label} ({topRevisionRow.score}/4)
            </p>
            <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#1F242D]">
              {topRevisionRow.item.improvement}
            </p>
          </div>
        )}
      </div>

      {/* Card Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4DDD2] bg-[#F2ECE2]/70 px-5 py-3 text-xs text-[#4C535D]">
        <span className="font-mono text-[11px] truncate">
          movies.greybrain.in/reviews/{article.slug}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#CFC7BA] bg-white px-3 py-1 text-xs font-semibold text-[#14181F] hover:border-[#0D1117]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#0E7C7B]" /> : <Share2 className="h-3.5 w-3.5" />}
            {copied ? "Link copied" : "Share card"}
          </button>
          <a
            href="#review-body"
            className="inline-flex items-center gap-1 rounded-full bg-[#0B0F17] px-3 py-1 text-xs font-semibold text-white hover:bg-[#1e2533]"
          >
            Read review <ArrowDown className="h-3 w-3" />
          </a>
        </div>
      </div>
    </section>
  );
}
