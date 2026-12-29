// Products & Services — the page as a scroll-driven story in four scenes.
//
// Each section becomes a scene that plays as the reader scrolls, and every
// scene ends on the section exactly as it is built, so the page reads the
// same once the story has played:
//   1. Save    — Deposit Products: coins drop out of the air and stack into
//                two piles, and each pile turns into its account card.
//   2. Borrow  — Loan Products: a growth line climbs behind the row while
//                the loan cards rise off the floor one by one, like bars on
//                a chart, each icon drawing itself line by line.
//   3. Pay     — Digital & Other Services: the two panels swing in from
//                either side like something handed across a counter, and
//                the services are dealt into their panels.
//   4. Belong  — More Than a Financial Services: the card stands up off the
//                table, the heart beats, and the three values land in
//                place.
// A scene that fits on screen pins and plays over roughly one to two
// screens of scroll; one that doesn't (a phone's single column) plays as
// it scrolls past instead. Everything is scrubbed, so scrolling back up
// plays it in reverse.
//
// The content is the page's own — nothing is retyped or replaced. The few
// added layers (coins, growth line) are decorative and
// aria-hidden.
//
// Progressive enhancement: without GSAP/ScrollTrigger, or with reduced
// motion requested, nothing here runs and the page renders exactly as
// before. Must load BEFORE animations.js, so these sections are handed to
// the story before the generic scroll reveals claim them.

(function () {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SVG = "http://www.w3.org/2000/svg";

  function el(tag, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.setAttribute("aria-hidden", "true");
    return node;
  }

  // An outline icon set up to draw itself: every shape gets a path length
  // of 1, so one dash offset tween (1 → 0) draws any of them.
  function drawable(scope) {
    const shapes = [...scope.querySelectorAll("svg path, svg rect, svg circle, svg line, svg polyline")].filter(
      (shape) => shape.getAttribute("fill") === "none" || shape.closest("svg").getAttribute("fill") === "none"
    );
    shapes.forEach((shape) => {
      shape.setAttribute("pathLength", "1");
      shape.style.strokeDasharray = "1";
    });
    return shapes;
  }

  // Position of `node` inside `frame` (which must be positioned), ignoring
  // transforms — so it can be measured mid-animation.
  function offsetWithin(node, frame) {
    let x = 0;
    let y = 0;
    while (node && node !== frame) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent;
    }
    return { x, y };
  }

  function centreWithin(node, frame) {
    const at = offsetWithin(node, frame);
    return { x: at.x + node.offsetWidth / 2, y: at.y + node.offsetHeight / 2 };
  }

  // A heading wipes on from its leading edge (from the middle when it is
  // centred), as if being printed.
  function wipe(film, target, at, centred) {
    if (!target) return;
    film.fromTo(
      target,
      { clipPath: centred ? "inset(-10% 50% -10% 50%)" : "inset(-10% 100% -10% 0%)", y: 18, autoAlpha: 0 },
      { clipPath: "inset(-10% 0% -10% 0%)", y: 0, autoAlpha: 1, duration: 0.35, ease: "power2.out" },
      at
    );
  }

  function rule(film, target, at, centred) {
    if (!target) return;
    film.fromTo(
      target,
      { scaleX: 0, transformOrigin: centred ? "50% 50%" : "0% 50%" },
      { scaleX: 1, duration: 0.3, ease: "power2.out" },
      at
    );
  }

  function rise(film, target, at, distance) {
    if (!target) return;
    film.fromTo(target, { y: distance || 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.3, ease: "power2.out" }, at);
  }

  function draw(film, shapes, at, duration) {
    if (!shapes.length) return;
    film.fromTo(shapes, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: duration || 0.4, ease: "power1.inOut" }, at);
  }

  // Each section's pin (if it has one), for the hand-over to the next.
  const holds = new WeakMap();

  const headerHeight = () => {
    const header = document.querySelector(".site-header");
    return header ? header.getBoundingClientRect().height : 0;
  };

  // Hands a section to the story and wires its timeline to scroll. A
  // section that fits below the header is held there, centred, at its own
  // natural height while its scene plays (neighbouring sections stay in
  // view around it, so no empty band of background appears); a taller one
  // plays as it scrolls past instead.
  function stage(section, film, screens, content) {
    const room = () => window.innerHeight - headerHeight();
    const fits = section.offsetHeight <= room();

    // Their own hover transitions would drag the scrub out (.is-filming
    // switches them off), and once the scene has played the transforms are
    // handed back so hover and the pointer tilt work as usual.
    const filming = (on) => section.classList.toggle("is-filming", on);
    const settle = () => gsap.set(content, { clearProps: "transform,clipPath" });

    // The scene starts playing as soon as the section comes into view (so
    // it never scrolls in as an empty band of colour) and finishes while
    // the section is held centred on screen.
    let hold = null;
    if (fits) {
      hold = ScrollTrigger.create({
        trigger: section,
        pin: true,
        anticipatePin: 1,
        start: () => `center ${headerHeight() + room() / 2}px`,
        end: () => "+=" + window.innerHeight * screens,
        invalidateOnRefresh: true,
      });
      holds.set(section, hold);
    }
    ScrollTrigger.create({
      animation: film,
      trigger: section,
      start: "top 85%",
      end: hold ? () => hold.end : "bottom 85%",
      scrub: 0.6,
      invalidateOnRefresh: true,
      onEnterBack: () => filming(true),
    });
    // The scrub reaches the end however the reader got there (a slow
    // scroll, a fling, a jump link), so hand the elements back then.
    film.eventCallback("onComplete", () => {
      settle();
      filming(false);
    });
    film.eventCallback("onReverseComplete", () => filming(true));
    filming(true);
  }

  function claim(section) {
    section.querySelectorAll("[data-aos]").forEach((node) => {
      node.removeAttribute("data-aos");
      node.removeAttribute("data-aos-delay");
    });
    section.classList.add("is-cinematic", "pstory");
  }

  /* ---- 1. Save — Deposit Products ---------------------------------- */

  function depositScene(section, compact) {
    const layout = section.querySelector(".products-deposit__layout");
    const tiles = [...section.querySelectorAll(".product-tile")];
    if (!layout || !tiles.length) return;
    claim(section);

    const intro = section.querySelector(".products-deposit__intro");
    const badge = section.querySelector(".products-deposit__icon");
    const film = gsap.timeline({ defaults: { ease: "none" } });

    // The bank's badge spins in out of the distance like a tossed coin.
    film.fromTo(
      badge,
      { z: -800, rotateY: -540, scale: 0.4, autoAlpha: 0, transformPerspective: 900 },
      { z: 0, rotateY: 0, scale: 1, autoAlpha: 1, duration: 0.55, ease: "power3.out" },
      0
    );
    wipe(film, intro.querySelector("h2"), 0.15);
    rule(film, intro.querySelector(".section-heading__rule"), 0.35);
    rise(film, intro.querySelector("p"), 0.4);

    // Coins fall and stack into one pile per account card.
    const PER_PILE = compact ? 6 : 8;
    const piles = el("div", "pstory-coins");
    layout.appendChild(piles);
    const coinSize = compact ? 34 : 44;

    tiles.forEach((tile, t) => {
      const coins = [];
      for (let i = 0; i < PER_PILE; i++) {
        const coin = el("span", "pstory-coin");
        coin.style.setProperty("--coin", `${coinSize}px`);
        piles.appendChild(coin);
        coins.push(coin);
      }
      const spot = () => centreWithin(tile, layout);
      const land = t * 0.15 + 0.45;

      coins.forEach((coin, i) => {
        gsap.set(coin, { autoAlpha: 0 });
        film.fromTo(
          coin,
          {
            x: () => spot().x - coinSize / 2 + (i % 2 ? 14 : -10),
            y: () => spot().y - coinSize / 2 - window.innerHeight * 0.6,
            rotateX: -260,
            rotateZ: (i * 47) % 90 - 45,
            autoAlpha: 0,
            transformPerspective: 600,
          },
          {
            x: () => spot().x - coinSize / 2,
            y: () => spot().y - coinSize / 2 + 18 - i * (coinSize * 0.16),
            rotateX: 68,
            rotateZ: 0,
            autoAlpha: 1,
            duration: 0.3,
            ease: "bounce.out",
          },
          land + i * 0.06
        );
      });

      // The pile becomes the card: the coins sink away as the card rises
      // out of them, opening up to its full size.
      const reveal = land + PER_PILE * 0.06 + 0.25;
      film.to(coins, { autoAlpha: 0, scale: 0.6, y: () => spot().y - coinSize / 2 + 30, duration: 0.25, ease: "power2.in", stagger: 0.015 }, reveal);
      film.fromTo(
        tile,
        { scale: 0.25, rotateX: 70, y: 40, autoAlpha: 0, transformPerspective: 1000, transformOrigin: "50% 100%" },
        { scale: 1, rotateX: 0, y: 0, autoAlpha: 1, duration: 0.45, ease: "back.out(1.3)" },
        reveal + 0.05
      );
      film.fromTo(
        tile.querySelector(".product-tile__icon"),
        { scale: 0, rotate: -30 },
        { scale: 1, rotate: 0, duration: 0.3, ease: "back.out(2)" },
        reveal + 0.3
      );
      wipe(film, tile.querySelector("h3"), reveal + 0.35);
      rise(film, tile.querySelector(".product-tile__body p"), reveal + 0.45, 12);
      film.fromTo(
        tile.querySelector(".product-tile__arrow"),
        { x: -24, scale: 0.4, autoAlpha: 0 },
        { x: 0, scale: 1, autoAlpha: 1, duration: 0.25, ease: "back.out(2)" },
        reveal + 0.55
      );
    });

    rise(film, section.querySelector(".product-disclosure"), film.duration() - 0.1, 16);
    film.to({}, { duration: 0.3 }); // hold on the finished section

    const content = [badge, intro.querySelector("h2"), ...tiles, ...section.querySelectorAll(".product-tile__icon, .product-tile h3, .product-tile__arrow")];
    stage(section, film, 1.1, content);
  }

  /* ---- 2. Borrow — Loan Products ----------------------------------- */

  function loanScene(section, compact) {
    const cards = [...section.querySelectorAll(".loan-card")];
    const carousel = section.querySelector(".products-loans__carousel");
    if (!cards.length || !carousel) return;
    claim(section);

    const heading = section.querySelector(".section-heading");
    const film = gsap.timeline({ defaults: { ease: "none" } });

    wipe(film, heading.querySelector("h2"), 0, true);
    rise(film, heading.querySelector("p"), 0.2);
    rule(film, heading.querySelector(".section-heading__rule"), 0.3, true);

    // A growth line climbs behind the row for the whole scene.
    const chart = document.createElementNS(SVG, "svg");
    chart.setAttribute("class", "pstory-growth");
    chart.setAttribute("aria-hidden", "true");
    const line = document.createElementNS(SVG, "path");
    line.setAttribute("class", "pstory-growth__line");
    line.setAttribute("pathLength", "1");
    const area = document.createElementNS(SVG, "path");
    area.setAttribute("class", "pstory-growth__area");
    chart.append(area, line);
    carousel.prepend(chart);

    // Drawn in the chart's real pixel size (a stretched viewBox would
    // distort the stroke), so it is re-laid out whenever the page is.
    const CURVE = [[0, 38], [12, 37], [18, 30], [28, 31], [44, 22], [54, 23], [70, 12], [80, 11], [94, 3], [100, 2]];
    const layoutChart = () => {
      const w = chart.clientWidth || carousel.offsetWidth;
      const h = chart.clientHeight || carousel.offsetHeight;
      const p = CURVE.map(([x, y]) => `${((x / 100) * w).toFixed(1)} ${((y / 40) * h).toFixed(1)}`);
      const d = `M${p[0]} C ${p[1]}, ${p[2]}, ${p[3]} S ${p[4]}, ${p[5]} S ${p[6]}, ${p[7]} S ${p[8]}, ${p[9]}`;
      chart.setAttribute("viewBox", `0 0 ${w} ${h}`);
      line.setAttribute("d", d);
      area.setAttribute("d", `${d} L${w} ${h} L0 ${h} Z`);
    };
    layoutChart();
    ScrollTrigger.addEventListener("refreshInit", layoutChart);

    film.fromTo(line, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.35 + cards.length * 0.22, ease: "power1.inOut" }, 0.3);
    film.fromTo(area, { autoAlpha: 0, scaleY: 0, transformOrigin: "50% 100%" }, { autoAlpha: 1, scaleY: 1, duration: 0.35 + cards.length * 0.22 }, 0.3);

    // Each card grows up off the floor like the next bar on the chart.
    cards.forEach((card, i) => {
      const at = 0.4 + i * 0.22;
      film.fromTo(
        card,
        { y: compact ? 120 : 220, rotateX: 78, z: -160, autoAlpha: 0, transformPerspective: 1000, transformOrigin: "50% 100%" },
        { y: 0, rotateX: 0, z: 0, autoAlpha: 1, duration: 0.5, ease: "back.out(1.2)" },
        at
      );
      film.fromTo(
        card.querySelector(".loan-card__icon"),
        { scale: 0.5, rotate: -12 },
        { scale: 1, rotate: 0, duration: 0.35, ease: "back.out(1.8)" },
        at + 0.15
      );
      draw(film, drawable(card.querySelector(".loan-card__icon")), at + 0.15, 0.45);
      wipe(film, card.querySelector("h3"), at + 0.3, true);
      rise(film, card.querySelector("p"), at + 0.38, 12);
      rule(film, card.querySelector(".loan-card__rule"), at + 0.48, true);
    });

    // The arrows fade in through a CSS variable (a filter in the CSS), so
    // their own transform and their dimmed disabled state are left alone.
    film.fromTo(section, { "--pstory-arrows": 0 }, { "--pstory-arrows": 1, duration: 0.2 }, film.duration() - 0.1);
    film.to({}, { duration: 0.3 });

    const content = [heading.querySelector("h2"), ...cards, ...section.querySelectorAll(".loan-card__icon, .loan-card h3")];
    stage(section, film, 1.2, content);
  }

  /* ---- 3. Pay — Digital & Other Services --------------------------- */

  function servicesScene(section) {
    const grid = section.querySelector(".products-extra__grid");
    const boxes = [...section.querySelectorAll(".products-extra__box")];
    if (!grid || boxes.length < 1) return;
    claim(section);

    const sideBySide = boxes.length > 1 && boxes[0].offsetTop === boxes[1].offsetTop;
    const film = gsap.timeline({ defaults: { ease: "none" } });

    // The panels are handed across the counter: side hinges when they sit
    // side by side, a floor hinge when they're stacked.
    boxes.forEach((box, b) => {
      const side = b % 2 ? 1 : -1;
      const at = b * 0.25;
      film.fromTo(
        box,
        sideBySide
          ? { x: `${side * 28}vw`, rotateY: side * -70, z: -300, autoAlpha: 0, transformPerspective: 1400, transformOrigin: side < 0 ? "0% 50%" : "100% 50%" }
          : { y: 120, rotateX: 50, autoAlpha: 0, transformPerspective: 1400, transformOrigin: "50% 100%" },
        { x: 0, y: 0, rotateX: 0, rotateY: 0, z: 0, autoAlpha: 1, duration: 0.55, ease: "power3.out" },
        at
      );
      film.fromTo(
        box.querySelector(".products-extra__box-illustration"),
        { scale: 0, rotate: side * 25, y: 30 },
        { scale: 1, rotate: 0, y: 0, duration: 0.4, ease: "back.out(1.7)" },
        at + 0.3
      );
      wipe(film, box.querySelector("h2"), at + 0.4);
      rule(film, box.querySelector(".section-heading__rule"), at + 0.55);
      rise(film, box.querySelector(".products-extra__box-head p"), at + 0.55);
    });

    // The service panels rise into each box, then the services are dealt
    // in one after another.
    let next = sideBySide ? 1.2 : 0.9;
    const content = [...boxes];
    boxes.forEach((box) => {
      const panel = box.querySelector(".products-extra__items");
      const items = [...box.querySelectorAll(".products-extra__item")];
      film.fromTo(
        panel,
        { y: 80, rotateX: 35, autoAlpha: 0, transformPerspective: 1200, transformOrigin: "50% 0%" },
        { y: 0, rotateX: 0, autoAlpha: 1, duration: 0.4, ease: "power3.out" },
        next
      );
      content.push(panel, ...items);
      items.forEach((item, i) => {
        const at = next + 0.2 + i * 0.14;
        const icon = item.querySelector(".products-extra__item-icon");
        const glyph = icon.querySelector("svg, img");
        film.fromTo(item, { x: -40, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.3, ease: "power3.out" }, at);
        // The tile stands up off the panel on its bottom edge...
        film.fromTo(
          icon,
          { rotateX: 88, y: 26, scale: 0.7, transformPerspective: 500, transformOrigin: "50% 100%" },
          { rotateX: 0, y: 0, scale: 1, duration: 0.35, ease: "back.out(1.6)" },
          at
        );
        // ...its glyph lifts out of it and draws itself...
        film.fromTo(glyph, { y: 12, scale: 0.5, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.3, ease: "back.out(2)" }, at + 0.15);
        draw(film, drawable(icon), at + 0.15, 0.4);
        // ...and light catches it as it settles.
        film.fromTo(icon, { "--shine": "-130%" }, { "--shine": "260%", duration: 0.35, ease: "power1.inOut" }, at + 0.3);
        content.push(icon, glyph);
      });
      next += sideBySide ? 0.25 : 0.7;
    });
    film.to({}, { duration: 0.3 });

    content.push(...section.querySelectorAll(".products-extra__box-illustration, .products-extra__box h2"));
    stage(section, film, 1.3, content);
  }

  /* ---- 4. Belong — More Than a Financial Services ------------------ */

  function trustScene(section) {
    const card = section.querySelector(".products-trust__card");
    if (!card) return;
    claim(section);

    const heart = card.querySelector(".products-trust__icon");
    const stats = [...card.querySelectorAll(".products-trust__stat")];
    const film = gsap.timeline({ defaults: { ease: "none" } });

    // The card stands up off the table.
    film.fromTo(
      card,
      { rotateX: 62, y: 140, scale: 0.9, autoAlpha: 0, transformPerspective: 1300, transformOrigin: "50% 100%" },
      { rotateX: 0, y: 0, scale: 1, autoAlpha: 1, duration: 0.5, ease: "power3.out" },
      0
    );

    // The heart appears and beats twice.
    film.fromTo(heart, { scale: 0 }, { scale: 1, duration: 0.25, ease: "back.out(2)" }, 0.3);
    draw(film, drawable(heart), 0.3, 0.35);
    film.to(heart, { keyframes: { scale: [1, 1.18, 1, 1.12, 1] }, duration: 0.4 }, 0.6);

    wipe(film, card.querySelector("h2"), 0.4);
    rule(film, card.querySelector(".section-heading__rule"), 0.6);
    rise(film, card.querySelector(".products-trust__intro p"), 0.6);

    // The glass shelf slides in, then the three medallions drop onto it one
    // after another, spinning like coins as they fall.
    const shelf = card.querySelector(".products-trust__stats");
    film.fromTo(
      shelf,
      { y: 60, rotateX: 30, autoAlpha: 0, transformPerspective: 1100, transformOrigin: "50% 100%" },
      { y: 0, rotateX: 0, autoAlpha: 1, duration: 0.4, ease: "power3.out" },
      0.6
    );
    stats.forEach((stat, i) => {
      const at = 0.8 + i * 0.18;
      const icon = stat.querySelector(".products-trust__stat-icon");
      film.fromTo(
        stat,
        { y: -130, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.45, ease: "bounce.out" },
        at
      );
      film.fromTo(
        icon,
        { rotateY: -540, scale: 0.7, transformPerspective: 500 },
        { rotateY: 0, scale: 1, duration: 0.55, ease: "power2.out" },
        at
      );
      draw(film, drawable(icon), at + 0.25, 0.4);
    });
    film.to({}, { duration: 0.35 });

    const content = [card, heart, card.querySelector("h2"), shelf, ...stats, ...card.querySelectorAll(".products-trust__stat-icon")];
    stage(section, film, 0.8, content);
  }

  function init() {
    if (reduced) return;
    if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    const compact = window.matchMedia("(max-width: 700px)").matches;
    const scenes = [
      [".products-deposit", depositScene],
      [".products-loans", loanScene],
      [".products-extra", servicesScene],
      [".products-trust", trustScene],
    ];
    // Top to bottom, so each pin's spacing is measured after the ones above.
    scenes.forEach(([selector, build]) => {
      const section = document.querySelector(selector);
      if (section) build(section, compact);
    });
    stackSections([...document.querySelectorAll(".pstory")]);
  }

  // The hand-over between scenes: each section slides up over the one
  // before it, like a card laid on a stack. The next section has rounded
  // top corners and a shadow cast upward, and sits above the previous one,
  // while the previous one's content sinks back, shrinks a little and dims
  // underneath it. Scrubbed, so it reverses on the way back up.
  function stackSections(sections) {
    sections.forEach((section, i) => {
      section.style.zIndex = String(i + 1);
      const next = sections[i + 1];
      if (!next) return;
      next.classList.add("is-stacked");

      const hold = holds.get(section);
      gsap.fromTo(
        [...section.children],
        { y: 0, scale: 1, autoAlpha: 1 },
        {
          // Deposit Products ends on a disclosure note; sinking it would push
          // the note under the incoming Loan Products section, so it only
          // shrinks and dims.
          y: () => (section.classList.contains("products-deposit") ? 0 : window.innerHeight * 0.22),
          scale: 0.92,
          autoAlpha: 0.3,
          transformOrigin: "50% 0%",
          ease: "none",
          immediateRender: false,
          scrollTrigger: {
            trigger: section,
            // From the moment the section is released (or, unpinned, as
            // its bottom reaches the bottom of the screen) until the next
            // section has nearly covered it.
            start: hold ? () => hold.end : "bottom bottom",
            end: hold ? () => hold.end + window.innerHeight * 0.75 : "bottom top",
            scrub: true,
            invalidateOnRefresh: true,
          },
        }
      );
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
