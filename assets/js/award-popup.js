/* Award pop-up (homepage only): the 2026 G.R.E.A.T. Rural Bank Awards
   Diamond Award. Opens about a second after the page appears, on every load
   (refresh included) unless "Don't show this again" was ticked. Uses the
   native <dialog>, so
   focus is trapped. It closes only via the close button, "View in Events"
   or ticking "Don't show this again"; Escape and backdrop clicks are ignored. Without JS the dialog simply stays closed. Styles and the
   play-once opening sequence are in assets/css/award-popup.css. */
(function () {
  "use strict";

  // Counted from the moment the homepage is first drawn, not from the window
  // "load" event: that waits for every photo and outside file, which held the
  // pop-up back for up to 20 seconds on slow connections (2026-12-28).
  var DELAY_MS = 1000;
  // If the pop-up's own pictures are still downloading, wait for them, but
  // never open later than this.
  var MAX_WAIT_MS = 3000;
  // The pictures the box needs to look right (see award-popup.css).
  var BOX_IMAGES = [
    "assets/images/home/award-popup/award-popup-navy-gold.jpg",
    "assets/images/home/award-popup/rbt-trophy-silhouette.png"
  ];

  var dialog = document.getElementById("award-pop");
  if (!dialog || typeof dialog.showModal !== "function") return;

  // Shows on every page load, refresh included (2026-12-07, user request),
  // unless the visitor ticked "Don't show this again", which is kept in
  // sessionStorage (2026-12-16, user request): it stays hidden while the
  // visitor moves between pages and back to the homepage, and shows again
  // once the site's tab or the browser is closed and reopened.
  var HIDE_KEY = "rbt-award-hidden";
  var hideBox = dialog.querySelector("[data-award-hide]");

  // Earlier versions kept the choice permanently in localStorage; clear it
  // so those visitors get the per-session behaviour too.
  try {
    localStorage.removeItem(HIDE_KEY);
  } catch (e) {
    /* storage blocked */
  }

  function seen() {
    try {
      return sessionStorage.getItem(HIDE_KEY) === "1";
    } catch (e) {
      return false;
    }
  }

  function rememberChoice() {
    if (!hideBox) return;
    try {
      if (hideBox.checked) sessionStorage.setItem(HIDE_KEY, "1");
      else sessionStorage.removeItem(HIDE_KEY);
    } catch (e) {
      /* storage blocked: the pop-up will simply show again */
    }
  }

  function close() {
    if (dialog.open) dialog.close();
  }

  dialog.addEventListener("close", function () {
    document.documentElement.classList.remove("award-pop-open");
    rememberChoice();
  });

  dialog.querySelectorAll("[data-award-close]").forEach(function (btn) {
    btn.addEventListener("click", close);
  });

  // The pop-up stays put until the visitor closes it on purpose
  // (2026-12-09, user request): only the close button, "View in Events" or
  // ticking "Don't show this again" closes it. A click outside it and the
  // Escape key do nothing.
  dialog.addEventListener("cancel", function (event) {
    event.preventDefault();
  });
  dialog.addEventListener("keydown", function (event) {
    if (event.key === "Escape") event.preventDefault();
  });

  // Ticking "Don't show this again" saves the choice and closes the pop-up.
  if (hideBox) {
    hideBox.addEventListener("change", function () {
      if (hideBox.checked) close();
    });
  }

  // Following "View in Events" keeps the visitor's tick too.
  dialog.querySelectorAll("a[href]").forEach(function (link) {
    link.addEventListener("click", rememberChoice);
  });

  // The box behind the text is cut out in the trophy's shape (CSS mask),
  // so it never shows through the see-through glass. Line the cut-out up
  // with the trophy whenever the pop-up opens or the window resizes.
  var body = dialog.querySelector(".award-pop__body");
  var trophy = dialog.querySelector(".award-pop__media img");
  function alignTrophyCut() {
    if (!body || !trophy || !dialog.open) return;
    var b = body.getBoundingClientRect();
    var t = trophy.getBoundingClientRect();
    body.style.setProperty("--ap-tx", (t.left - b.left) + "px");
    body.style.setProperty("--ap-ty", (t.top - b.top) + "px");
    body.style.setProperty("--ap-tw", t.width + "px");
    body.style.setProperty("--ap-th", t.height + "px");
    body.classList.add("has-trophy-cut");
  }
  window.addEventListener("resize", alignTrophyCut);
  if (trophy) trophy.addEventListener("load", alignTrophyCut);

  function open() {
    if (seen() || dialog.open || document.querySelector("dialog[open]")) return;
    document.documentElement.classList.add("award-pop-open");
    dialog.showModal();
    alignTrophyCut();
    // the opening animation scales the card; re-align once it settles
    window.setTimeout(alignTrophyCut, 650);
    // Focus the dialog itself (not the button), so the gold button opens
    // without a focus ring; Tab still reaches it first.
    dialog.setAttribute("tabindex", "-1");
    dialog.focus({ preventScroll: true });
  }

  function whenLoaded(img) {
    return new Promise(function (resolve) {
      if (img.complete && img.currentSrc) return resolve();
      img.addEventListener("load", resolve, { once: true });
      img.addEventListener("error", resolve, { once: true });
    });
  }

  // The trophy is loading="lazy" in the HTML, so a visitor who hid the
  // pop-up never downloads it; otherwise fetch the pictures right away.
  function loadPictures() {
    var waits = BOX_IMAGES.map(function (src) {
      var img = new Image();
      img.fetchPriority = "high";
      img.src = src;
      return whenLoaded(img);
    });
    if (trophy) {
      trophy.fetchPriority = "high";
      trophy.loading = "eager";
      waits.push(whenLoaded(trophy));
    }
    return Promise.all(waits);
  }

  function wait(ms) {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, ms);
    });
  }

  if (seen()) return;
  var pictures = loadPictures();

  function start() {
    // The first animation frame only comes once the page is being drawn.
    window.requestAnimationFrame(function () {
      Promise.race([
        Promise.all([wait(DELAY_MS), pictures]),
        wait(MAX_WAIT_MS)
      ]).then(open);
    });
  }

  // The homepage may be prepared in the background before the visitor opens
  // it (speculation rules in main.js); count the delay from when it is shown.
  if (document.prerendering) {
    document.addEventListener("prerenderingchange", start, { once: true });
  } else {
    start();
  }
})();
