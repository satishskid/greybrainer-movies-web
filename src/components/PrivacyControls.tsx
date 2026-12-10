"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CONSENT_KEY, GTM_ID, consentPreferences, consentValue, trackingAllowed } from "@/lib/measurement-consent";

function readConsent() {
  if (window.location.hostname !== "movies.greybrain.in") return "unavailable";
  try { return localStorage.getItem(CONSENT_KEY) || "unset"; } catch { return "unset"; }
}

function subscribe(onChange: () => void) {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === CONSENT_KEY || event.key === null) window.location.reload();
    else onChange();
  };
  window.addEventListener("storage", handleStorage);
  return () => window.removeEventListener("storage", handleStorage);
}

export function PrivacyControls({ enabled }: { enabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [customize, setCustomize] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [analyticsChoice, setAnalyticsChoice] = useState<boolean | null>(null);
  const [marketingChoice, setMarketingChoice] = useState<boolean | null>(null);
  const consent = useSyncExternalStore(subscribe, readConsent, () => "unavailable");
  const preferences = consentPreferences(consent);

  useEffect(() => {
    if (!enabled || window.location.hostname !== "movies.greybrain.in") return;
    const analytics = trackingAllowed(enabled, location.hostname, location.pathname, consent);
    const marketing = trackingAllowed(enabled, location.hostname, location.pathname, consent, "marketing");
    if (!analytics && !marketing) return;
    if (document.getElementById("greybrainer-gtm")) return;
    const target = window as unknown as { dataLayer: unknown[] };
    target.dataLayer = target.dataLayer || [];
    function command(...args: unknown[]) { target.dataLayer.push(args); }
    command("consent", "default", { analytics_storage: analytics ? "granted" : "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    command("set", "ads_data_redaction", true);
    target.dataLayer.push({ event: "greybrainer_consent", analytics_consent: analytics ? "granted" : "denied", marketing_consent: marketing ? "granted" : "denied" });
    target.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    if (marketing) target.dataLayer.push({ event: "greybrainer_marketing_ready", marketing_consent: "granted" });
    const script = document.createElement("script");
    script.id = "greybrainer-gtm";
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
    document.head.appendChild(script);
  }, [enabled, consent]);

  function choose(value: string) {
    const hadTracking = preferences.analytics || preferences.marketing;
    try { localStorage.setItem(CONSENT_KEY, value); }
    catch { setStorageError(true); return; }
    setOpen(false);
    setCustomize(false);
    setDismissed(true);
    // Only reload when withdrawing previously granted tracking scripts; otherwise close smoothly in place.
    if (hadTracking && value === "necessary") {
      window.location.reload();
    } else if (value !== "necessary") {
      window.dispatchEvent(new StorageEvent("storage", { key: CONSENT_KEY, newValue: value }));
    }
  }

  const showPrompt = open || (enabled && consent !== "unavailable" && !preferences.decided && !dismissed);

  return <>
    <footer className="mt-auto flex flex-wrap gap-5 border-t border-slate-800 px-6 py-4 text-xs text-slate-400">
      <a href="/privacy" className="hover:text-slate-200">Privacy</a>
      <button type="button" onClick={() => { setAnalyticsChoice(null); setMarketingChoice(null); setStorageError(false); setCustomize(true); setOpen(true); }} className="hover:text-slate-200">Cookie preferences</button>
    </footer>

    {showPrompt && (
      <aside
        aria-label="Cookie preferences"
        className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 sm:w-[360px] rounded-2xl border border-slate-700/80 bg-[#0b0f17]/95 p-4 text-slate-200 shadow-2xl backdrop-blur-md"
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs leading-5 text-slate-300">
            We use optional cookies for analytics.{" "}
            <a className="text-slate-200 underline underline-offset-2 hover:text-white" href="/privacy">Privacy</a>
          </p>
          <button
            type="button"
            aria-label="Dismiss cookie notice"
            onClick={() => { setOpen(false); setCustomize(false); setDismissed(true); }}
            className="shrink-0 rounded-full px-1.5 py-0.5 text-xs text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </div>

        {customize && (
          <div className="mt-3 space-y-2 border-t border-slate-800 pt-3">
            <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
              <span><strong>Analytics</strong> <span className="text-slate-500">· Google Analytics</span></span>
              <input type="checkbox" checked={analyticsChoice ?? preferences.analytics} onChange={e => setAnalyticsChoice(e.target.checked)} className="h-4 w-4 accent-[#E63946]" />
            </label>
            <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
              <span><strong>Marketing</strong> <span className="text-slate-500">· Meta Pixel</span></span>
              <input type="checkbox" checked={marketingChoice ?? preferences.marketing} onChange={e => setMarketingChoice(e.target.checked)} className="h-4 w-4 accent-[#E63946]" />
            </label>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {customize ? (
            <>
              <button
                type="button"
                onClick={() => choose(consentValue(analyticsChoice ?? preferences.analytics, marketingChoice ?? preferences.marketing))}
                className="rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-white"
              >
                Save choices
              </button>
              <button
                type="button"
                onClick={() => choose("necessary")}
                className="rounded-full border border-slate-600 px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-400"
              >
                Essential only
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => choose(consentValue(true, true))}
                className="rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-white"
              >
                Accept
              </button>
              <button
                type="button"
                onClick={() => choose("necessary")}
                className="rounded-full border border-slate-600 px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-400"
              >
                Essential only
              </button>
              <button
                type="button"
                onClick={() => setCustomize(true)}
                className="ml-auto text-xs text-slate-400 hover:text-slate-200"
              >
                Manage
              </button>
            </>
          )}
        </div>

        {storageError && (
          <p role="alert" className="mt-2 text-[11px] text-amber-300">
            Could not save choice; enable browser storage to persist preferences.
          </p>
        )}
      </aside>
    )}
  </>;
}
