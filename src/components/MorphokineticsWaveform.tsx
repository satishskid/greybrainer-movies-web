"use client";

import { useEffect, useRef } from "react";
import type { EngagementMoment } from "@/lib/articleTypes";

interface Props {
  movieTitle: string;
  teaserText?: string;
  moments?: EngagementMoment[];
}

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

export function MorphokineticsWaveform({ movieTitle, teaserText, moments = [] }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const riderRef = useRef<SVGGElement>(null);

  const points = moments
    .filter(
      (point) =>
        Number.isFinite(point.position) &&
        point.position >= 0 &&
        point.position <= 1 &&
        Number.isFinite(point.intensity) &&
        point.intensity >= 0 &&
        point.intensity <= 10 &&
        point.event
    )
    .sort((a, b) => a.position - b.position);

  const x = (position: number) => 45 + position * 630;
  const y = (intensity: number) => 240 - intensity * 20;
  const pathD = points.map((point, index) => `${index ? "L" : "M"} ${x(point.position)} ${y(point.intensity)}`).join(" ");

  useEffect(() => {
    const section = sectionRef.current;
    const pathEl = pathRef.current;
    if (!section || !pathEl || points.length < 2) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      pathEl.style.strokeDashoffset = "0";
      return;
    }

    let lastK = -1;
    let rafId = 0;

    const tick = () => {
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      if (rect.bottom >= 0 && rect.top <= vh) {
        // Draw smoothly from 0 → 1 as the waveform travels from bottom 88% to top 28% of viewport
        const progress = clamp((vh * 0.88 - rect.top) / (vh * 0.6));
        const k = easeOutCubic(progress);
        if (Math.abs(k - lastK) > 0.001) {
          lastK = k;
          pathEl.style.strokeDashoffset = String(1 - k);
          if (riderRef.current) {
            const total = pathEl.getTotalLength();
            const pt = pathEl.getPointAtLength(total * k);
            riderRef.current.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
          }
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [points.length]);

  const lastPt = points[points.length - 1];

  return (
    <section ref={sectionRef} className="my-10 border-y border-slate-700 py-8">
      <h2 className="text-2xl font-bold text-white">Morphokinetics: how {movieTitle} moves and feels</h2>
      <p className="mt-2 text-sm text-slate-400">Emotional pacing and narrative tension mapped across the runtime.</p>
      {points.length >= 2 ? (
        <>
          <div className="mt-6 overflow-x-auto" tabIndex={0} aria-label="Waveform chart; scroll sideways on small screens">
            <svg role="img" aria-label={`Emotional intensity waveform for ${movieTitle}`} viewBox="0 0 720 280" className="w-full min-w-[600px]">
              {[0, 2, 4, 6, 8, 10].map((value) => (
                <g key={value}>
                  <line x1="45" x2="675" y1={y(value)} y2={y(value)} stroke="#334155" strokeDasharray={value % 4 === 0 ? undefined : "3 5"} />
                  <text x="28" y={y(value) + 4} fill="#94a3b8" fontSize="11" fontFamily="monospace">{value}</text>
                </g>
              ))}
              {/* Faint ghost curve */}
              <path d={pathD} fill="none" stroke="#94a3b8" strokeOpacity="0.2" strokeWidth="2" strokeDasharray="4 6" />
              {/* Scroll-inked primary crimson curve */}
              <path
                ref={pathRef}
                d={pathD}
                fill="none"
                stroke="#E63946"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={1}
                strokeDasharray="1 1"
                strokeDashoffset={0}
              />
              {points.map((point, index) => (
                <circle key={index} cx={x(point.position)} cy={y(point.intensity)} r="4" fill="#2dd4bf">
                  <title>{`${Math.round(point.position * 100)}%: ${point.event} (${point.intensity}/10)`}</title>
                </circle>
              ))}
              {lastPt && (
                <g ref={riderRef} transform={`translate(${x(lastPt.position)} ${y(lastPt.intensity)})`}>
                  <circle r="10" fill="#E63946" opacity="0.25" />
                  <circle r="4" fill="#ffffff" />
                </g>
              )}
              <text x="45" y="267" fill="#94a3b8" fontSize="11" fontFamily="monospace">BEGINNING</text>
              <text x="675" y="267" textAnchor="end" fill="#94a3b8" fontSize="11" fontFamily="monospace">END</text>
            </svg>
          </div>
          {teaserText && (
            <details className="mt-4 border-y border-slate-700 py-3">
              <summary className="cursor-pointer font-semibold text-teal-300">Pacing notes</summary>
              <p className="mt-3 leading-7 text-slate-200">{teaserText}</p>
            </details>
          )}
          <ol className="mt-4 grid gap-4 sm:grid-cols-2">
            {points.map((point, index) => (
              <li key={index} className="border-l-2 border-teal-400 pl-3">
                <span className="font-mono text-xs font-semibold text-teal-300 tabular-nums">
                  {Math.round(point.position * 100)}% · {point.intensity}/10
                </span>
                <p className="mt-1 text-sm leading-6 text-slate-200">{point.event}</p>
                {point.emotion && <p className="text-xs text-slate-400">{point.emotion}</p>}
              </li>
            ))}
          </ol>
        </>
      ) : (
        <>
          <p className="mt-5 text-sm text-slate-400">A runtime pacing curve is not available for this title.</p>
          {teaserText && <p className="mt-4 leading-7 text-slate-200">{teaserText}</p>}
        </>
      )}
    </section>
  );
}
