// Loan Products page — a sticky jump menu for the loans.
//
// Builds a row of links under the site header, one per loan section, named
// from each section's own heading (never retyped, so the two can't
// disagree), and marks the loan currently being read. The links are plain
// in-page anchors, so arriving at a loan behaves exactly like arriving from
// a loan card on Products & Services (the card's :target glow included).
// Without JavaScript the page simply has no menu; every loan is still on it.

(function () {
  "use strict";

  function init() {
    const sections = [...document.querySelectorAll(".loan-detail-section[id]")];
    const intro = document.querySelector(".loan-products-intro");
    if (sections.length < 2 || !intro) return;

    const nav = document.createElement("nav");
    nav.className = "loan-jump";
    nav.setAttribute("aria-label", "Loan products on this page");
    const list = document.createElement("ul");
    list.className = "loan-jump__list";

    const links = sections.map((section) => {
      const heading = section.querySelector("h2");
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.className = "loan-jump__link";
      link.href = `#${section.id}`;
      link.textContent = heading ? heading.textContent.trim() : section.id;
      item.appendChild(link);
      list.appendChild(item);
      return link;
    });

    nav.appendChild(list);
    intro.after(nav);

    function mark(index) {
      links.forEach((link, i) => {
        if (i === index) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
      // On a phone the row scrolls sideways: keep the marked loan in view
      // without moving the page itself.
      const active = links[index];
      if (active && list.scrollWidth > list.clientWidth) {
        const target = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2;
        list.scrollTo({ left: target, behavior: "smooth" });
      }
    }

    if (!("IntersectionObserver" in window)) return;
    // A loan counts as "being read" while it crosses the middle of the
    // screen.
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) mark(sections.indexOf(entry.target));
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach((section) => observer.observe(section));
  }

  document.addEventListener("DOMContentLoaded", init);
})();
