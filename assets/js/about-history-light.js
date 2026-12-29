// About page: "A Legacy of Service and Growth" lights up as you scroll
// (2026-12-10, user request). A gold light runs down the timeline's line,
// following the reader (it reaches the point 60% down the screen). When it
// reaches a circle, the circle turns navy with a gold glow, its branch lights
// and the connected card is highlighted with a light sweeping across it.
// Scrolling back up dims them again. Nothing is pinned; the layout, content
// and the cards' own fade-in are unchanged. Plain JS, no library.
//
// The line and circles only exist above 900px wide (responsive.css hides
// them below), so the light does too; on smaller screens the cards still
// highlight as they reach the same point on screen.

(function () {
  "use strict";

  function init() {
    const timeline = document.querySelector(".about-history__timeline");
    if (!timeline) return;
    const items = [...timeline.querySelectorAll(".about-history__item")];
    if (!items.length) return;

    const light = document.createElement("span");
    light.className = "about-history__light";
    light.setAttribute("aria-hidden", "true");
    const spark = document.createElement("span");
    spark.className = "about-history__spark";
    spark.setAttribute("aria-hidden", "true");
    timeline.append(light, spark);
    timeline.classList.add("has-light");

    let queued = false;

    // Circles that sit close together on the line (the left and right
    // cards are only a few rows apart) must still light one by one as the
    // reader scrolls (2026-12-10, user request). Each circle gets its own
    // stretch of scrolling: circle i lights at a scroll point at least GAP
    // past the previous one, and the light on the line slows down between
    // close circles so it still arrives at each circle exactly as it lights.
    function update() {
      queued = false;
      const box = timeline.getBoundingClientRect();
      // the middle of the screen, in px into the timeline (2026-12-10,
      // user: a circle lights when its card is in the middle of the screen)
      const reach = window.innerHeight * 0.5 - box.top;
      const gap = Math.max(100, window.innerHeight * 0.14);

      // where each circle sits on the line (centred last card: its top edge)
      const dots = items.map((item) => {
        const r = item.getBoundingClientRect();
        return (item.classList.contains("about-history__item--center") ? r.top : r.top + r.height / 2) - box.top;
      });
      // each card's middle: its circle lights when that reaches the middle
      // of the screen (at least GAP after the previous circle)
      const centers = items.map((item) => {
        const r = item.getBoundingClientRect();
        return r.top + r.height / 2 - box.top;
      });
      const marks = [];
      centers.forEach((c, i) => marks.push(i === 0 ? c : Math.max(c, marks[i - 1] + gap)));

      // map the reader's position onto the line: 0..first circle as is,
      // then from each mark to the next circle's mark
      let fill;
      if (reach <= marks[0]) {
        fill = (Math.max(0, reach) / marks[0]) * dots[0];
      } else {
        fill = dots[dots.length - 1];
        for (let i = 1; i < marks.length; i++) {
          if (reach < marks[i]) {
            const k = (reach - marks[i - 1]) / (marks[i] - marks[i - 1]);
            fill = dots[i - 1] + (dots[i] - dots[i - 1]) * k;
            break;
          }
        }
      }

      // the light ends at the last circle, so it never crosses a card
      const length = Math.max(0, Math.round(dots[dots.length - 1]));
      light.style.height = length + "px";
      fill = Math.max(0, Math.min(length, fill));
      light.style.transform = "translateX(-50%) scaleY(" + (length ? fill / length : 0) + ")";
      spark.style.transform = "translate(-50%, " + fill + "px)";
      spark.style.opacity = fill > 0 && fill < length ? "1" : "0";

      items.forEach((item, i) => item.classList.toggle("is-lit", reach >= marks[i]));
    }

    function queue() {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    }

    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    window.addEventListener("load", queue);
    update();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
