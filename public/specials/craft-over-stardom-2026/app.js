(() => {
  const params = new URLSearchParams(window.location.search);
  const isScreenshot = params.get("screenshot") === "1";
  const forcedP = params.has("p") ? parseFloat(params.get("p")) : null;
  const reducedMotion =
    params.get("reducedMotion") === "1" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;

  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const range = (v, a, b) => clamp((v - a) / (b - a));
  const easeOut = (t) => 1 - (1 - t) ** 3;
  const smoothstep = (t) => t * t * (3 - 2 * t);

  const $ = (id) => document.getElementById(id);

  const loader = $("stage-loader");
  const nav = $("corner-nav");
  const scenes = [1, 2, 3, 4, 5].map((n) => $(`scene-${n}`));
  const curtainL = $("curtain-left");
  const curtainR = $("curtain-right");
  const wipePillar = $("wipe-pillar");

  const els = {
    s1Scene: $("s1-scene"),
    s1Title: $("s1-title"),
    s1Mid: $("s1-mid"),
    s1Near: $("s1-near"),
    s2Scene: $("s2-scene"),
    s2Mid: $("s2-mid"),
    s2Copy: $("s2-copy"),
    s3Scene: $("s3-scene"),
    s3Near: $("s3-near"),
    s3Copy: $("s3-copy"),
    s4Scene: $("s4-scene"),
    s4Near: $("s4-near"),
    s4Copy: $("s4-copy"),
    s5Scene: $("s5-scene"),
    s5Mid: $("s5-mid"),
    s5Copy: $("s5-copy"),
  };

  // Pointer parallax state
  let ptrX = 0;
  let ptrY = 0;
  let smoothPtrX = 0;
  let smoothPtrY = 0;

  if (!isCoarsePointer && !reducedMotion && !isScreenshot) {
    window.addEventListener(
      "pointermove",
      (e) => {
        ptrX = (e.clientX / window.innerWidth - 0.5) * 2;
        ptrY = (e.clientY / window.innerHeight - 0.5) * 2;
      },
      { passive: true }
    );
  }

  // Native dialogs
  const methodDialog = $("method-dialog");
  const diagDialog = $("diagnostic-dialog");
  $("open-method")?.addEventListener("click", () => methodDialog?.showModal());
  $("open-diagnostic")?.addEventListener("click", () => diagDialog?.showModal());
  $("nav-wordmark")?.addEventListener("click", (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  });
  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => btn.closest("dialog")?.close());
  });

  // Transition windows:
  // S1 -> S2 (curtains): 0.14 .. 0.20 (midpoint swap at 0.17)
  // S2 -> S3 (pillar):   0.36 .. 0.42
  // S3 -> S4 (pillar):   0.58 .. 0.64
  // S4 -> S5 (curtains): 0.80 .. 0.86 (midpoint swap at 0.83)

  function setActive(el, on) {
    el.classList.toggle("active", on);
    if (!on) {
      el.style.clipPath = "none";
      el.style.zIndex = "";
    }
  }

  function setCopy(el, opacity) {
    el.style.opacity = String(opacity);
    el.classList.toggle("interactive", opacity > 0.5);
  }

  function render(p, px, py) {
    const m = reducedMotion ? 0 : 1;

    // Corner nav hidden strictly at p=0
    const showNav = p >= 0.05;
    nav.classList.toggle("visible", showNav);
    nav.setAttribute("aria-hidden", showNav ? "false" : "true");
    nav.inert = !showNav;

    // Determine active scenes strictly inside windows (zero pre-activation flash)
    const s1On = p < 0.17;
    const s2On = p >= 0.17 && p < 0.42;
    const s3On = p >= 0.36 && p < 0.64;
    const s4On = p >= 0.58 && p < 0.83;
    const s5On = p >= 0.83;

    setActive(scenes[0], s1On);
    setActive(scenes[1], s2On);
    setActive(scenes[2], s3On);
    setActive(scenes[3], s4On);
    setActive(scenes[4], s5On);

    // SCENE 1: Cover
    if (s1On) {
      const t = range(p, 0.0, 0.17);
      scenes[0].style.zIndex = "1";
      els.s1Scene.style.transform = `scale(${(1.06 + t * 0.07 * m).toFixed(4)}) translate3d(${(px * -8 * m).toFixed(1)}px, ${(py * -5 * m).toFixed(1)}px, 0)`;
      els.s1Mid.style.transform = `scale(${(1.06 + t * 0.1 * m).toFixed(4)}) translate3d(${(px * 12 * m).toFixed(1)}px, ${(t * 36 * m + py * 8 * m).toFixed(1)}px, 0)`;
      els.s1Near.style.transform = `scale(${(1.04 + t * 0.2 * m).toFixed(4)}) translate3d(${(px * 22 * m).toFixed(1)}px, ${(py * 12 * m).toFixed(1)}px, 0)`;
      const titleFade = 1 - smoothstep(range(p, 0.08, 0.15));
      els.s1Title.style.opacity = String(titleFade);
      els.s1Title.style.transform = `translate3d(0, ${(-t * 48 * m).toFixed(1)}px, 0)`;
    }

    // SCENE 2: Himalayan Dusk
    if (s2On) {
      const t = range(p, 0.17, 0.42);
      scenes[1].style.zIndex = "2";
      els.s2Scene.style.transform = `scale(${(1.08 + t * 0.07 * m).toFixed(4)}) translate3d(${(-t * 28 * m + px * -8 * m).toFixed(1)}px, ${(py * -5 * m).toFixed(1)}px, 0)`;
      els.s2Mid.style.transform = `scale(${(1.08 + t * 0.12 * m).toFixed(4)}) translate3d(${(-t * 62 * m + px * 16 * m).toFixed(1)}px, ${(t * 18 * m + py * 10 * m).toFixed(1)}px, 0)`;
      const copyOp = smoothstep(range(p, 0.19, 0.22)) * (1 - smoothstep(range(p, 0.34, 0.375)));
      setCopy(els.s2Copy, copyOp);
    } else {
      setCopy(els.s2Copy, 0);
    }

    // SCENE 3: Kerala Monsoon
    if (s3On) {
      const t = range(p, 0.36, 0.64);
      scenes[2].style.zIndex = "3";
      if (p < 0.42) {
        const wt = smoothstep(range(p, 0.36, 0.42));
        const seamPct = (1 - wt) * 100;
        scenes[2].style.clipPath = `inset(0 0 0 ${seamPct.toFixed(2)}%)`;
      } else {
        scenes[2].style.clipPath = "none";
      }
      els.s3Scene.style.transform = `scale(${(1.08 + t * 0.06 * m).toFixed(4)}) translate3d(${(t * 24 * m + px * -7 * m).toFixed(1)}px, ${(py * -4 * m).toFixed(1)}px, 0)`;
      els.s3Near.style.transform = `scale(${(1.08 + t * 0.12 * m).toFixed(4)}) translate3d(${(-t * 58 * m + px * 18 * m).toFixed(1)}px, ${(py * 8 * m).toFixed(1)}px, 0)`;
      const copyOp = smoothstep(range(p, 0.41, 0.44)) * (1 - smoothstep(range(p, 0.56, 0.595)));
      setCopy(els.s3Copy, copyOp);
    } else {
      setCopy(els.s3Copy, 0);
    }

    // SCENE 4: Temple Corridor
    if (s4On) {
      const t = range(p, 0.58, 0.83);
      scenes[3].style.zIndex = "4";
      if (p < 0.64) {
        const wt = smoothstep(range(p, 0.58, 0.64));
        const seamPct = (1 - wt) * 100;
        scenes[3].style.clipPath = `inset(0 0 0 ${seamPct.toFixed(2)}%)`;
      } else {
        scenes[3].style.clipPath = "none";
      }
      els.s4Scene.style.transform = `scale(${(1.07 + t * 0.08 * m).toFixed(4)}) translate3d(${(px * -8 * m).toFixed(1)}px, ${(py * -5 * m).toFixed(1)}px, 0)`;
      els.s4Near.style.transform = `scale(${(1.06 + t * 0.16 * m).toFixed(4)}) translate3d(${(-t * 72 * m + px * 20 * m).toFixed(1)}px, ${(py * 10 * m).toFixed(1)}px, 0)`;
      const copyOp = smoothstep(range(p, 0.63, 0.66)) * (1 - smoothstep(range(p, 0.78, 0.81)));
      setCopy(els.s4Copy, copyOp);
    } else {
      setCopy(els.s4Copy, 0);
    }

    // SCENE 5: Screening Room Finale
    if (s5On) {
      const t = range(p, 0.83, 1.0);
      scenes[4].style.zIndex = "5";
      els.s5Scene.style.transform = `scale(${(1.06 + t * 0.08 * m).toFixed(4)}) translate3d(${(px * -6 * m).toFixed(1)}px, ${(py * -4 * m).toFixed(1)}px, 0)`;
      els.s5Mid.style.transform = `scale(${(1.05 + t * 0.14 * m).toFixed(4)}) translate3d(${(px * 14 * m).toFixed(1)}px, ${(t * 32 * m + py * 8 * m).toFixed(1)}px, 0)`;
      const copyOp = smoothstep(range(p, 0.85, 0.89));
      setCopy(els.s5Copy, copyOp);
    } else {
      setCopy(els.s5Copy, 0);
    }

    // SYMMETRICAL VELVET CURTAINS (1->2 and 4->5)
    let curtainClosed = 0;
    if (p >= 0.14 && p <= 0.20) {
      curtainClosed = p <= 0.17 ? smoothstep(range(p, 0.14, 0.17)) : 1 - smoothstep(range(p, 0.17, 0.20));
    } else if (p >= 0.80 && p <= 0.86) {
      curtainClosed = p <= 0.83 ? smoothstep(range(p, 0.80, 0.83)) : 1 - smoothstep(range(p, 0.83, 0.86));
    }
    if (curtainClosed > 0.001) {
      const shift = (1 - curtainClosed) * 52;
      curtainL.style.visibility = "visible";
      curtainR.style.visibility = "visible";
      curtainL.style.transform = `translate3d(${(-shift).toFixed(2)}%, 0, 0)`;
      curtainR.style.transform = `translate3d(${shift.toFixed(2)}%, 0, 0)`;
    } else {
      curtainL.style.visibility = "hidden";
      curtainR.style.visibility = "hidden";
    }

    // VERTICAL GRANITE PILLAR WIPE (2->3 and 3->4)
    let pillarProgress = -1;
    if (p >= 0.36 && p <= 0.42) pillarProgress = smoothstep(range(p, 0.36, 0.42));
    else if (p >= 0.58 && p <= 0.64) pillarProgress = smoothstep(range(p, 0.58, 0.64));

    if (pillarProgress >= 0) {
      // Sweeps from +62% (off right) to -62% (off left), center crossing 0% at pillarProgress = 0.5
      const tx = (0.5 - pillarProgress) * 124;
      wipePillar.style.visibility = "visible";
      wipePillar.style.transform = `translate3d(${tx.toFixed(2)}%, 0, 0) scale(1.06)`;
    } else {
      wipePillar.style.visibility = "hidden";
    }
  }

  function currentScrollP() {
    if (forcedP !== null && Number.isFinite(forcedP)) return clamp(forcedP);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return clamp(window.scrollY / maxScroll);
  }

  let currentP = currentScrollP();
  let targetP = currentP;

  function tick() {
    targetP = currentScrollP();
    if (reducedMotion || isScreenshot) {
      currentP = targetP;
      smoothPtrX = 0;
      smoothPtrY = 0;
    } else {
      currentP += (targetP - currentP) * 0.14;
      smoothPtrX += (ptrX - smoothPtrX) * 0.08;
      smoothPtrY += (ptrY - smoothPtrY) * 0.08;
    }
    render(currentP, smoothPtrX, smoothPtrY);
    if (!isScreenshot) window.requestAnimationFrame(tick);
  }

  // Boot readiness strictly on Beat-0 images + fonts
  const bootImages = [els.s1Scene, els.s1Mid, els.s1Near];
  function waitImage(img) {
    if (img.complete && img.naturalWidth > 0) return Promise.resolve();
    return new Promise((resolve) => {
      const done = () => resolve();
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
      setTimeout(done, 3500);
    });
  }

  async function boot() {
    if (isScreenshot) {
      loader.style.display = "none";
    }
    render(currentP, 0, 0);
    await Promise.all([...bootImages.map(waitImage), document.fonts.ready]);
    if (!isScreenshot) {
      loader.classList.add("hidden");
      window.requestAnimationFrame(tick);
      // Warm-decode remaining layers asynchronously after Beat 0 boots
      document.querySelectorAll("img").forEach((img) => {
        if (!bootImages.includes(img) && img.decode) img.decode().catch(() => {});
      });
    } else {
      // Ensure active scene images at forced ?p are loaded too
      const allImgs = Array.from(document.querySelectorAll("img"));
      await Promise.all(allImgs.map(waitImage));
      render(currentP, 0, 0);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.body.id = "screenshot-ready";
        });
      });
    }
  }

  boot();
})();
