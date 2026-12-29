// GSAP-driven animation: hero entrance, hover-lift and one-time scroll
// reveals (AOS fallback). Marketing/informational pages only — this
// script must never be included on login, account, or transaction pages
// (see CLAUDE.md).
//
// Progressive enhancement: every animated element is already visible and
// usable in plain CSS with zero JS. This file only adds motion on top of
// a page that already works — it never hides content pending a script.

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Apply a restrained, consistent reveal pattern without changing page
// content or requiring every template to duplicate animation attributes.
// If AOS is unavailable, the CSS fallback keeps every element visible.
function prepareProfessionalReveals() {
  const singleTargets = document.querySelectorAll([
    ".section-heading:not([data-aos])",
    ".legal-title__heading:not([data-aos])",
    ".legal-title__meta:not([data-aos])",
    ".contact-assistance__notice:not([data-aos])",
  ].join(","));

  singleTargets.forEach((target) => {
    // A scroll film (about-board-story.js, products-story.js) animates its own headings.
    if (!target.closest(".is-cinematic")) target.setAttribute("data-aos", "fade-up");
  });

  const groups = [
    ".contact-assistance__grid",
    ".contact-branches__grid",
    ".quick-services__grid",
    ".products__grid",
    ".properties-grid",
    ".careers-jobs__grid",
    ".events-grid",
    ".about-values__grid",
    ".sitemap-grid",
    ".products-deposit__grid",
    ".products-extra__items",
    ".careers-why__grid",
    ".about-board__grid",
    ".home-about__stats",
    ".products-trust__stats",
    ".contact-channels",
    ".site-footer > .container",
  ];

  groups.forEach((selector) => {
    document.querySelectorAll(selector).forEach((group) => {
      // A scroll film (about-board-story.js, products-story.js) animates these itself.
      if (group.closest(".is-cinematic")) return;
      [...group.children].forEach((item, index) => {
        if (!item.hasAttribute("data-aos")) item.setAttribute("data-aos", "fade-up");
        if (!item.hasAttribute("data-aos-delay")) {
          item.setAttribute("data-aos-delay", String(Math.min(index % 4, 3) * 60));
        }
      });
    });
  });

  document.querySelectorAll("[data-aos]").forEach((target) => {
    const requestedDelay = Number.parseInt(target.getAttribute("data-aos-delay") || "0", 10);
    const safeDelay = Number.isFinite(requestedDelay) ? Math.min(Math.max(requestedDelay, 0), 240) : 0;
    target.style.setProperty("--motion-delay", `${safeDelay}ms`);

    target.addEventListener("transitionend", (event) => {
      if (!target.classList.contains("aos-animate")) return;
      if (event.propertyName !== "opacity" && event.propertyName !== "transform") return;
      target.classList.add("motion-revealed");
    });
  });
}

/* ==========================================================================
   Scroll reveals
   Every section uses the same short fade-up. It plays once, when the
   section comes into view, and then stays put: nothing follows the scroll
   position (no scrub, no pinning). On 2026-10-30 the user asked for less
   motion and for every reveal to finish in one go "just like the
   properties do", so the earlier per-section 3D gestures, layered heading
   assembly, scroll-scrubbed tilts, homepage band stack, hero recede/drift
   and pointer card tilt were removed. Only transform + opacity are
   animated, each tween clears its inline styles when done, and none of it
   runs under reduced motion.
   ========================================================================== */

const REVEAL = { from: { opacity: 0, y: 24 }, ease: "power2.out", duration: 0.45 };

// Where a reveal fires: when the element's top crosses `ratio` of the
// viewport — but never later than just short of the page's maximum scroll,
// or rows in the last strip of the page (the footer legal line) could
// never be reached and would stay hidden. Not clamped at 0: an element
// already on the first screen gets a negative start, which ScrollTrigger
// treats as already passed and plays on load. (Clamping to 0 left the
// first screen waiting for a scroll that a visitor may never make.)
function revealStart(target, ratio) {
  return () => {
    const top = target.getBoundingClientRect().top + window.scrollY - window.innerHeight * ratio;
    return Math.min(top, ScrollTrigger.maxScroll(window) - 4);
  };
}

function initGsapScrollReveals() {
  if (prefersReducedMotion()) return false;
  if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return false;

  // Steady page changes (2026-12-09, user request: opening a page must not
  // look like a refresh): whatever is already on screen when the page opens
  // is shown as it is; only content further down fades up as it scrolls in.
  // A page opened at a #section lands below the top, so judge by where it
  // will land.
  const landing = (() => {
    if (!location.hash || location.hash.length < 2) return 0;
    try {
      const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      return el ? el.getBoundingClientRect().top + window.scrollY : 0;
    } catch (e) {
      return 0;
    }
  })();
  const firstScreenEnd = Math.max(window.scrollY, landing) + window.innerHeight;
  const targets = [...document.querySelectorAll("[data-aos]")].filter((target) => {
    const box = target.getBoundingClientRect();
    return box.top + window.scrollY >= firstScreenEnd;
  });
  if (!targets.length) return false;

  try {
    gsap.registerPlugin(ScrollTrigger);
    document.documentElement.classList.add("gsap-motion");
    const pendingReveals = [];

    targets.forEach((target) => {
      const requestedDelay = Number.parseInt(target.getAttribute("data-aos-delay") || "0", 10);
      const baseDelay = Number.isFinite(requestedDelay) ? Math.min(Math.max(requestedDelay, 0), 240) : 0;
      // Short stagger so a row still reads as a sequence, but content is
      // never kept waiting.
      const delay = Math.min(baseDelay, 180) / 1000;

      gsap.set(target, { ...REVEAL.from, willChange: "transform,opacity" });

      pendingReveals.push(gsap.to(target, {
        opacity: 1,
        y: 0,
        duration: REVEAL.duration,
        delay,
        ease: REVEAL.ease,
        clearProps: "opacity,transform,willChange",
        scrollTrigger: {
          trigger: target,
          start: revealStart(target, 0.9),
          once: true,
          invalidateOnRefresh: true,
        },
      }));
    });

    window.addEventListener("load", () => ScrollTrigger.refresh(), { once: true });

    // Safety net: a reveal's from-state offset can make the page briefly
    // taller than it really is, which can leave a trigger in the last strip
    // of the page (the footer legal row) just out of reach. Reaching the
    // bottom plays anything still waiting.
    function flushAtBottom() {
      const doc = document.documentElement;
      if (window.innerHeight + window.scrollY < doc.scrollHeight - 2) return;
      pendingReveals.forEach((tween) => {
        if (tween.progress() > 0 || tween.isActive()) return;
        // kill(revert, allowAnimation): without allowAnimation, killing the
        // trigger also kills the tween, leaving the element stuck hidden.
        if (tween.scrollTrigger) tween.scrollTrigger.kill(false, true);
        tween.play();
      });
    }
    window.addEventListener("scroll", flushAtBottom, { passive: true });
    return true;
  } catch (error) {
    document.documentElement.classList.remove("gsap-motion");
    gsap.set(targets, { clearProps: "opacity,transform,willChange" });
    return false;
  }
}

function initHeroEntrance() {
  const targets = document.querySelectorAll("[data-animate-entrance]");
  if (!targets.length || typeof gsap === "undefined") return;
  if (prefersReducedMotion()) return;

  gsap.from(targets, {
    opacity: 0,
    y: 20,
    duration: 0.45,
    ease: "power2.out",
    stagger: 0.08,
  });
}

function initHoverLift() {
  if (prefersReducedMotion() || typeof gsap === "undefined") return;

  // Only the transform is GSAP-driven — box-shadow crossfade is left to the
  // plain CSS transition already on .card (see assets/css/style.css).
  document.querySelectorAll("[data-hover-lift]:not(.property-card)").forEach((el) => {
    el.addEventListener("pointerenter", () => gsap.to(el, { y: -6, duration: 0.25, ease: "power2.out" }));
    el.addEventListener("pointerleave", () => gsap.to(el, { y: 0, duration: 0.25, ease: "power2.out" }));
  });
}

document.addEventListener("DOMContentLoaded", () => {
  prepareProfessionalReveals();

  const gsapScrollReady = initGsapScrollReveals();

  if (!gsapScrollReady && typeof AOS !== "undefined") {
    AOS.init({
      disable: () => prefersReducedMotion(),
      once: true,
      duration: 400,
      offset: 56,
      anchorPlacement: "top-bottom",
    });
  }

  initHeroEntrance();
  initHoverLift();
});
