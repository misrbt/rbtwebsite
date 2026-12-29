// About page — the history as a scroll-driven film.
//
// When the reader reaches "A Legacy of Service and Growth", the timeline
// pins as a full-screen 3D stage. It opens on the founding (March 10,
// 1966, the founder, the original Rural Bank of Talisayan building), then
// each era of the bank (Sustaining 1966 → Quantum Leap 2015) travels out
// of the distance, holds in front of the reader, then flies past the
// camera as the next era arrives. Every frame
// is tied to scroll position, so scrolling back up plays the film in
// reverse.
//
// Progressive enhancement: this file only adds the .is-cinematic class and
// decorative layers (aria-hidden). Without GSAP/ScrollTrigger, or with
// reduced motion requested, nothing here runs and the timeline renders
// exactly as before. The eras' text stays real, in reading order.
//
// Must load BEFORE animations.js: its DOMContentLoaded handler strips the
// generic scroll-reveal attributes from the eras first, so the two systems
// never animate the same element.

(function () {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function yearOf(item) {
    const span = item.querySelector("h3 span");
    const match = span && span.textContent.match(/\d{4}/);
    return match ? match[0] : "";
  }

  // The founding scene that opens the film, built from the founding
  // paragraph in the page's hero — read from the page, never retyped, so
  // the two can't disagree. aria-hidden because that paragraph is already
  // on the page; screen readers shouldn't hear it twice. Returns null (no
  // prologue) if the paragraph or the founder's name can't be found.
  function buildPrologue(stage) {
    const source = document.querySelector(".about-hero__body");
    if (!source) return null;

    const text = source.textContent.replace(/\s+/g, " ").trim();
    const founder = text.match(/founder (?:the late )?(.+?) of [A-Z]/);
    const date = text.match(/established on ([A-Z][a-z]+ \d{1,2}, \d{4})/);
    if (!founder) return null;

    const scene = document.createElement("div");
    scene.className = "story-prologue";
    scene.setAttribute("aria-hidden", "true");

    const year = document.createElement("span");
    year.className = "story-year";
    year.textContent = date ? date[1].slice(-4) : "";

    // The original Rural Bank of Talisayan building: the left half of the
    // then-and-now photograph, cropped by CSS (the file is untouched).
    const frame = document.createElement("div");
    frame.className = "story-prologue__photo";
    const photo = document.createElement("img");
    photo.src = "assets/images/about/newold.jpg";
    photo.alt = "";
    photo.width = 1203;
    photo.height = 1024;
    photo.decoding = "async";
    frame.appendChild(photo);

    const copy = document.createElement("div");
    copy.className = "story-prologue__copy";

    if (date) {
      const when = document.createElement("p");
      when.className = "story-prologue__date";
      when.textContent = date[1];
      copy.appendChild(when);
    }

    const role = document.createElement("p");
    role.className = "story-prologue__role";
    role.textContent = "Founder";
    copy.appendChild(role);

    // The name is set letter by letter, so it can resolve one character at
    // a time as the scene plays. Letters are grouped into words that never
    // break, so lines wrap between words, not inside "Beltran".
    const name = document.createElement("p");
    name.className = "story-prologue__name";
    founder[1].split(" ").forEach((word, w) => {
      if (w) name.appendChild(document.createTextNode(" "));
      const group = document.createElement("span");
      group.className = "story-prologue__word";
      [...word].forEach((ch) => {
        const letter = document.createElement("span");
        letter.className = "story-prologue__letter";
        letter.textContent = ch;
        group.appendChild(letter);
      });
      name.appendChild(group);
    });
    copy.appendChild(name);

    const body = document.createElement("p");
    body.className = "story-prologue__body";
    body.textContent = text;
    copy.appendChild(body);

    scene.append(year, frame, copy);
    stage.insertBefore(scene, stage.firstChild);
    return scene;
  }

  function buildDecor(stage, items, prologue) {
    // Drifting dust in the projector light.
    const dust = document.createElement("div");
    dust.className = "story-dust";
    dust.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 18; i++) {
      const mote = document.createElement("span");
      mote.style.setProperty("--x", `${(i * 37) % 100}%`);
      mote.style.setProperty("--y", `${(i * 61) % 100}%`);
      mote.style.setProperty("--d", `${9 + (i % 7) * 2}s`);
      mote.style.setProperty("--delay", `${-(i % 9) * 1.3}s`);
      dust.appendChild(mote);
    }
    stage.appendChild(dust);

    // The year rail: where the reader is in the story.
    const rail = document.createElement("ol");
    rail.className = "story-rail";
    rail.setAttribute("aria-hidden", "true");
    if (prologue) {
      const step = document.createElement("li");
      step.textContent = "Founding";
      rail.appendChild(step);
    }
    items.forEach((item) => {
      const step = document.createElement("li");
      step.textContent = yearOf(item);
      rail.appendChild(step);
    });
    stage.appendChild(rail);

    return rail;
  }

  function init() {
    if (reduced) return;
    if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;

    const section = document.querySelector(".about-history");
    const stage = section && section.querySelector(".about-history__timeline");
    if (!stage) return;

    const items = [...stage.querySelectorAll(".about-history__item")];
    if (items.length < 2) return;

    gsap.registerPlugin(ScrollTrigger);

    // Hand the eras over from the generic reveals (animations.js).
    items.forEach((item) => {
      item.removeAttribute("data-aos");
      item.removeAttribute("data-aos-delay");
    });

    section.classList.add("is-cinematic");
    const prologue = buildPrologue(stage);
    const rail = buildDecor(stage, items, prologue);
    const steps = [...rail.children];
    const offset = prologue ? 1 : 0; // eras start after the founding scene

    const compact = window.matchMedia("(max-width: 700px)").matches;
    const depth = compact ? 1400 : 2600; // how far away an era starts
    const pass = compact ? 500 : 800; // how far past the camera it leaves
    const swing = compact ? 18 : 26; // degrees each era turns as it travels

    // One timeline, one unit of time per era. Each era: arrive (0 → 0.45),
    // hold (→ 0.7), fly past the camera (→ 1.05). The next era starts its
    // approach from deep in the distance while the last one leaves.
    const film = gsap.timeline({ defaults: { ease: "none" } });

    // Scene 0 — the founding. The old building opens like an iris and
    // develops from sepia; the date and role arrive; the founder's name
    // resolves letter by letter; then the founding paragraph. It holds,
    // then passes the camera like every era after it.
    if (prologue) {
      const frame = prologue.querySelector(".story-prologue__photo");
      const photo = frame.querySelector("img");
      const letters = prologue.querySelectorAll(".story-prologue__letter");

      gsap.set(prologue, { autoAlpha: 0 });
      film.fromTo(prologue, { autoAlpha: 0, z: -600 }, { autoAlpha: 1, z: 0, duration: 0.3, ease: "power2.out" }, 0);
      film.fromTo(
        prologue.querySelector(".story-year"),
        { z: -900, autoAlpha: 0 },
        { z: -300, autoAlpha: 1, duration: 0.6 },
        0
      );
      film.fromTo(
        frame,
        { clipPath: "circle(0% at 50% 50%)" },
        { clipPath: "circle(75% at 50% 50%)", duration: 0.4, ease: "power2.out" },
        0.05
      );
      film.fromTo(
        photo,
        { filter: "grayscale(1) sepia(0.8) blur(8px)", scale: 1.2 },
        { filter: "grayscale(0) sepia(0) blur(0px)", scale: 1, duration: 0.5, ease: "power2.out" },
        0.05
      );
      film.fromTo(
        prologue.querySelectorAll(".story-prologue__date, .story-prologue__role"),
        { autoAlpha: 0, y: 24 },
        { autoAlpha: 1, y: 0, duration: 0.15, stagger: 0.05 },
        0.12
      );
      film.fromTo(
        letters,
        { autoAlpha: 0, y: "0.6em", rotateX: -80 },
        { autoAlpha: 1, y: 0, rotateX: 0, duration: 0.08, stagger: 0.32 / Math.max(letters.length, 1) },
        0.2
      );
      film.fromTo(
        prologue.querySelector(".story-prologue__body"),
        { autoAlpha: 0, y: 24 },
        { autoAlpha: 1, y: 0, duration: 0.15 },
        0.5
      );
      film.to(prologue, { autoAlpha: 0, z: pass, duration: 0.35, ease: "power2.in" }, 0.8);
    }

    items.forEach((item, i) => {
      const card = item.querySelector(".about-history__card");
      const year = item.querySelector(".story-year");
      const photo = item.querySelector(".about-history__thumb img");
      const side = i % 2 === 0 ? -1 : 1; // eras alternate sides, like the timeline
      const last = i === items.length - 1;

      gsap.set(item, { autoAlpha: 0 });

      film.fromTo(
        item,
        { autoAlpha: 0, z: -depth, x: `${side * 18}vw`, rotateY: side * -swing, rotateX: 8 },
        { autoAlpha: 1, z: 0, x: 0, rotateY: 0, rotateX: 0, duration: 0.45, ease: "power2.out" },
        i + offset
      );

      // The year sits further back and travels slower — parallax between
      // the title card and the story in front of it.
      if (year) {
        film.fromTo(
          year,
          { z: -900, autoAlpha: 0 },
          { z: -300, autoAlpha: 1, duration: 0.7 },
          i + offset
        );
      }

      // The photograph develops as it arrives: from sepia and soft focus to
      // the archive print, while the frame drifts (Ken Burns).
      if (photo) {
        film.fromTo(
          photo,
          { filter: "grayscale(1) sepia(0.7) blur(8px) saturate(0.55) contrast(0.94)", scale: 1.18 },
          { filter: "grayscale(0) sepia(0) blur(0px) saturate(0.55) contrast(0.94)", scale: 1, duration: 0.45, ease: "power2.out" },
          i + offset
        );
      }

      if (card) {
        film.fromTo(card, { "--story-glow": 0 }, { "--story-glow": 1, duration: 0.45 }, i + offset);
      }

      if (!last) {
        film.to(
          item,
          { autoAlpha: 0, z: pass, x: `${-side * 10}vw`, rotateY: side * (swing * 0.5), duration: 0.35, ease: "power2.in" },
          i + offset + 0.7
        );
      }
    });

    let active = -1;
    function markStep(progress) {
      const index = Math.min(steps.length - 1, Math.floor(progress * film.duration() + 0.05));
      if (index === active) return;
      active = index;
      steps.forEach((step, i) => step.classList.toggle("is-active", i === index));
    }

    ScrollTrigger.create({
      animation: film,
      trigger: stage,
      start: "top top",
      // ~one screen of scroll per era, plus a beat to hold on the last.
      end: () => "+=" + window.innerHeight * (items.length + offset + 0.4),
      scrub: 0.6,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => markStep(self.progress),
    });
    markStep(0);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
