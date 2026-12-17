"use client";

import { useEffect, useState } from "react";

type VoteKey = "spot_on" | "too_harsh" | "too_generous";

interface ReaderComment {
  id: string;
  authorName: string;
  commentText: string;
  aiReply: string | null;
  createdAt: string;
}

interface ReaderVerdictDebateProps {
  slug: string;
  title: string;
  verdict: string;
  layersText: string;
}

const VOTE_OPTIONS: Array<{ key: VoteKey; label: string; accent: string }> = [
  { key: "spot_on", label: "Spot on", accent: "border-teal-500/60 bg-teal-500/15 text-teal-200" },
  { key: "too_harsh", label: "Too harsh", accent: "border-rose-500/60 bg-rose-500/15 text-rose-200" },
  { key: "too_generous", label: "Too generous", accent: "border-amber-500/60 bg-amber-500/15 text-amber-200" },
];

export function ReaderVerdictDebate({ slug, title, verdict, layersText }: ReaderVerdictDebateProps) {
  const [counts, setCounts] = useState<Record<VoteKey, number>>({ spot_on: 0, too_harsh: 0, too_generous: 0 });
  const [myVote, setMyVote] = useState<VoteKey | null>(null);
  const [comments, setComments] = useState<ReaderComment[]>([]);
  const [voting, setVoting] = useState(false);

  const [authorName, setAuthorName] = useState("");
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/audience/engagement/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.counts) setCounts(data.counts);
        if (data.myVote) setMyVote(data.myVote);
        if (Array.isArray(data.comments)) setComments(data.comments);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [slug]);

  const totalVotes = counts.spot_on + counts.too_harsh + counts.too_generous;

  async function castVote(vote: VoteKey) {
    if (voting) return;
    setVoting(true);
    try {
      const res = await fetch(`/api/audience/engagement/${encodeURIComponent(slug)}/react`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ vote }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.counts) setCounts(data.counts);
        setMyVote(data.myVote || vote);
      }
    } finally {
      setVoting(false);
    }
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (trimmed.length < 4 || submitting) return;
    setSubmitting(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/audience/engagement/${encodeURIComponent(slug)}/comment`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          authorName: authorName.trim() || "Cinephile",
          commentText: trimmed,
          title,
          verdict,
          layersText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data?.error || "Could not submit right now.");
      } else {
        setCommentText("");
        if (data.comment) {
          setComments((prev) => [data.comment, ...prev]);
        }
        setNotice(data.message || "Received.");
      }
    } catch {
      setNotice("Network error — please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="reader-verdict-heading"
      className="mt-12 rounded-xl border border-slate-800 bg-slate-900/60 p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-400">
            Reader Verdict &amp; Craft Debate
          </p>
          <h2 id="reader-verdict-heading" className="mt-1 text-xl font-bold text-white">
            Where do you stand on {title}?
          </h2>
        </div>
        {totalVotes > 0 && (
          <span className="text-xs text-slate-400 tabular-nums">
            {totalVotes} {totalVotes === 1 ? "reader vote" : "reader votes"}
          </span>
        )}
      </div>

      {/* 1-Click Verdict Pulse */}
      <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
        {VOTE_OPTIONS.map((opt) => {
          const count = counts[opt.key] || 0;
          const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
          const active = myVote === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              disabled={voting}
              onClick={() => castVote(opt.key)}
              className={`group relative overflow-hidden rounded-lg border px-4 py-3 text-left transition ${
                active
                  ? opt.accent
                  : "border-slate-700/80 bg-slate-950/60 text-slate-200 hover:border-slate-500"
              }`}
            >
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">{opt.label}</span>
                <span className="text-xs font-medium tabular-nums opacity-85">
                  {totalVotes > 0 ? `${pct}%` : count > 0 ? count : "Vote"}
                </span>
              </div>
              {totalVotes > 0 && (
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-current opacity-65 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Challenge the Score / Ask the Craft Desk */}
      <form onSubmit={submitComment} className="mt-6 border-t border-slate-800 pt-5">
        <label htmlFor="gb-reader-comment" className="block text-sm font-medium text-slate-200">
          Challenge a score or ask the Greybrainer Craft Desk
        </label>
        <div className="mt-3 grid gap-3 sm:grid-cols-[180px_1fr]">
          <input
            type="text"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder="Your name (optional)"
            maxLength={48}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-teal-400 focus:outline-none"
          />
          <div className="flex gap-2">
            <input
              id="gb-reader-comment"
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="e.g. Was Story really 5.4, or did the climax work for you?"
              maxLength={600}
              required
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-teal-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting || commentText.trim().length < 4}
              className="shrink-0 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
            >
              {submitting ? "Thinking..." : "Post"}
            </button>
          </div>
        </div>
        {notice && (
          <p className="mt-2 text-xs text-teal-300" role="status">
            {notice}
          </p>
        )}
      </form>

      {/* Published Reader Comments + Craft Desk Replies */}
      {comments.length > 0 && (
        <div className="mt-6 space-y-4 border-t border-slate-800 pt-5">
          {comments.map((c) => (
            <div key={c.id} className="rounded-lg border border-slate-800/90 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                <span className="font-semibold text-slate-200">{c.authorName}</span>
                <span>{new Date(c.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
              </div>
              <p className="mt-1.5 text-sm leading-6 text-slate-200">{c.commentText}</p>
              {c.aiReply && (
                <div className="mt-3 border-l-2 border-teal-400/80 pl-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-300">
                    Greybrainer Craft Desk
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-300">{c.aiReply}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
