"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface CategorySummary {
  kind: string;
  title: string;
  count: number;
}

interface FeaturedArticle {
  slug: string;
  title: string;
  categoryLabel: string;
  verdict?: string;
}

interface Props {
  totalReports: number;
  categories: CategorySummary[];
  featured?: FeaturedArticle;
}

const LEGS = [
  {
    code: "01",
    label: "Story & Screenplay",
    headline: "Motivation, causality & setup-payoff",
    body: "Every beat is audited against the screenplay’s own logic — where tension builds and where convenience leaks it.",
    d: "M 40 205 C 145 190, 210 128, 330 138",
    endRuntime: 33,
    startIntensity: 4.2,
    endIntensity: 6.8,
  },
  {
    code: "02",
    label: "Direction & Orchestration",
    headline: "Framing, rhythm & information flow",
    body: "How blocking, editing tempo, and visual withholding sustain grip through the middle act.",
    d: "M 330 138 C 440 148, 520 58, 665 82",
    endRuntime: 68,
    startIntensity: 6.8,
    endIntensity: 8.6,
  },
  {
    code: "03",
    label: "Performance & Craft",
    headline: "Emotional payoff & lasting resonance",
    body: "The eight-point Craftmatics rubric and top three revisions to test before a single frame is locked.",
    d: "M 665 82 C 770 100, 845 30, 960 44",
    endRuntime: 100,
    startIntensity: 8.6,
    endIntensity: 9.4,
  },
] as const;

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const range = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

export function ScrollHeroStage({ totalReports, categories, featured }: Props) {
  const stageRef = useRef<HTMLElement>(null);
  const legRefs = useRef<(SVGPathElement | null)[]>([]);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const riderRef = useRef<SVGGElement>(null);
  const runtimeRef = useRef<HTMLSpanElement>(null);
  const intensityRef = useRef<HTMLSpanElement>(null);
  const stepCodeRef = useRef<HTMLSpanElement>(null);
  const stepTitleRef = useRef<HTMLHeadingElement>(null);
  const stepBodyRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let currentStep = -1;
    let lastP = -1;
    let rafId = 0;

    const renderAt = (p: number) => {
      const u = range(p, 0.04, 0.92) * LEGS.length;
      const active = clamp(Math.floor(u), 0, LEGS.length - 1);

      LEGS.forEach((leg, i) => {
        const path = legRefs.current[i];
        const bar = barRefs.current[i];
        const k = easeOutCubic(clamp(u - i));
        if (path) {
          path.style.strokeDashoffset = String(1 - k);
          if (i === active && riderRef.current) {
            const total = path.getTotalLength();
            const pt = path.getPointAtLength(total * k);
            riderRef.current.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
          }
        }
        if (bar) {
          bar.style.transform = `scaleX(${k})`;
        }
      });

      const activeLeg = LEGS[active];
      const legProgress = easeOutCubic(clamp(u - active));
      const prevRuntime = active === 0 ? 0 : LEGS[active - 1].endRuntime;
      const runtimeVal = Math.round(prevRuntime + (activeLeg.endRuntime - prevRuntime) * legProgress);
      const intensityVal = activeLeg.startIntensity + (activeLeg.endIntensity - activeLeg.startIntensity) * legProgress;

      if (runtimeRef.current) runtimeRef.current.textContent = `${String(runtimeVal).padStart(2, "0")}%`;
      if (intensityRef.current) intensityRef.current.textContent = `${intensityVal.toFixed(1)} / 10`;

      if (active !== currentStep) {
        currentStep = active;
        if (stepCodeRef.current) stepCodeRef.current.textContent = `LAYER ${activeLeg.code} · ${activeLeg.label.toUpperCase()}`;
        if (stepTitleRef.current) stepTitleRef.current.textContent = activeLeg.headline;
        if (stepBodyRef.current) stepBodyRef.current.textContent = activeLeg.body;
      }
    };

    if (reduced) {
      renderAt(1);
      return;
    }

    // Initialize cleanly at 12% so frame 1 already shows a crisp opening stroke
    renderAt(0.08);

    const tick = () => {
      const rect = stage.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      if (rect.bottom >= 0 && rect.top <= vh) {
        const rawP = clamp(-rect.top / Math.max(1, rect.height - vh));
        const p = Math.max(0.08, rawP);
        if (Math.abs(p - lastP) > 0.0005) {
          lastP = p;
          renderAt(p);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <section
      ref={stageRef}
      aria-label="Greybrainer Film Intelligence"
      className="relative bg-[#05070c] border-b border-slate-800/80 md:h-[210svh]"
    >
      <div className="md:sticky md:top-0 md:min-h-[100svh] flex flex-col justify-between mx-auto max-w-7xl px-5 sm:px-8 pt-28 sm:pt-24 pb-10">
        {/* Top Masthead & Headline */}
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#E63946]">
              Greybrainer Film Intelligence · {totalReports} Published Studies
            </p>
            <h1 className="mt-4 text-4xl sm:text-6xl lg:text-[4.25rem] font-semibold tracking-[-0.03em] leading-[0.98] text-white">
              Beyond the{" "}
              <span className="font-serif italic font-normal text-[#E63946]">star</span>{" "}
              rating.
            </h1>
            <p className="mt-5 max-w-xl text-base sm:text-lg leading-7 text-slate-300">
              What worked. Why it worked. What could be sharper. Forensic film criticism built for writers, directors, and serious viewers.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/reviews"
                className="inline-flex items-center gap-2 rounded-full bg-[#E63946] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-[#d62f3d]"
              >
                Explore all {totalReports} reports <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="/specials/craft-over-stardom-2026/index.html"
                className="inline-flex items-center gap-2 rounded-full border border-[#d4a656]/60 bg-[#14110c]/80 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#f5f0e8] transition-colors duration-200 hover:border-[#d4a656] hover:bg-[#1e1911]"
              >
                2026 Visual Special <ArrowRight className="h-3.5 w-3.5 text-[#d4a656]" />
              </a>
              {featured && (
                <Link
                  href={`/reviews/${featured.slug}`}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-700/90 bg-slate-900/70 px-4 py-2.5 text-xs sm:text-sm text-slate-200 transition-colors duration-200 hover:border-slate-500 hover:text-white"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#E63946]" aria-hidden="true" />
                  <span className="truncate max-w-[220px] sm:max-w-[320px]">Latest: {featured.title}</span>
                </Link>
              )}
            </div>
          </div>

          {/* Live Scroll Readout Card */}
          <div className="rounded-[20px] border border-slate-800 bg-[#0b0f17]/90 p-5">
            <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
              <span ref={stepCodeRef}>LAYER 01 · STORY &amp; SCREENPLAY</span>
              <span aria-live="off" className="tabular-nums text-slate-200">
                <span ref={runtimeRef}>08%</span> · <span ref={intensityRef} className="text-[#E63946]">4.8 / 10</span>
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2" aria-hidden="true">
              {LEGS.map((leg, i) => (
                <span key={leg.code} className="block h-1 overflow-hidden rounded-full bg-slate-800">
                  <span
                    ref={(el) => { barRefs.current[i] = el; }}
                    className="block h-full w-full origin-left bg-[#E63946]"
                    style={{ transform: i === 0 ? "scaleX(0.35)" : "scaleX(0)" }}
                  />
                </span>
              ))}
            </div>
            <div className="mt-4" aria-live="polite">
              <h2 ref={stepTitleRef} className="text-lg font-semibold text-white">
                {LEGS[0].headline}
              </h2>
              <p ref={stepBodyRef} className="mt-1.5 text-sm leading-6 text-slate-400">
                {LEGS[0].body}
              </p>
            </div>
          </div>
        </div>

        {/* Scroll-Drawn Morphokinetics Waveform */}
        <div className="my-6 rounded-[24px] border border-slate-800/90 bg-[#080c13] px-4 py-5 sm:px-6">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">
            <span>Morphokinetics · Illustrative tension curve</span>
            <span className="hidden sm:inline">Each review plots its own curve · scroll to trace the three layers ↓</span>
          </div>
          <svg
            viewBox="0 0 1000 240"
            role="img"
            aria-label="Morphokinetics emotional intensity curve across Story, Direction, and Performance"
            className="mt-2 h-36 sm:h-48 w-full overflow-visible"
          >
            {/* Subtle horizontal reference grid */}
            {[45, 115, 185].map((yPos) => (
              <line key={yPos} x1="40" x2="960" y1={yPos} y2={yPos} stroke="#1e293b" strokeWidth="1" />
            ))}
            {/* Faint dashed ghost of full curve */}
            <g fill="none" stroke="#94a3b8" strokeOpacity="0.18" strokeWidth="2" strokeDasharray="4 6">
              {LEGS.map((leg) => (
                <path key={`ghost-${leg.code}`} d={leg.d} />
              ))}
            </g>
            {/* Active scroll-inked crimson legs */}
            <g fill="none" stroke="#E63946" strokeWidth="3" strokeLinecap="round">
              {LEGS.map((leg, i) => (
                <path
                  key={leg.code}
                  ref={(el) => { legRefs.current[i] = el; }}
                  d={leg.d}
                  pathLength={1}
                  strokeDasharray="1 1"
                  strokeDashoffset={0}
                />
              ))}
            </g>
            {/* Anchor beat nodes */}
            <circle cx="40" cy="205" r="4" fill="#64748b" />
            <circle cx="330" cy="138" r="4" fill="#64748b" />
            <circle cx="665" cy="82" r="4" fill="#64748b" />
            <circle cx="960" cy="44" r="4" fill="#64748b" />
            {/* Glowing rider tracking scroll position */}
            <g ref={riderRef} transform="translate(330 138)">
              <circle r="12" fill="#E63946" opacity="0.24" />
              <circle r="4.5" fill="#ffffff" />
            </g>
            {/* Axis labels */}
            <text x="40" y="230" fill="#64748b" fontSize="11" fontFamily="monospace">ACT I · STORY</text>
            <text x="470" y="230" fill="#64748b" fontSize="11" fontFamily="monospace" textAnchor="middle">ACT II · DIRECTION</text>
            <text x="960" y="230" fill="#64748b" fontSize="11" fontFamily="monospace" textAnchor="end">ACT III · PERFORMANCE</text>
          </svg>
        </div>

        {/* Category Jump Links */}
        <nav aria-label="Report categories" className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-800/80 pt-4 text-sm">
          {categories.map((c) => (
            <a
              key={c.kind}
              href={`#${c.kind}`}
              className="text-slate-200 underline decoration-slate-600 underline-offset-4 transition-colors duration-200 hover:text-white hover:decoration-[#E63946]"
            >
              {c.title} <span className="font-mono text-xs text-slate-500 tabular-nums">{c.count}</span>
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}
