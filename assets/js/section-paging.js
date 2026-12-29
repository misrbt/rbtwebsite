// Homepage section paging: one mouse-wheel / touchpad scroll moves to the
// next (or previous) section and lines it up under the sticky header,
// instead of free scrolling. Requested by the user on 2026-10-22.
//
// Sections taller than the screen (Properties, Events on smaller screens)
// are stepped through one screen at a time before moving on, so their lower
// half is never jumped past. Only the wheel is paged: touch, keyboard,
// scrollbar and anchor links keep native scrolling, and nothing runs under
// reduced motion. Homepage only — loaded by index.html alone.
//
// Sections marked data-paging-free (the opening reveal, whose photo is
// scrubbed by the scroll position) scroll natively while the visitor is
// inside them; paging takes over again at their edges.

document.addEventListener("DOMContentLoaded", () => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Elements marked data-paging-stop (Featured Products' second row) are
  // stops of their own inside their section; querySelectorAll keeps
  // document order, so they fall between the sections around them.
  const sections = [
    ...document.querySelectorAll("main > section:not([hidden]), [data-paging-stop]"),
    document.querySelector(".site-footer"),
  ].filter(Boolean);
  if (sections.length < 2) return;

  const header = document.querySelector("[data-site-header]");
  // Small overlap tolerance so sub-pixel offsets don't count as "inside".
  const EDGE = 4;
  // Trackpads fire many small wheel events and keep firing (inertia) after
  // the gesture ends; wait for this much wheel silence before the next page.
  const QUIET_MS = 220;
  // Most trackpad noise is below this; a deliberate flick is well above it.
  const MIN_DELTA = 12;

  let animating = false;
  let lastWheel = 0;
  let unlockTimer = 0;

  const headerHeight = () => (header ? header.getBoundingClientRect().height : 0);
  // Positions come from layout (offsetTop), not getBoundingClientRect: the
  // homepage band stack (animations.js) transforms sections while they
  // scroll, which would move a stop mid-gesture and stall the paging.
  function docTop(el) {
    let y = 0;
    for (let node = el; node; node = node.offsetParent) y += node.offsetTop;
    return y;
  }

  // A stop shorter than the screen is centred in the space under the header
  // rather than pinned to its top edge.
  function topOf(el) {
    const room = window.innerHeight - headerHeight();
    const centre = el.hasAttribute("data-paging-stop") ? Math.max(0, (room - el.offsetHeight) / 2) : 0;
    return Math.round(docTop(el) - headerHeight() - centre);
  }
  const bottomOf = (el) => docTop(el) + el.offsetHeight;
  const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;
  const screenStep = () => window.innerHeight - headerHeight() - 80;

  // The section the top of the screen (just under the header) is in.
  function currentIndex() {
    const y = window.scrollY + EDGE;
    let index = 0;
    sections.forEach((section, i) => {
      if (topOf(section) <= y) index = i;
    });
    return index;
  }

  function targetFor(direction) {
    const y = window.scrollY;
    const index = currentIndex();
    const section = sections[index];

    const isFree = (el) => Boolean(el && el.hasAttribute("data-paging-free"));

    if (direction > 0) {
      // Finish a tall section a screen at a time before moving on — except
      // a free section, which the wheel has already scrolled through.
      if (!isFree(section) && bottomOf(section) > y + window.innerHeight + EDGE) {
        const next = sections[index + 1];
        return Math.min(y + screenStep(), next ? topOf(next) : maxScroll());
      }
      const next = sections[index + 1];
      return next ? topOf(next) : maxScroll();
    }

    // Upwards: back to the top of this section first, a screen at a time.
    if (y > topOf(section) + EDGE) return Math.max(y - screenStep(), topOf(section));
    const previous = sections[index - 1];
    if (!previous) return 0;
    // Back into a free section: land on its last screen, where the wheel
    // takes over again.
    if (isFree(previous)) return bottomOf(previous) - window.innerHeight;
    // Land on the last screen of a tall previous section, not its top.
    return Math.max(topOf(previous), topOf(section) - screenStep());
  }

  function finish() {
    window.removeEventListener("scrollend", finish);
    clearTimeout(unlockTimer);
    const settle = () => {
      if (Date.now() - lastWheel < QUIET_MS) {
        unlockTimer = window.setTimeout(settle, QUIET_MS);
        return;
      }
      animating = false;
    };
    settle();
  }

  function go(direction) {
    const target = Math.max(0, Math.min(targetFor(direction), maxScroll()));
    if (Math.abs(target - window.scrollY) < 2) return;
    animating = true;
    window.addEventListener("scrollend", finish);
    // Fallback for browsers without the scrollend event.
    unlockTimer = window.setTimeout(finish, 1100);
    window.scrollTo({ top: target, behavior: "smooth" });
  }

  const freeZones = [...document.querySelectorAll("[data-paging-free]")];
  // Wheel ticks arrive faster than the browser's own smooth wheel scroll
  // moves the page, so scrollY lags a burst. Track where the native
  // scrolling is heading instead, so a tick that would carry the page past
  // a free section's edge pages instead of stranding it just beyond.
  let freeTarget = null;
  let freeTime = 0;

  // Whether this tick stays inside a free section.
  function inFreeZone(delta) {
    const now = Date.now();
    const base = freeTarget !== null && now - freeTime < 250 ? freeTarget : window.scrollY;
    const next = base + delta;
    const free = freeZones.some((zone) => {
      const top = Math.max(0, docTop(zone) - headerHeight());
      const end = docTop(zone) + zone.offsetHeight - window.innerHeight;
      return delta > 0 ? base >= top - EDGE && next <= end + EDGE : base <= end + EDGE && next >= top - EDGE && base > top + EDGE;
    });
    freeTarget = free ? next : null;
    freeTime = now;
    return free;
  }

  // Elements whose own wheel scrolling must keep working.
  function ownsWheel(target) {
    if (!(target instanceof Element)) return false;
    if (document.querySelector("dialog[open]")) return true;
    return Boolean(target.closest(".chatbot, .security-dialog, iframe"));
  }

  window.addEventListener(
    "wheel",
    (event) => {
      // Ctrl/Cmd + wheel is page zoom; horizontal swipes belong to carousels.
      if (event.ctrlKey || event.metaKey) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      if (ownsWheel(event.target)) return;
      if (!animating && inFreeZone(event.deltaY)) return;

      event.preventDefault();
      lastWheel = Date.now();
      if (animating || Math.abs(event.deltaY) < MIN_DELTA) return;
      go(Math.sign(event.deltaY));
    },
    { passive: false }
  );
});
