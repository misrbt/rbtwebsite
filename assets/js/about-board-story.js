// About page — the Board of Directors as a scroll-driven introduction.
//
// When the reader reaches "Driving our vision forward", that block pins as
// a full-screen 3D stage. The heading opens it like a title card, then the
// board is introduced: the Chairman, the Vice-Chairman and the
// President/CEO each step out of the distance into a spotlight (portrait
// develops from sepia, role arrives, name resolves letter by letter), and
// the directors are dealt in together. The film closes on the section's own
// layout — the heading returns, then the real cards fly into their places
// one by one (the Chairman's card on top, then the grid) — so when the
// stage releases, the page simply carries on with the section as built.
// Every frame is tied to scroll position, so scrolling back up plays it in
// reverse.
//
// The introductions are read from the board cards (photo, name, role) —
// never retyped, so the two can't disagree — and are aria-hidden; the real
// cards are the content and stay in the document throughout.
//
// Progressive enhancement: without GSAP/ScrollTrigger, or with reduced
// motion requested, nothing here runs and the section renders exactly as
// before. Must load BEFORE animations.js, so the cards are handed to this
// film before the generic scroll reveals claim them.

(function () {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // How many people get a solo scene (Chairman, Vice-Chairman, President);
  // everyone after them is introduced together as the directors.
  const SOLO_COUNT = 3;

  function readMember(card) {
    const img = card.querySelector("img");
    const name = card.querySelector("h3");
    const role = card.querySelector("p");
    return {
      src: img ? img.getAttribute("src") : "",
      name: name ? name.textContent.trim() : "",
      role: role ? role.textContent.trim() : "",
    };
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function portrait(member, className) {
    const frame = el("div", className);
    const img = document.createElement("img");
    img.src = member.src;
    img.alt = "";
    img.decoding = "async";
    frame.appendChild(img);
    return frame;
  }

  // The name set letter by letter, grouped into words that never break, so
  // lines wrap between words rather than inside "Magallanes".
  function letteredName(name) {
    const line = el("p", "board-solo__name");
    name.split(" ").forEach((word, w) => {
      if (w) line.appendChild(document.createTextNode(" "));
      const group = el("span", "board-solo__word");
      [...word].forEach((ch) => group.appendChild(el("span", "board-solo__letter", ch)));
      line.appendChild(group);
    });
    return line;
  }

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function buildFilm(people, members) {
    const film = el("div", "board-film");
    film.setAttribute("aria-hidden", "true");

    const solos = members.slice(0, SOLO_COUNT).map((member, i) => {
      const scene = el("div", `board-scene board-solo${i % 2 ? " board-solo--flip" : ""}`);
      scene.appendChild(portrait(member, "board-solo__portrait"));
      const copy = el("div", "board-solo__copy");
      copy.appendChild(el("p", "board-solo__count", `${pad(i + 1)} / ${pad(members.length)}`));
      copy.appendChild(el("p", "board-solo__role", member.role));
      copy.appendChild(letteredName(member.name));
      copy.appendChild(el("span", "board-solo__rule"));
      scene.appendChild(copy);
      film.appendChild(scene);
      return scene;
    });

    let directors = null;
    const rest = members.slice(SOLO_COUNT);
    if (rest.length) {
      directors = el("div", "board-scene board-directors");
      rest.forEach((member) => {
        const card = el("div", "board-directors__card");
        card.appendChild(portrait(member, "board-directors__portrait"));
        card.appendChild(el("p", "board-directors__name", member.name));
        card.appendChild(el("p", "board-directors__role", member.role));
        directors.appendChild(card);
      });
      film.appendChild(directors);
    }

    people.appendChild(film);
    return { solos, directors };
  }

  function init() {
    if (reduced) return;
    if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;

    const section = document.querySelector(".about-board");
    const people = section && section.querySelector(".about-board__people");
    if (!people) return;

    // The real cards, in page order: the Chairman's card, then the grid.
    const cards = [...people.querySelectorAll(".about-board__card")];
    if (cards.length < 2) return;
    const members = cards.map(readMember);

    gsap.registerPlugin(ScrollTrigger);

    // Hand the card blocks over from the generic reveals (animations.js
    // also skips the grid's children once .is-cinematic is set).
    people.querySelectorAll(".about-board__chair, .about-board__grid").forEach((node) => {
      node.removeAttribute("data-aos");
      node.removeAttribute("data-aos-delay");
    });

    section.classList.add("is-cinematic");
    const { solos, directors } = buildFilm(people, members);
    const heading = people.querySelector(".section-heading");
    const compact = window.matchMedia("(max-width: 700px)").matches;

    const depth = compact ? 1300 : 2200; // how far away a scene starts
    const pass = compact ? 500 : 800; // how far past the camera it leaves
    const swing = compact ? 20 : 32; // degrees a portrait turns as it travels

    // The final scene happens in the section's own layout. Cards that sit
    // below the bottom of the screen while the stage is pinned (a phone's
    // single column) can't be seen there, so they reveal on scroll instead,
    // one by one, once the stage releases.
    const inView = cards.filter((card) => card.offsetTop + card.offsetHeight <= window.innerHeight);
    const below = cards.filter((card) => !inView.includes(card));

    const film = gsap.timeline({ defaults: { ease: "none" } });

    // Title card: the heading starts in the middle of the screen, then
    // steps back into the distance as the first introduction begins.
    const centre = () => window.innerHeight / 2 - (heading.offsetTop + heading.offsetHeight / 2);
    if (heading) {
      film.fromTo(
        heading,
        { y: centre, z: 0, autoAlpha: 1, transformPerspective: 1200 },
        { y: centre, z: -500, autoAlpha: 0, duration: 0.3, ease: "power2.in" },
        0.35
      );
    }

    // The solo introductions.
    solos.forEach((scene, i) => {
      const start = 0.5 + i;
      const side = i % 2 ? 1 : -1; // portraits arrive from alternating sides
      const frame = scene.querySelector(".board-solo__portrait");
      const photo = frame.querySelector("img");
      const letters = scene.querySelectorAll(".board-solo__letter");

      gsap.set(scene, { autoAlpha: 0 });
      film.fromTo(scene, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15 }, start);
      film.fromTo(
        frame,
        { z: -depth, x: `${side * 16}vw`, rotateY: side * -swing, rotateX: 6 },
        { z: 0, x: 0, rotateY: 0, rotateX: 0, duration: 0.45, ease: "power2.out" },
        start
      );
      film.fromTo(
        photo,
        { filter: "grayscale(1) sepia(0.6) blur(6px)", scale: 1.15 },
        { filter: "grayscale(0) sepia(0) blur(0px)", scale: 1, duration: 0.45, ease: "power2.out" },
        start
      );
      film.fromTo(
        scene.querySelectorAll(".board-solo__count, .board-solo__role"),
        { autoAlpha: 0, y: 24 },
        { autoAlpha: 1, y: 0, duration: 0.12, stagger: 0.05 },
        start + 0.15
      );
      film.fromTo(
        letters,
        { autoAlpha: 0, y: "0.6em", rotateX: -80 },
        { autoAlpha: 1, y: 0, rotateX: 0, duration: 0.08, stagger: 0.24 / Math.max(letters.length, 1) },
        start + 0.2
      );
      film.fromTo(
        scene.querySelector(".board-solo__rule"),
        { scaleX: 0 },
        { scaleX: 1, duration: 0.15, ease: "power2.out" },
        start + 0.4
      );
      film.to(scene, { autoAlpha: 0, z: pass, duration: 0.3, ease: "power2.in" }, start + 0.75);
    });

    let next = 0.5 + solos.length;

    // The directors, dealt in from depth one after another, fanned so the
    // outer cards turn toward the middle.
    if (directors) {
      const dealt = [...directors.children];
      const mid = (dealt.length - 1) / 2;
      gsap.set(directors, { autoAlpha: 0 });
      film.fromTo(directors, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, next);
      dealt.forEach((card, i) => {
        const offset = compact ? 0 : i - mid;
        film.fromTo(
          card,
          { z: -depth, y: "12vh", rotateY: offset * -22, rotateX: 18, autoAlpha: 0 },
          { z: 0, y: 0, rotateY: offset * -6, rotateX: 0, autoAlpha: 1, duration: 0.4, ease: "power2.out" },
          next + i * 0.08
        );
        film.fromTo(
          card.querySelector("img"),
          { filter: "grayscale(1) sepia(0.6) blur(6px)" },
          { filter: "grayscale(0) sepia(0) blur(0px)", duration: 0.4 },
          next + i * 0.08
        );
      });
      film.to(directors, { autoAlpha: 0, z: pass, duration: 0.3, ease: "power2.in" }, next + 0.95);
      next += 1.15;
    }

    // The finale, in the section's own layout: the heading returns to its
    // place, then each card flies into its slot, one by one.
    if (heading) {
      film.fromTo(
        heading,
        { y: 0, z: -500, autoAlpha: 0, transformPerspective: 1200 },
        { y: 0, z: 0, autoAlpha: 1, duration: 0.3, ease: "power2.out", immediateRender: false },
        next
      );
    }
    inView.forEach((card, i) => {
      film.fromTo(
        card,
        { z: -depth * 0.6, y: "10vh", rotateX: 24, autoAlpha: 0, transformPerspective: 1000 },
        { z: 0, y: 0, rotateX: 0, autoAlpha: 1, duration: 0.3, ease: "power3.out" },
        next + 0.2 + i * 0.16
      );
    });
    film.to({}, { duration: 0.4 }); // hold on the full board

    // Below-the-fold cards (phones): hidden until the stage has released,
    // then each reveals as it scrolls into view.
    below.forEach((card) => {
      gsap.fromTo(
        card,
        { z: -300, y: 60, rotateX: 24, autoAlpha: 0, transformPerspective: 1000 },
        {
          z: 0,
          y: 0,
          rotateX: 0,
          autoAlpha: 1,
          duration: 0.8,
          ease: "power3.out",
          clearProps: "transform",
          // Its hover transition would otherwise drag the reveal out.
          onStart: () => { card.style.transition = "none"; },
          onComplete: () => { card.style.transition = ""; },
          scrollTrigger: { trigger: card, start: "top 92%", once: true },
        }
      );
    });

    // The cards' own hover lift is a CSS transition on transform; while the
    // film scrubs them it is switched off (.is-filming), and once the film
    // has finished their transform is handed back so the hover works.
    const filming = (on) => section.classList.toggle("is-filming", on);
    const settle = () => gsap.set(inView, { clearProps: "transform" });

    ScrollTrigger.create({
      animation: film,
      trigger: people,
      start: "top top",
      // ~one screen of scroll per scene.
      end: () => "+=" + window.innerHeight * film.duration() * 0.95,
      scrub: 0.6,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onEnter: () => filming(true),
      onEnterBack: () => filming(true),
      onLeave: () => {
        // Let the scrub catch up before handing the cards back.
        gsap.delayedCall(0.7, () => {
          if (film.progress() === 1) {
            settle();
            filming(false);
          }
        });
      },
    });
    filming(true);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
