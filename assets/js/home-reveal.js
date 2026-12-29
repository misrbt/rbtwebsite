// Homepage opening reveal (index.html only), modelled on Apple's product
// pages at the user's request (2026-10-22). It sums up the whole website
// before the homepage proper, in chapters on one GSAP timeline scrubbed by
// the scroll position (scrolling up reverses it):
//   1. The Main Office team photo starts low, as a narrow window under the
//      headline, opens like a curtain and tips up to face the visitor, then
//      fills out to its full size while the headline lifts away; a soft
//      light sweeps across it once. (The headline and photo also ease in
//      once on load.)
//   2. The team photo steps back and fades, and the four product photos
//      slide in from either side in its place.
//   3–5. Our story, more than banking (properties, careers, events), and
//      the visitor's next step — each rises in,
//      holds, and lifts away for the next.
// Every photo is always shown whole. section-paging.js leaves the wheel
// free inside this section (data-paging-free) so the scrub is continuous.
// Without GSAP or with reduced motion the section is plain document flow.

document.addEventListener("DOMContentLoaded", () => {
  const reveal = document.querySelector(".home-reveal");
  if (!reveal || reveal.hidden) return; // hidden via the `hidden` attribute in index.html
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;
  gsap.registerPlugin(ScrollTrigger);

  const copy = reveal.querySelector(".home-reveal__copy");
  const frame = reveal.querySelector(".home-reveal__frame");
  const photo = frame.querySelector("img");
  const stage = reveal.querySelector(".home-reveal__stage");
  const lineup = reveal.querySelector(".home-reveal__lineup");
  const lineupTitle = lineup.querySelector(".home-reveal__lineup-title");
  const tiles = [...lineup.querySelectorAll(".home-reveal__tile")];
  const scenes = [...reveal.querySelectorAll(".home-reveal__scene")];

  reveal.classList.add("is-film");

  const LIFT = -80;

  // The left half of the lineup slides in from the left, the rest from the right.
  const fromSide = (i) => (i < tiles.length / 2 ? -90 : 90);

  // A scene's parts rise in one after another.
  const partsOf = (scene) => [...scene.children].flatMap((child) => (
    child.matches("ul, dl") ? [...child.children] : [child]
  ));

  const animated = [frame, photo, copy, lineup, lineupTitle, ...tiles, ...scenes, ...scenes.flatMap(partsOf)];
  let timeline = null;

  // Timeline units are fractions of the section's scroll length. Built
  // without invalidateOnRefresh (re-recording start values mid-scroll let
  // later scenes show through early); a resize rebuilds it instead.
  function build() {
    const progress = timeline ? timeline.scrollTrigger.progress : 0;
    if (timeline) {
      timeline.scrollTrigger.kill();
      timeline.kill();
      gsap.set(animated, { clearProps: "all" });
    }
    timeline = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: reveal, start: "top top", end: "bottom bottom", scrub: 0.6 },
    })
      // 1. The photo opens like a curtain from a narrow window, tips up to
      //    face the visitor and fills out to full size while the headline
      //    lifts away. A soft light sweeps across it once as it settles, and
      //    the picture eases from a slight zoom to its whole, uncropped frame.
      .fromTo(frame, { yPercent: 20, scale: 0.58, rotationX: 34, clipPath: "inset(0% 24% 0% 24% round 28px)" }, { yPercent: 45, scale: 0.64, rotationX: 0, clipPath: "inset(0% 16% 0% 16% round 28px)", duration: 0.08, ease: "power2.out" }, 0)
      .fromTo(photo, { scale: 1.22 }, { scale: 1, duration: 0.16, ease: "power2.out" }, 0)
      .to(copy, { yPercent: -35, scale: 0.96, autoAlpha: 0, duration: 0.055, ease: "power1.in" }, 0.065)
      .to(frame, { yPercent: 0, scale: 1, clipPath: "inset(0% 0% 0% 0% round 28px)", duration: 0.075, ease: "power3.inOut" }, 0.075)
      .fromTo(frame, { "--sheen": "-100%" }, { "--sheen": "100%", duration: 0.07, ease: "power1.inOut" }, 0.09)

      // 2. The building steps back; the products line up in its place.
      .to(frame, { scale: 0.82, autoAlpha: 0, duration: 0.05, ease: "power1.in" }, 0.2)
      .fromTo(lineupTitle, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.04, ease: "power2.out" }, 0.235)
      .fromTo(tiles, { autoAlpha: 0, x: (i) => fromSide(i), y: 40 }, { autoAlpha: 1, x: 0, y: 0, duration: 0.05, stagger: 0.008, ease: "power2.out" }, 0.24)
      .to(lineup, { y: LIFT, autoAlpha: 0, duration: 0.05, ease: "power1.in" }, 0.34);

    // 3–5. Each chapter rises in, holds, and lifts away (the last one stays).
    const SCENE_START = 0.38;
    const SCENE_SPAN = (1 - SCENE_START) / scenes.length;
    scenes.forEach((scene, index) => {
      const at = SCENE_START + index * SCENE_SPAN;
      timeline
        .set(scene, { autoAlpha: 1 }, at)
        .fromTo(partsOf(scene), { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.04, stagger: 0.008, ease: "power2.out" }, at);
      if (index < scenes.length - 1) {
        timeline.to(scene, { y: LIFT, autoAlpha: 0, duration: 0.035, ease: "power1.in" }, at + SCENE_SPAN - 0.04);
      }
    });
    timeline.to({}, { duration: 0.001 }, 1);

    // Chapters wait hidden until their turn.
    gsap.set(scenes, { autoAlpha: 0 });
    timeline.progress(progress);
  }
  build();

  // Entrance on load (plays once, not scrubbed): the headline lines, the
  // supporting copy and the photo ease in one after another.
  gsap.from([...copy.querySelectorAll(".home-reveal__eyebrow, .home-reveal__title span, .home-reveal__sub, .home-reveal__actions")], {
    autoAlpha: 0, y: 28, duration: 0.55, stagger: 0.06, ease: "power3.out", clearProps: "opacity,visibility,transform",
  });
  gsap.from(stage, { autoAlpha: 0, y: 32, duration: 0.7, delay: 0.15, ease: "power2.out", clearProps: "opacity,visibility,transform" });

  let resizeTimer = 0;
  let lastWidth = window.innerWidth;
  window.addEventListener("resize", () => {
    // Phones fire resize when the address bar shows or hides; only a real
    // width change moves the lineup.
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(build, 200);
  });

  // The section just became much taller; everything below must re-measure.
  // (scroll-behavior: smooth on <html> skews a refresh made away from the
  // top — see initBranchApplyToggle in main.js.)
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  ScrollTrigger.refresh();
  root.style.scrollBehavior = previous;
  if (window.AOS) window.AOS.refresh();
});
