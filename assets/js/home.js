/* Homepage hero carousel (2026-12-02 redesign).
   Slide 1 is the 60th-anniversary welcome, the bank's campaign banners
   follow. A plain crossfade that plays itself; reduced motion keeps it
   still (no autoplay, instant changes) and the dots still work. Without
   Swiper/JS only the first slide shows (see .hm-hero in home-v2.css). */
document.addEventListener("DOMContentLoaded", () => {
  const el = document.querySelector("[data-hm-hero]");
  if (!el || typeof Swiper === "undefined") return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.classList.add("is-ready");

  new Swiper(el, {
    effect: "fade",
    fadeEffect: { crossFade: true },
    loop: true,
    speed: reduceMotion ? 0 : 700,
    autoplay: reduceMotion ? false : { delay: 7000, disableOnInteraction: false, pauseOnMouseEnter: true },
    pagination: { el: el.parentElement.querySelector(".hm-hero__dots"), clickable: true },
    a11y: { enabled: true },
  });

  // Banners are lazy images; load them once the hero is on screen so a
  // slide never fades in empty.
  el.querySelectorAll("img[loading='lazy']").forEach((img) => {
    img.loading = "eager";
  });
});
