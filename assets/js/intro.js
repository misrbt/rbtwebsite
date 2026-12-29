/* Introduction for landing.html, modelled on Apple's product pages at the
   user's request.
   - Hero: the Main Office photograph starts tilted back below the headline
     and, as you scroll, tilts up and opens out to its full size (like a
     laptop lid opening), while the headline lifts away. One GSAP timeline
     scrubbed by the scroll position (smoothed by Lenis), so scrolling up
     reverses it exactly.
   - "Get the highlights": a horizontal gallery of large panels with dots
     and arrows; it works by native horizontal scrolling too.
   - Closing: settling on it continues to the homepage (fade to black).
   Without GSAP, with reduced motion, or with the motion toggle off, the
   page stays in ordinary document flow with everything readable. */
(() => {
  "use strict";
  const page = document.body;
  const hero = document.querySelector(".intro-hero");
  if (!hero) return;
  const copy = hero.querySelector(".intro-hero__copy");
  const frame = hero.querySelector(".intro-hero__frame");
  const caption = hero.querySelector(".intro-hero__caption");
  const control = document.querySelector("[data-intro-motion]");
  const reducedQuery = matchMedia("(prefers-reduced-motion: reduce)");
  const enterHref = document.querySelector(".intro-skip")?.getAttribute("href") || "index.html";

  let manuallyOff = false;
  try { manuallyOff = sessionStorage.getItem("rbt-intro-motion") === "off"; } catch (_) { /* Storage is optional. */ }
  let context = null;
  let lenis = null;
  let lenisTick = null;

  const motionAllowed = () => !reducedQuery.matches && !manuallyOff && Boolean(window.gsap && window.ScrollTrigger);

  /* ---------- Auto-continue from the closing section ---------- */
  // There's no "Enter the website" button: settling on the closing section
  // reads as "I'm done". After a beat to read it, fade to black and
  // continue; scrolling back away at any point cancels it.
  const closing = document.querySelector(".intro-closing");
  const status = document.querySelector("[data-enter-status]");
  const AUTO_ENTER_DELAY_MS = 1800;
  const AUTO_ENTER_FADE_MS = 2000;
  let autoEnterTimer = null;
  let autoEnterFadeTimer = null;

  function cancelAutoEnter() {
    clearTimeout(autoEnterTimer);
    clearTimeout(autoEnterFadeTimer);
    autoEnterTimer = null;
    autoEnterFadeTimer = null;
    page.classList.remove("intro-exiting");
    if (status) status.textContent = "";
  }

  function armAutoEnter() {
    if (autoEnterTimer || autoEnterFadeTimer) return;
    if (status) status.textContent = "Taking you to the website…";
    autoEnterTimer = setTimeout(() => {
      autoEnterTimer = null;
      page.classList.add("intro-exiting");
      autoEnterFadeTimer = setTimeout(() => {
        if (window.rbtEnterHome) window.rbtEnterHome();
        else window.location.replace(enterHref);
      }, reducedQuery.matches ? 0 : AUTO_ENTER_FADE_MS);
    }, AUTO_ENTER_DELAY_MS);
  }

  if (closing && "IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= .6) armAutoEnter();
      else cancelAutoEnter();
    }, { threshold: [0, .6] }).observe(closing);
  }
  window.addEventListener("pagehide", cancelAutoEnter);

  /* ---------- Smooth scrolling (Lenis), on GSAP's ticker ---------- */
  // Wheel only; touch keeps native scrolling (Lenis' default), and
  // horizontal swipes still reach the gallery.
  function startSmoothScroll() {
    if (!window.Lenis || lenis) return;
    lenis = new window.Lenis({ lerp: .09, wheelMultiplier: .9 });
    lenis.on("scroll", window.ScrollTrigger.update);
    lenisTick = (time) => { lenis?.raf(time * 1000); };
    window.gsap.ticker.add(lenisTick);
    window.gsap.ticker.lagSmoothing(0);
  }

  function stopSmoothScroll() {
    if (lenisTick) {
      window.gsap?.ticker.remove(lenisTick);
      window.gsap?.ticker.lagSmoothing(500, 33);
    }
    lenis?.destroy();
    lenis = null;
    lenisTick = null;
  }

  /* ---------- The film ---------- */
  function syncControl() {
    if (!control) return;
    const allowed = motionAllowed();
    control.disabled = reducedQuery.matches;
    control.setAttribute("aria-pressed", String(!allowed));
    control.setAttribute("aria-label", reducedQuery.matches ? "Reduced motion is on" : allowed ? "Turn off animation" : "Turn on animation");
  }

  function teardown() {
    context?.revert();
    context = null;
    stopSmoothScroll();
    page.classList.remove("intro-film-on");
  }

  function buildFilm() {
    teardown();
    syncControl();
    if (!motionAllowed()) {
      window.ScrollTrigger?.refresh();
      return;
    }
    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);
    page.classList.add("intro-film-on");

    context = gsap.context(() => {
      // Timeline units are fractions of the hero's scroll length.
      const reveal = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom bottom", scrub: .6, invalidateOnRefresh: true },
      });
      reveal
        // The photograph sits low and tilted back, then tilts up to face us.
        .fromTo(frame, { yPercent: 20, scale: .58, rotationX: 62 }, { yPercent: 45, scale: .64, rotationX: 0, duration: .4, ease: "power1.out" }, 0)
        // The headline lifts away as the photo opens out to its full size.
        .to(copy, { yPercent: -35, autoAlpha: 0, duration: .3, ease: "power1.in" }, .34)
        .to(frame, { yPercent: 0, scale: 1, duration: .4, ease: "power2.inOut" }, .4)
        .fromTo(caption, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .12 }, .82)
        .to({}, { duration: .06 });

      // The gallery's panels arrive from the right, once.
      gsap.from(".intro-highlights__head h2", {
        y: 32, autoAlpha: 0, duration: .9, ease: "power3.out",
        scrollTrigger: { trigger: ".intro-highlights", start: "top 80%" },
      });
      gsap.from(".intro-gallery__item", {
        x: 140, autoAlpha: 0, duration: 1.1, ease: "power3.out", stagger: .08,
        scrollTrigger: { trigger: ".intro-gallery", start: "top 85%" },
      });
      gsap.from(".intro-closing > *", {
        y: 28, autoAlpha: 0, duration: .9, ease: "power3.out", stagger: .1,
        scrollTrigger: { trigger: ".intro-closing", start: "top 70%" },
      });
    });

    startSmoothScroll();
    ScrollTrigger.refresh();
  }

  // In-page links glide when Lenis is running.
  document.querySelectorAll('.intro a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target || !lenis) return;
      event.preventDefault();
      lenis.scrollTo(target, { offset: 0, duration: 1.4 });
    });
  });

  /* ---------- Highlights gallery ---------- */
  function initGallery() {
    const gallery = document.querySelector("[data-gallery]");
    if (!gallery) return;
    const track = gallery.querySelector("[data-gallery-track]");
    const items = [...track.children];
    const controls = gallery.querySelector("[data-gallery-controls]");
    const dotsWrap = gallery.querySelector("[data-gallery-dots]");
    const prev = gallery.querySelector("[data-gallery-prev]");
    const next = gallery.querySelector("[data-gallery-next]");
    let current = 0;
    let frameId = 0;

    track.tabIndex = 0;
    const dots = items.map((item, index) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "intro-gallery__dot";
      const name = (item.getAttribute("aria-label") || "").split(": ")[1] || `highlight ${index + 1}`;
      dot.setAttribute("aria-label", `Show ${name}`);
      dot.addEventListener("click", () => go(index));
      dotsWrap.append(dot);
      return dot;
    });
    controls.hidden = false;

    const startPad = () => parseFloat(getComputedStyle(track).paddingLeft) || 0;
    const maxScroll = () => track.scrollWidth - track.clientWidth;

    function go(index) {
      const item = items[Math.max(0, Math.min(items.length - 1, index))];
      track.scrollTo({ left: item.offsetLeft - startPad(), behavior: reducedQuery.matches ? "auto" : "smooth" });
    }

    function update() {
      frameId = 0;
      const left = track.scrollLeft;
      const atEnd = left >= maxScroll() - 2;
      current = atEnd ? items.length - 1 : items.reduce((best, item, index) => (
        Math.abs(item.offsetLeft - startPad() - left) < Math.abs(items[best].offsetLeft - startPad() - left) ? index : best
      ), 0);
      dots.forEach((dot, index) => dot.setAttribute("aria-current", String(index === current)));
      prev.disabled = left <= 2;
      next.disabled = atEnd;
    }

    track.addEventListener("scroll", () => { if (!frameId) frameId = requestAnimationFrame(update); }, { passive: true });
    window.addEventListener("resize", update);
    prev.addEventListener("click", () => go(current - 1));
    next.addEventListener("click", () => go(current + 1));
    track.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") { event.preventDefault(); go(current + 1); }
      if (event.key === "ArrowLeft") { event.preventDefault(); go(current - 1); }
    });
    update();
  }

  /* ---------- Start ---------- */
  page.classList.add("intro-has-controls");
  control?.addEventListener("click", () => {
    manuallyOff = !manuallyOff;
    try { sessionStorage.setItem("rbt-intro-motion", manuallyOff ? "off" : "on"); } catch (_) { /* Storage is optional. */ }
    buildFilm();
  });
  reducedQuery.addEventListener("change", buildFilm);
  initGallery();
  buildFilm();
  const refresh = () => { window.ScrollTrigger?.refresh(); };
  window.addEventListener("load", refresh, { once: true });
  document.fonts?.ready.then(refresh);
  window.addEventListener("pageshow", (event) => { if (event.persisted) refresh(); });
})();
