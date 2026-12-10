import Link from "next/link";
import type { SiteArticle } from "@/lib/articleTypes";
import { MorphokineticsWaveform } from "@/components/MorphokineticsWaveform";
import { CraftmaticsReport } from "@/components/CraftmaticsReport";
import { ImageCredits } from "@/components/ImageCredits";
import { FeedConnect } from "@/components/FeedConnect";

interface ReviewArticleProps {
  article: SiteArticle;
  relatedArticles?: SiteArticle[];
}

const topRevisions = (article: SiteArticle) => {
  const seen = new Set<string>();
  return (article.craftmatics ?? [])
    .filter(c => c.status === "reviewed" && typeof c.score === "number" && !!c.evidence && !!c.improvement)
    .sort((a, b) => (a.score ?? 4) - (b.score ?? 4))
    .filter(c => {
      const key = (c.improvement || "").trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 3);
};

export function ReviewArticle({ article, relatedArticles = [] }: ReviewArticleProps) {
  const finding = article.searchHeadline || article.verdict || article.excerpt;
  const published = article.status === "published" && article.publishedAt
    ? new Date(article.publishedAt).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" })
    : null;
  const isDispatch = /^cinema-dispatch/i.test(article.slug) || /cinema dispatch/i.test(article.title);
  const isComparativeEssay = /^research-/i.test(article.slug) || /^greybrainer research/i.test(article.title);
  const isLongformFeature = isDispatch || isComparativeEssay;
  const sectionLabel = isDispatch ? "Cinema Dispatch" : isComparativeEssay ? "Editorial Essay" : "Film Review";
  const bodyHeading = isDispatch ? "The Dispatch" : isComparativeEssay ? "The Essay" : "The Review";
  const revisions = topRevisions(article);
  const layers = article.layers ?? [];

  return (
    <article className="min-h-screen bg-slate-950 pb-20 pt-28 sm:pt-24 text-slate-300">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        {/* 1. Film identity and the finding */}
        <header className={`grid gap-6 border-b border-slate-800 pb-8 sm:gap-8 ${article.posterImageUrl ? 'sm:grid-cols-[160px_1fr]' : ''}`}>
          {article.posterImageUrl && (
            <img src={article.posterImageUrl} alt={`${article.title} poster`} width={160} height={240}
              className="hidden aspect-[2/3] w-40 rounded object-cover sm:block" />
          )}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              <Link href="/reviews" className="hover:text-white">{sectionLabel}</Link>
              {article.year ? ` · ${article.year}` : ""}
            </p>
            <h1 className="mt-3 text-3xl font-bold leading-tight text-white sm:text-4xl">{article.title}</h1>
            {finding && <p className="mt-4 text-lg leading-8 text-slate-200">{finding}</p>}
            {article.cast && <p className="mt-4 text-sm text-slate-400"><span className="text-slate-500">Featuring </span>{article.cast}</p>}
            <p className="mt-2 text-xs text-slate-500">
              {published ? `Published ${published}` : "Saved for publication; not yet verified live."}
            </p>
          </div>
        </header>

        {article.historicalArchive && (
          <aside aria-label="Archive note" className="mt-6 border-l-2 border-amber-400 pl-4 text-sm leading-6 text-slate-300">
            From the Greybrainer archive, restored with its original publication date.
            {article.originalSourceUrl?.startsWith('https://medium.com/') && (
              <> <a href={article.originalSourceUrl} rel="noopener noreferrer" className="text-teal-300 underline">Original publication</a>.</>
            )}
          </aside>
        )}

        {/* 2. Three-layer assessment */}
        {!isLongformFeature && layers.length > 0 && (
          <section aria-labelledby="layers-heading" className="mt-10">
            <h2 id="layers-heading" className="text-2xl font-bold text-white">Three-layer assessment</h2>
            <p className="mt-2 text-sm text-slate-400">Editorial craft scores out of 10{article.overallScore ? ` · overall ${article.overallScore}/10` : ""}.</p>
            <div className="mt-5 grid gap-5 sm:grid-cols-3">
              {layers.map(layer => (
                <div key={layer.label} className="border-t border-slate-700 pt-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-semibold text-white">{layer.label}</h3>
                    <span className="text-xl font-bold text-teal-300">{layer.score}<span className="text-sm text-slate-500">/10</span></span>
                  </div>
                  <div className="mt-3 h-2 bg-slate-800" role="img" aria-label={`${layer.label}: ${layer.score} out of 10`}>
                    <div className="h-full bg-teal-400" style={{ width: `${layer.score * 10}%` }} />
                  </div>
                  {layer.description && <p className="mt-3 text-sm leading-6 text-slate-400">{layer.description}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 3. Morphokinetics */}
        {!isLongformFeature && (article.engagementMoments?.length ?? 0) >= 2 && <MorphokineticsWaveform movieTitle={article.title} teaserText={article.morphokineticsTeaser} moments={article.engagementMoments} />}

        {/* 4. Craftmatics */}
        {!isLongformFeature && !article.historicalArchive && <CraftmaticsReport criteria={article.craftmatics} />}

        {/* 5. Top 3 high-leverage revisions */}
        {!isLongformFeature && !article.historicalArchive && revisions.length > 0 && <section aria-labelledby="revisions-heading" className="mt-10">
          <h2 id="revisions-heading" className="text-2xl font-bold text-white">Key revisions to test</h2>
          <p className="mt-2 text-sm text-slate-400">Highest-leverage notes from the craft rubric above.</p>
          <ol className="mt-5 space-y-5">
            {revisions.map(c => (
              <li key={c.id} className="border-l-2 border-amber-400 pl-4">
                <p className="text-xs uppercase tracking-wider text-slate-500">{c.label} · {c.department} · {c.score}/4</p>
                <p className="mt-1 leading-7 text-slate-200">{c.improvement}</p>
              </li>
            ))}
          </ol>
        </section>}

        {/* 6. Full review / feature body */}
        <section aria-labelledby="research-heading" className="mt-12 border-t border-slate-800 pt-10">
          <h2 id="research-heading" className="text-2xl font-bold text-white">{bodyHeading}</h2>
          {/* Backend-escaped HTML; headings shift down one level so the page keeps one h1. Text is unchanged, which the receipt check relies on. */}
          <div className="prose prose-invert mt-6 max-w-none prose-headings:text-white prose-h2:text-xl prose-h3:text-lg prose-p:leading-relaxed prose-p:text-slate-300 prose-a:text-teal-300 prose-li:text-slate-300 prose-strong:text-white"
            dangerouslySetInnerHTML={{
              __html: (article.contentHtml ?? "")
                .replace(/<h[1-6][^>]*>\s*Evidence\s+and\s+Limitations\s*<\/h[1-6]>[\s\S]*?(?=<h[1-6]|<p>\s*<em>\s*Sources\s+consulted|$)/gi, "")
                .replace(/<(\/?)h([1-5])>/g, (_, close, level) => `<${close}h${Number(level) + 1}>`)
            }} />
        </section>

        {relatedArticles.length > 0 && (
          <section aria-labelledby="related-heading" className="mt-14 border-t border-slate-800 pt-8">
            <h2 id="related-heading" className="text-xl font-bold text-white">More from Greybrainer</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-3">
              {relatedArticles.map(related => (
                <li key={related.slug}>
                  <Link href={`/reviews/${related.slug}`} className="block border-t border-slate-700 pt-3 text-sm font-semibold text-white hover:text-teal-300">{related.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="mt-12 border-t border-slate-800/80 pt-4 text-xs text-slate-500">
          Greybrainer Editorial · Independent film criticism and craft analysis; verify key details and use your own judgment.{" "}
          <Link href="/method" className="underline hover:text-slate-300">Methodology</Link>.
        </p>

        <ImageCredits attribution={article.imageAttribution} imageUrl={article.posterImageUrl || article.coverImageUrl} />

        {/* Audience Feed Delivery */}
        <FeedConnect className="mt-14" />

        {/* 7. Enquiry */}
        <section aria-labelledby="enquiry-heading" className="mt-14 border border-slate-700 p-6">
          <h2 id="enquiry-heading" className="text-xl font-bold text-white">Working on a film?</h2>
          <p className="mt-2 leading-7 text-slate-300">
            The same method can be applied to a script or rough cut before release, under NDA, with findings for the writer, director and editor.
          </p>
          <Link href="/#studio-diagnostic" className="mt-4 inline-block bg-teal-400 px-4 py-2 font-semibold text-slate-950 hover:bg-teal-300">
            Request a confidential pre-production analysis
          </Link>
        </section>
      </div>
    </article>
  );
}
