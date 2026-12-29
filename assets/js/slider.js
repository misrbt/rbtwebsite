// Swiper carousels — testimonials and hero. Autoplay is disabled under
// prefers-reduced-motion; sliders remain manually navigable either way
// (this is content, not decoration, so it never disappears).

document.addEventListener("DOMContentLoaded", () => {
  if (typeof Swiper === "undefined") return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const sharedOptions = {
    slidesPerView: 1,
    spaceBetween: 24,
    pagination: { clickable: true },
    autoplay: reduceMotion ? false : { delay: 5000, disableOnInteraction: true },
    breakpoints: {
      720: { slidesPerView: 2 },
      1080: { slidesPerView: 3 },
    },
  };

  const testimonialEl = document.querySelector("[data-testimonial-slider]");
  if (testimonialEl) new Swiper(testimonialEl, sharedOptions);

  // Homepage hero: pagination dots + autoplay, no prev/next chevrons — see
  // Apple TV+'s own carousel, which navigates via dots and by clicking a
  // peeking side slide only. Multi-slide heroes (currently just the
  // homepage) get that "peek" layout — centered active slide with
  // neighbors visible at the edges — via slidesPerView:"auto" +
  // centeredSlides; a single-slide hero (Products & Services, Careers,
  // Contact) stays a plain full-width slide, matching the CSS's own
  // :has(two slides) gate.
  const heroEl = document.querySelector("[data-hero-slider]");
  if (heroEl) {
    const heroSection = heroEl.closest(".home-hero");
    const heroSlideCount = heroEl.querySelectorAll(".swiper-slide").length;
    const hasMultipleHeroSlides = heroSlideCount > 1;
    heroSection.classList.toggle("home-hero--carousel", hasMultipleHeroSlides);
    // Homepage showcase: the banners turn in 3D like angled glass panes —
    // neighbours swing back into depth on either side. Reduced motion keeps
    // the flat peek carousel.
    const showcase = hasMultipleHeroSlides && !reduceMotion;
    heroSection.classList.toggle("home-hero--showcase", showcase);
    new Swiper(heroEl, {
      ...(showcase
        ? {
            effect: "coverflow",
            coverflowEffect: { rotate: 18, stretch: 0, depth: 220, modifier: 1, scale: 0.94, slideShadows: false },
            grabCursor: true,
          }
        : {}),
      initialSlide: 0,
      slidesPerView: hasMultipleHeroSlides ? "auto" : 1,
      centeredSlides: hasMultipleHeroSlides,
      spaceBetween: hasMultipleHeroSlides ? 16 : 0,
      slideToClickedSlide: hasMultipleHeroSlides,
      speed: reduceMotion ? 0 : showcase ? 1100 : 500,
      loop: hasMultipleHeroSlides,
      autoplay:
        reduceMotion || !hasMultipleHeroSlides
          ? false
          : { delay: 9000, disableOnInteraction: false },
      pagination: {
        el: heroSection.querySelector(".swiper-pagination"),
        clickable: true,
      },
    });

    // The banners are large lazy-loaded PNGs; one decoding mid-slide made
    // the turn stutter. As the carousel approaches the screen, load and
    // decode every banner (Swiper's loop clones included) up front.
    if (hasMultipleHeroSlides && "IntersectionObserver" in window) {
      const warm = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        warm.disconnect();
        heroEl.querySelectorAll("img").forEach((img) => {
          img.loading = "eager";
          if (img.decode) img.decode().catch(() => {});
        });
      }, { rootMargin: "1500px 0px" });
      warm.observe(heroSection);
    }
  }

  // Event Highlights carousel. Show all five cards at desktop widths while
  // keeping navigation available through the repeated slide set.
  const eventsHighlightsEl = document.querySelector("[data-events-highlights-slider]");
  if (eventsHighlightsEl) {
    const eventsSection = eventsHighlightsEl.closest(".events-highlights__carousel");
    const highlightsWrapper = eventsHighlightsEl.querySelector(".swiper-wrapper");
    // Keep both arrows useful when all five original highlights fit in view.
    [...highlightsWrapper.children].forEach((slide) => {
      highlightsWrapper.appendChild(slide.cloneNode(true));
    });
    new Swiper(eventsHighlightsEl, {
      slidesPerView: 1.1,
      spaceBetween: 20,
      speed: reduceMotion ? 0 : 500,
      loop: true,
      navigation: {
        nextEl: eventsSection.querySelector("[data-events-highlights-next]"),
        prevEl: eventsSection.querySelector("[data-events-highlights-prev]"),
      },
      breakpoints: {
        640:  { slidesPerView: 2,   spaceBetween: 20 },
        900:  { slidesPerView: 3,   spaceBetween: 24 },
        1100: { slidesPerView: 5,   spaceBetween: 16 },
      },
    });
  }

  const loanEl = document.querySelector("[data-loan-slider]");
  if (loanEl) {
    const loanSection = loanEl.closest(".products-loans__carousel");
    new Swiper(loanEl, {
      slidesPerView: 1.15,
      spaceBetween: 20,
      speed: reduceMotion ? 0 : 500,
      navigation: {
        nextEl: loanSection.querySelector("[data-loan-next]"),
        prevEl: loanSection.querySelector("[data-loan-prev]"),
      },
      breakpoints: {
        640: { slidesPerView: 2.2, spaceBetween: 20 },
        900: { slidesPerView: 3.2, spaceBetween: 24 },
        // laptops and desktops: all five loans in one row, no scrolling
        // (2026-12-10, user request); the arrows hide themselves then
        1024: { slidesPerView: 5, spaceBetween: 20 },
      },
      on: {
        init(sw) { loanSection.classList.toggle("is-all-shown", sw.isLocked); },
        resize(sw) { loanSection.classList.toggle("is-all-shown", sw.isLocked); },
        lock() { loanSection.classList.add("is-all-shown"); },
        unlock() { loanSection.classList.remove("is-all-shown"); },
      },
    });
  }
});
