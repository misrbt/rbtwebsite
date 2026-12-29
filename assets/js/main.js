// Core site behavior: nav scroll/toggle, FAQ accordion, button ripple,
// stat counters, branch search, contact form validation, properties
// search/filter. No animation library dependency here — this file is
// safe to include on any page.

// Arriving from another page on a section link (e.g. the About Us dropdown's
// "about.html#core-values"): Chrome's cross-page view transition
// (@view-transition in style.css) can skip the browser's own jump to the
// #section, leaving the visitor at the top. Jump there ourselves once the
// new page is shown, and once more after everything has loaded (photos
// above the section can push it down), unless the visitor has already
// started scrolling. Sections keep their scroll-margin, so they land below
// the sticky header.
// Steady page opening (2026-12-09, user request): while a page opens, the
// header takes its scrolled/unscrolled look instantly instead of animating
// from tall white to the compact navy bar (which happened when a page opened
// partway down: a #section link or a refresh after scrolling). Its normal
// transition comes back once the page has settled. See site-chrome.css
// ".nav-instant".
(function holdHeaderStill() {
  const root = document.documentElement;
  root.classList.add("nav-instant");
  const release = () => setTimeout(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("nav-instant")));
  }, 400);
  if (document.readyState === "complete") release();
  else window.addEventListener("load", release, { once: true });
  // back/forward cache: hold again while the page is restored
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    root.classList.add("nav-instant");
    release();
  });
})();

(function initHashLanding() {
  if (!location.hash || location.hash.length < 2) return;
  let id;
  try {
    id = decodeURIComponent(location.hash.slice(1));
  } catch (e) {
    return;
  }
  let userMoved = false;
  const stop = () => { userMoved = true; };
  ["wheel", "touchstart", "keydown", "mousedown"].forEach((type) =>
    window.addEventListener(type, stop, { once: true, passive: true })
  );
  const land = () => {
    if (userMoved) return;
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ block: "start", behavior: "auto" });
  };
  window.addEventListener("pagereveal", () => requestAnimationFrame(land));
  document.addEventListener("DOMContentLoaded", () => requestAnimationFrame(land));
  window.addEventListener("load", () => setTimeout(land, 60));
})();

function initNavScroll() {
  const header = document.querySelector("[data-site-header]");
  if (!header) return;

  // Use separate thresholds for entering and leaving the compact state.
  // Shrinking the sticky header changes its height by 16px, which can also
  // change window.scrollY by 16px. A single threshold would let that layout
  // shift immediately reverse the state and make the navigation flicker.
  const SCROLL_ENTER_THRESHOLD = 56;
  const SCROLL_EXIT_THRESHOLD = 40;

  function update() {
    if (header.classList.contains("is-scrolled")) {
      if (window.scrollY <= SCROLL_EXIT_THRESHOLD) {
        header.classList.remove("is-scrolled");
      }
    } else if (window.scrollY > SCROLL_ENTER_THRESHOLD) {
      header.classList.add("is-scrolled");
    }
  }

  window.addEventListener("scroll", update, { passive: true });
  update();
}

function initBackToTop() {
  const btn = document.querySelector("[data-back-to-top]");
  if (!btn) return;

  function update() {
    btn.classList.toggle("is-visible", window.scrollY > 500);
  }

  btn.addEventListener("click", () => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  });

  window.addEventListener("scroll", update, { passive: true });
  update();
}

function initNavToggle() {
  const toggle = document.querySelector("[data-nav-toggle]");
  const links = document.querySelector("[data-nav-links]");
  if (!toggle || !links) return;

  const menuLinks = [...links.querySelectorAll("a")];
  const initialBodyPaddingRight = document.body.style.paddingRight;
  links.id ||= "primary-navigation";
  toggle.setAttribute("aria-controls", links.id);

  function setOpen(isOpen) {
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    links.setAttribute("data-open", String(isOpen));
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    document.body.classList.toggle("nav-menu-open", isOpen);

    // Compensate for the scrollbar before the CSS scroll lock removes it,
    // preventing the header and page content from jumping sideways.
    document.body.style.paddingRight = isOpen && scrollbarWidth > 0
      ? `${scrollbarWidth}px`
      : initialBodyPaddingRight;

    if (isOpen) {
      links.scrollTop = 0;
      menuLinks[0]?.focus({ preventScroll: true });
    }
  }

  toggle.addEventListener("click", () => {
    setOpen(links.getAttribute("data-open") !== "true");
  });

  links.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  document.addEventListener("click", (e) => {
    if (links.getAttribute("data-open") !== "true") return;
    if (links.contains(e.target) || toggle.contains(e.target)) return;
    setOpen(false);
  });

  document.addEventListener("keydown", (e) => {
    const isOpen = links.getAttribute("data-open") === "true";
    if (!isOpen) return;

    if (e.key === "Escape") {
      setOpen(false);
      toggle.focus();
      return;
    }

    // Keep keyboard navigation inside the open panel. The toggle appears
    // after the links in the DOM, so native tab order alone would otherwise
    // skip from the menu into the page content.
    if (e.key === "Tab") {
      // Only controls currently shown (sub-menus can be open or closed).
      const visible = [...links.querySelectorAll("a, button")].filter((el) => el.offsetParent !== null);
      const focusOrder = [toggle, ...visible];
      const currentIndex = focusOrder.indexOf(document.activeElement);
      const nextIndex = e.shiftKey
        ? (currentIndex <= 0 ? focusOrder.length - 1 : currentIndex - 1)
        : (currentIndex === focusOrder.length - 1 ? 0 : currentIndex + 1);

      e.preventDefault();
      focusOrder[nextIndex].focus();
    }
  });

  // If the device rotates or the window grows back to desktop width,
  // reset the mobile-only state and release the page scroll lock.
  const mobileNav = window.matchMedia("(max-width: 1180px)");
  mobileNav.addEventListener("change", (event) => {
    if (!event.matches) setOpen(false);
  });
}

// Phone/tablet menu (<= 1180px): the desktop hover dropdowns (About Us,
// Products & Services, Careers, Events, Contact) become expandable lists.
// A chevron button beside each parent link opens its section links inside
// the menu panel; the parent link itself still goes to the page.
function initMobileSubmenus() {
  const parents = document.querySelectorAll(".site-nav__links .hm-nav__has-menu");
  parents.forEach((li, i) => {
    const link = li.querySelector(":scope > a");
    const menu = li.querySelector(":scope > .hm-nav__menu");
    if (!link || !menu || li.querySelector(":scope > .hm-nav__sub-toggle")) return;
    menu.id ||= `nav-submenu-${i + 1}`;
    const label = link.textContent.replace(/\s+/g, " ").trim();
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hm-nav__sub-toggle";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", menu.id);
    btn.setAttribute("aria-label", `Show ${label} sections`);
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>';
    link.after(btn);
    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      const open = li.getAttribute("data-sub-open") !== "true";
      parents.forEach((other) => {
        if (other === li) return;
        other.removeAttribute("data-sub-open");
        other.querySelector(":scope > .hm-nav__sub-toggle")?.setAttribute("aria-expanded", "false");
      });
      li.setAttribute("data-sub-open", String(open));
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", `${open ? "Hide" : "Show"} ${label} sections`);
    });
  });
}

function initBranchApplyToggle() {
  const toggle = document.querySelector("[data-branch-toggle]");
  const wrapper = document.querySelector("[data-branch-wrapper]");
  if (!toggle || !wrapper) return;

  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!isOpen));
    wrapper.setAttribute("data-open", String(!isOpen));
  });

  // Opening the list makes the section taller; scroll-linked animations
  // (the homepage section stack) must re-measure once it settles, or they
  // keep using the old height and sink the last row under the next band.
  // The refresh jumps the page to measure, and the sitewide smooth
  // scroll-behavior would animate that jump and spoil every measurement,
  // so it is switched off for the (synchronous) refresh.
  wrapper.addEventListener("transitionend", (event) => {
    if (event.target !== wrapper || event.propertyName !== "grid-template-rows") return;
    if (typeof ScrollTrigger === "undefined") return;
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    ScrollTrigger.refresh();
    root.style.scrollBehavior = previous;
  });
}

function initFaqAccordion() {
  document.querySelectorAll("[data-faq-item]").forEach((item) => {
    const question = item.querySelector(".faq-item__question");
    question.addEventListener("click", () => {
      const isOpen = item.getAttribute("data-open") === "true";
      // Only one FAQ open at a time keeps the list scannable.
      document.querySelectorAll("[data-faq-item]").forEach((other) => {
        other.setAttribute("data-open", "false");
        other.querySelector(".faq-item__question").setAttribute("aria-expanded", "false");
      });
      item.setAttribute("data-open", String(!isOpen));
      question.setAttribute("aria-expanded", String(!isOpen));
    });
  });
}

/* Footer on phones (≤600px): "Quick Links" and "Follow Us" fold into
   tap-to-open sections so the footer fits the screen (user request,
   2026-10-30). The regulatory block (BSP statement and consumer-assistance
   contacts, the BSP/DPO/PDIC badges and the PDIC insurance line) never
   folds — those disclosures stay visible. Built here rather than in the
   twelve copies of the footer markup; without JS everything stays open.
   On wider screens the toggles are disabled and the sections always open,
   so the desktop footer is unchanged. */
function initFooterAccordion() {
  const footer = document.querySelector(".site-footer");
  if (!footer) return;

  const phone = window.matchMedia("(max-width: 600px)");
  const sections = [];

  footer.querySelectorAll(".site-footer__col h5").forEach((heading, i) => {
    // A section is the heading's following siblings, up to the next
    // heading or the divider between groups.
    const parts = [];
    let next = heading.nextElementSibling;
    while (next && next.tagName !== "H5" && !next.classList.contains("site-footer__col-divider")) {
      parts.push(next);
      next = next.nextElementSibling;
    }
    if (!parts.some((part) => part.matches(".site-footer__links, .site-footer__social"))) return;

    const panel = document.createElement("div");
    panel.className = "site-footer__panel";
    panel.id = `site-footer-panel-${i}`;
    heading.after(panel);
    parts.forEach((part) => panel.appendChild(part));

    const button = document.createElement("button");
    button.type = "button";
    button.className = "site-footer__toggle";
    button.setAttribute("aria-controls", panel.id);
    button.innerHTML =
      `<span>${heading.innerHTML}</span>` +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>';
    heading.replaceChildren(button);
    heading.classList.add("site-footer__heading--toggle");

    const section = { button, panel };
    button.addEventListener("click", () => {
      setOpen(section, button.getAttribute("aria-expanded") !== "true");
    });
    sections.push(section);
  });

  function setOpen(section, open) {
    section.button.setAttribute("aria-expanded", String(open));
    section.panel.hidden = !open;
  }

  function sync() {
    sections.forEach((section) => {
      section.button.disabled = !phone.matches;
      setOpen(section, !phone.matches);
    });
  }

  sync();
  phone.addEventListener("change", sync);
}

function initButtonRipple() {
  document.querySelectorAll(".btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const rect = btn.getBoundingClientRect();
      const ripple = document.createElement("span");
      const size = Math.max(rect.width, rect.height);
      ripple.className = "btn__ripple";
      ripple.style.width = ripple.style.height = `${size}px`;
      ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
      btn.appendChild(ripple);
      ripple.addEventListener("animationend", () => ripple.remove());
    });
  });
}

function initCounters() {
  const counters = document.querySelectorAll("[data-counter]");
  if (!counters.length) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function animateCounter(el) {
    const target = Number(el.dataset.counterTarget);
    const suffix = el.dataset.counterSuffix || "";
    const isDecimal = target % 1 !== 0;

    if (reduceMotion) {
      el.textContent = `${target}${suffix}`;
      return;
    }

    const duration = 1400;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = target * eased;
      el.textContent = `${isDecimal ? value.toFixed(1) : Math.round(value)}${suffix}`;
      if (progress < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.6 }
  );

  counters.forEach((counter) => observer.observe(counter));
}

// Contact page branch directory: search, area filter and type tabs all
// narrow the same list of cards.
function initBranchDirectory() {
  const root = document.querySelector("[data-branch-directory]");
  if (!root) return;

  const input = root.querySelector("[data-branch-search]");
  const cards = [...root.querySelectorAll("[data-branch-item]")];
  const tabs = root.querySelectorAll("[data-branch-type]");
  const chips = root.querySelectorAll("[data-branch-area]");
  const toggle = root.querySelector("[data-branch-filter-toggle]");
  const areas = document.getElementById("branch-areas");
  const empty = root.querySelector("[data-branch-empty]");
  const status = root.querySelector("[data-branch-status]");
  const clean = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  // BLUs are also found by their full name, "branch lite unit".
  const texts = cards.map((card) =>
    clean(
      `${card.querySelector(".branch-dir__info").textContent} ${card.dataset.area} ${card.dataset.type === "lite" ? "branch lite unit" : ""}`
    )
  );
  let type = "";
  let area = "";

  function render() {
    const words = clean(input.value).split(" ").filter(Boolean);
    let shown = 0;
    cards.forEach((card, i) => {
      const match =
        (!type || card.dataset.type === type) &&
        (!area || card.dataset.area === area) &&
        words.every((word) => texts[i].includes(word));
      card.hidden = !match;
      if (match) shown += 1;
    });
    empty.hidden = shown > 0;
    status.textContent = `${shown} ${shown === 1 ? "location" : "locations"} shown`;
  }

  function press(buttons, active) {
    buttons.forEach((button) => button.setAttribute("aria-pressed", String(button === active)));
  }

  input.addEventListener("input", render);
  tabs.forEach((tab) =>
    tab.addEventListener("click", () => {
      type = tab.dataset.branchType;
      press(tabs, tab);
      render();
    })
  );
  chips.forEach((chip) =>
    chip.addEventListener("click", () => {
      area = chip.dataset.branchArea;
      press(chips, chip);
      toggle.classList.toggle("is-filtering", Boolean(area));
      render();
    })
  );
  toggle.addEventListener("click", () => {
    areas.hidden = !areas.hidden;
    toggle.setAttribute("aria-expanded", String(!areas.hidden));
  });
}

function initBranchMapModal() {
  const modal = document.querySelector("[data-map-modal]");
  const toggles = document.querySelectorAll("[data-map-toggle]");
  if (!modal || !toggles.length) return;

  const iframe = modal.querySelector("[data-map-modal-iframe]");
  const title = modal.querySelector("[data-map-modal-title]");
  const directions = modal.querySelector("[data-map-modal-directions]");
  const closers = modal.querySelectorAll("[data-map-modal-close]");
  let lastFocused = null;

  function open(query, name) {
    lastFocused = document.activeElement;
    iframe.src = `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
    // Directions need live GPS + turn-by-turn UI an iframe can't provide,
    // so this one link is meant to leave the page (target="_blank") —
    // unlike the embedded preview above, which intentionally stays put.
    directions.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
    title.textContent = name || "Branch Location";
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    modal.querySelector(".map-modal__close").focus();
  }

  function close() {
    modal.hidden = true;
    document.body.style.overflow = "";
    // Stops the embedded map from continuing to load/play in the background.
    iframe.src = "";
    if (lastFocused) lastFocused.focus();
  }

  toggles.forEach((btn) => {
    btn.addEventListener("click", () => {
      open(btn.dataset.mapQuery, btn.dataset.mapName);
    });
  });

  closers.forEach((el) => el.addEventListener("click", close));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) close();
  });
}

function initAdvancedSearchToggle() {
  const toggle = document.querySelector("[data-advanced-toggle]");
  const grid = document.getElementById("advanced-search-grid");
  const label = document.querySelector("[data-advanced-toggle-label]");
  if (!toggle || !grid) return;

  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!isOpen));
    grid.hidden = isOpen;
    if (label) {
      label.textContent = isOpen ? "Show Advanced Search" : "Hide Advanced Search";
    }
  });
}

// Cards per pagination page — matches a full 4-col x 2-row grid.
// Additional properties continue on the next numbered page.
// Pagination is built from the real, current match count (see
// initPropertySearch) — it never shows more pages than there are actual
// cards behind them.
const PROPERTY_PAGE_SIZE = 8;

function initPropertyInquiryLinks() {
  const target = document.getElementById("property-inquiry");
  const links = document.querySelectorAll('.property-card__cta[href="#property-inquiry"]');
  if (!target || !links.length) return;

  links.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();

      const header = document.querySelector("[data-site-header]");
      const headerOffset = (header?.offsetHeight || 0) + 24;
      const targetTop = target.getBoundingClientRect().top + window.scrollY - headerOffset;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      history.pushState(null, "", "#property-inquiry");
      window.scrollTo({
        top: Math.max(0, targetTop),
        behavior: reduceMotion ? "auto" : "smooth",
      });
    });
  });
}

function initPropertySearch() {
  const searchInput = document.querySelector("[data-property-search]");
  const items = [...document.querySelectorAll("[data-property-item]")];
  const filters = document.querySelectorAll("[data-property-filter]");
  const clearBtn = document.querySelector("[data-property-clear]");
  const emptyEl = document.querySelector("[data-property-empty]");
  const paginationEl = document.querySelector("[data-property-pagination]");
  if (!searchInput || !items.length) return;

  let currentPage = 1;

  function priceInRange(price, range) {
    const [minStr, maxStr] = range.split("-");
    const min = Number(minStr);
    if (maxStr === "") return price >= min;
    return price >= min && price <= Number(maxStr);
  }

  function getMatches() {
    const query = searchInput.value.trim().toLowerCase();
    const active = {};
    filters.forEach((field) => {
      if (field.value) active[field.dataset.propertyFilter] = field.value;
    });

    return items.filter((item) => {
      const matchesQuery = !query || item.textContent.toLowerCase().includes(query);
      const matchesClassification =
        !active.classification || item.dataset.classification === active.classification;
      const matchesType = !active.type || item.dataset.type === active.type;
      const matchesTown = !active.town || item.dataset.town === active.town;
      const matchesPrice = !active.price || priceInRange(Number(item.dataset.price), active.price);
      return matchesQuery && matchesClassification && matchesType && matchesTown && matchesPrice;
    });
  }

  function renderPagination(totalPages) {
    if (!paginationEl) return;
    paginationEl.innerHTML = "";
    paginationEl.hidden = totalPages <= 1;
    if (totalPages <= 1) return;

    function arrowIcon(direction) {
      const d = direction === -1 ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6";
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}" /></svg>`;
    }

    function addArrow(direction) {
      const disabled = direction === -1 ? currentPage === 1 : currentPage === totalPages;
      const el = document.createElement(disabled ? "span" : "button");
      el.className = "properties-pagination__arrow";
      el.innerHTML = arrowIcon(direction);
      if (disabled) {
        el.setAttribute("aria-disabled", "true");
      } else {
        el.type = "button";
        el.setAttribute("aria-label", direction === -1 ? "Previous page" : "Next page");
        el.addEventListener("click", () => goToPage(currentPage + direction));
      }
      paginationEl.appendChild(el);
    }

    function addPage(n) {
      const isCurrent = n === currentPage;
      const el = document.createElement(isCurrent ? "span" : "button");
      el.className = "properties-pagination__page";
      el.textContent = String(n);
      if (isCurrent) {
        el.setAttribute("aria-current", "page");
      } else {
        el.type = "button";
        el.setAttribute("aria-label", `Page ${n}`);
        el.addEventListener("click", () => goToPage(n));
      }
      paginationEl.appendChild(el);
    }

    function addEllipsis() {
      const el = document.createElement("span");
      el.className = "properties-pagination__ellipsis";
      el.setAttribute("aria-hidden", "true");
      el.textContent = "…";
      paginationEl.appendChild(el);
    }

    addArrow(-1);

    const pageNumbers = [...new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1])]
      .filter((n) => n >= 1 && n <= totalPages)
      .sort((a, b) => a - b);

    let previous = 0;
    pageNumbers.forEach((n) => {
      if (previous && n - previous > 1) addEllipsis();
      addPage(n);
      previous = n;
    });

    addArrow(1);
  }

  function goToPage(page) {
    currentPage = page;
    render();
  }

  function render() {
    const matches = getMatches();
    const totalPages = Math.max(1, Math.ceil(matches.length / PROPERTY_PAGE_SIZE));
    currentPage = Math.min(currentPage, totalPages);

    const start = (currentPage - 1) * PROPERTY_PAGE_SIZE;
    const end = start + PROPERTY_PAGE_SIZE;
    const visibleSlice = new Set(matches.slice(start, end));

    items.forEach((item) => {
      item.hidden = !visibleSlice.has(item);
    });

    if (emptyEl) emptyEl.classList.toggle("is-visible", matches.length === 0);
    renderPagination(totalPages);
  }

  function applyFilters() {
    currentPage = 1;
    render();
  }

  searchInput.addEventListener("input", applyFilters);
  filters.forEach((field) => field.addEventListener("change", applyFilters));

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      searchInput.value = "";
      filters.forEach((field) => (field.value = ""));
      applyFilters();
    });
  }

  render();
}

// A map/photo pop-up, but for the Products & Services
// page's account-opening requirements. The document checklist is shared,
// while the initial-deposit rows change for Savings vs. Time Deposit.
function initRequirementsModal() {
  const modal = document.querySelector("[data-requirements-modal]");
  const toggles = document.querySelectorAll("[data-requirements-toggle]");
  if (!modal || !toggles.length) return;

  const title = modal.querySelector("[data-requirements-modal-title]");
  const depositLabel = modal.querySelector("[data-requirements-deposit-label]");
  const deposits = modal.querySelector("[data-requirements-deposits]");
  const closers = modal.querySelectorAll("[data-requirements-modal-close]");
  let lastFocused = null;

  function open(titleText, accountKind) {
    lastFocused = document.activeElement;
    title.textContent = titleText || "Requirements to Open an Account";
    const isTimeDeposit = accountKind === "time";
    depositLabel.hidden = isTimeDeposit;
    deposits.hidden = isTimeDeposit;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    modal.querySelector(".requirements-modal__close").focus();
  }

  function close() {
    modal.hidden = true;
    document.body.style.overflow = "";
    if (lastFocused) lastFocused.focus();
  }

  toggles.forEach((btn) => {
    btn.addEventListener("click", () => {
      open(btn.dataset.requirementsTitle, btn.dataset.requirementsKind);
    });
  });

  closers.forEach((el) => el.addEventListener("click", close));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) close();
  });
}

// A map/photo pop-up, but for the real recruitment
// poster images on the Careers page — the modal just swaps an <img> src
// instead of an iframe src.
function initFlyerModal() {
  const modal = document.querySelector("[data-flyer-modal]");
  const toggles = document.querySelectorAll("[data-flyer-toggle]");
  if (!modal || !toggles.length) return;

  const img = modal.querySelector("[data-flyer-modal-img]");
  const title = modal.querySelector("[data-flyer-modal-title]");
  const closers = modal.querySelectorAll("[data-flyer-modal-close]");
  let lastFocused = null;

  function open(src, name) {
    lastFocused = document.activeElement;
    img.src = src;
    img.alt = name || "RBT Bank Inc. recruitment flyer";
    title.textContent = name || "Recruitment Flyer";
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    modal.querySelector(".flyer-modal__close").focus();
  }

  function close() {
    modal.hidden = true;
    document.body.style.overflow = "";
    img.src = "";
    if (lastFocused) lastFocused.focus();
  }

  toggles.forEach((btn) => {
    btn.addEventListener("click", () => {
      open(btn.dataset.flyerSrc, btn.dataset.flyerName);
    });
  });

  closers.forEach((el) => el.addEventListener("click", close));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) close();
  });
}

// A map/photo pop-up — a plain pin on the property's
// own location, not directions from the visitor's current location.
// Separate data-property-map-* hooks so this can't collide with the
// branch directory's modal/toggles.
function initPropertyMapModal() {
  const modal = document.querySelector("[data-property-map-modal]");
  const toggles = document.querySelectorAll("[data-property-map-toggle]");
  if (!modal || !toggles.length) return;

  const iframe = modal.querySelector("[data-property-map-modal-iframe]");
  const title = modal.querySelector("[data-property-map-modal-title]");
  const directions = modal.querySelector("[data-property-map-modal-directions]");
  const closers = modal.querySelectorAll("[data-property-map-modal-close]");
  let lastFocused = null;

  function open(query, name) {
    lastFocused = document.activeElement;
    title.textContent = name || "Property Location";
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    modal.querySelector(".map-modal__close").focus();

    iframe.src = `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
    directions.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
  }

  function close() {
    modal.hidden = true;
    document.body.style.overflow = "";
    iframe.src = "";
    if (lastFocused) lastFocused.focus();
  }

  toggles.forEach((btn) => {
    btn.addEventListener("click", () => {
      open(btn.dataset.propertyMapQuery, btn.dataset.propertyMapName);
    });
  });

  closers.forEach((el) => el.addEventListener("click", close));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) close();
  });
}

// Property card photo viewer — clicking a card's photo opens an edge-to-edge
// gallery with Next/Previous, a thumbnail rail, keyboard controls and swipe.
// Each trigger carries its photo list as a JSON array.
// Separate data-property-gallery-* hooks so this can't collide with the
// location modal above.
function initPropertyGallery() {
  const modal = document.querySelector("[data-property-gallery-modal]");
  const toggles = document.querySelectorAll("[data-property-gallery-toggle]");
  if (!modal || !toggles.length) return;

  const img = modal.querySelector("[data-property-gallery-modal-img]");
  const title = modal.querySelector("[data-property-gallery-modal-title]");
  const counter = modal.querySelector("[data-property-gallery-modal-counter]");
  const prevBtn = modal.querySelector("[data-property-gallery-modal-prev]");
  const nextBtn = modal.querySelector("[data-property-gallery-modal-next]");
  const stage = modal.querySelector("[data-property-gallery-stage]");
  const thumbs = modal.querySelector("[data-property-gallery-modal-thumbs]");
  const zoomOutBtn = modal.querySelector("[data-property-gallery-zoom-out]");
  const zoomInBtn = modal.querySelector("[data-property-gallery-zoom-in]");
  const zoomResetBtn = modal.querySelector("[data-property-gallery-zoom-reset]");
  const zoomValue = modal.querySelector("[data-property-gallery-zoom-value]");
  const closers = modal.querySelectorAll("[data-property-gallery-modal-close]");
  let images = [];
  let small = []; // light copies for the thumbnail strip
  let index = 0;
  let lastFocused = null;
  let previousBodyOverflow = "";
  let scale = 1;
  let panX = 0;
  let panY = 0;
  let swipeStartX = null;
  let dragStart = null;
  let pinchStartDistance = 0;
  let pinchStartScale = 1;
  const pointers = new Map();
  const MIN_SCALE = 1;
  const MAX_SCALE = 4;
  const ZOOM_STEP = 0.5;

  function clampPan() {
    if (scale <= MIN_SCALE) {
      panX = 0;
      panY = 0;
      return;
    }

    const maxX = (img.clientWidth * (scale - 1)) / 2;
    const maxY = (img.clientHeight * (scale - 1)) / 2;
    panX = Math.max(-maxX, Math.min(maxX, panX));
    panY = Math.max(-maxY, Math.min(maxY, panY));
  }

  function applyTransform() {
    clampPan();
    img.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${scale})`;
    zoomValue.textContent = `${Math.round(scale * 100)}%`;
    zoomOutBtn.disabled = scale <= MIN_SCALE;
    zoomInBtn.disabled = scale >= MAX_SCALE;
    stage.classList.toggle("is-zoomed", scale > MIN_SCALE);
  }

  function setZoom(nextScale, focalX, focalY) {
    const oldScale = scale;
    scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, nextScale));

    if (scale === MIN_SCALE) {
      panX = 0;
      panY = 0;
    } else if (Number.isFinite(focalX) && Number.isFinite(focalY)) {
      const rect = stage.getBoundingClientRect();
      const relativeX = focalX - (rect.left + rect.width / 2);
      const relativeY = focalY - (rect.top + rect.height / 2);
      const ratio = scale / oldScale - 1;
      panX -= relativeX * ratio;
      panY -= relativeY * ratio;
    }

    applyTransform();
  }

  function resetZoom() {
    scale = MIN_SCALE;
    panX = 0;
    panY = 0;
    applyTransform();
  }

  // Brief opacity dip while the next photo loads, instead of a hard swap —
  // the transition itself lives in CSS (.gallery-modal__body img).
  function render() {
    resetZoom();
    img.style.opacity = "0";
    const reveal = () => {
      img.style.opacity = "1";
    };
    img.addEventListener("load", reveal, { once: true });
    img.src = images[index];
    img.alt = `${title.textContent} — photo ${index + 1} of ${images.length}`;
    if (img.complete) requestAnimationFrame(reveal);

    const multi = images.length > 1;
    counter.textContent = `${index + 1} of ${images.length}`;
    prevBtn.hidden = !multi;
    nextBtn.hidden = !multi;

    thumbs.innerHTML = "";
    images.forEach((src, i) => {
      const thumb = document.createElement("button");
      thumb.type = "button";
      thumb.className = "gallery-modal__thumb" + (i === index ? " is-active" : "");
      thumb.setAttribute("aria-label", `Show photo ${i + 1} of ${images.length}`);
      thumb.setAttribute("aria-current", i === index ? "true" : "false");

      const thumbImg = document.createElement("img");
      thumbImg.src = small[i] || src;
      thumbImg.alt = "";
      thumbImg.loading = "lazy";
      thumb.appendChild(thumbImg);
      thumb.addEventListener("click", () => {
        if (index !== i) {
          index = i;
          render();
        }
      });
      thumbs.appendChild(thumb);
    });

    const activeThumb = thumbs.querySelector(".is-active");
    if (activeThumb) {
      activeThumb.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }

    // Preload the neighboring images so arrow and swipe navigation feels instant.
    if (multi) {
      [images[(index + 1) % images.length], images[(index - 1 + images.length) % images.length]].forEach(
        (src) => {
          const preload = new Image();
          preload.src = src;
        }
      );
    }
  }

  function open(list, name, thumbList) {
    images = list;
    small = thumbList;
    index = 0;
    lastFocused = document.activeElement;
    title.textContent = name || "Property Photos";
    render();
    modal.hidden = false;
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    modal.querySelector(".gallery-modal__close").focus();
  }

  function close() {
    modal.hidden = true;
    document.body.style.overflow = previousBodyOverflow;
    img.src = "";
    resetZoom();
    thumbs.innerHTML = "";
    if (lastFocused) lastFocused.focus();
  }

  function prev() {
    index = (index - 1 + images.length) % images.length;
    render();
  }

  function next() {
    index = (index + 1) % images.length;
    render();
  }

  toggles.forEach((btn) => {
    let list;
    try {
      list = JSON.parse(btn.dataset.propertyGalleryImages || "[]");
    } catch (e) {
      list = [];
    }

    // A single image is already fully represented by the card itself. Keep it
    // as a quiet, non-interactive image instead of opening a one-item gallery.
    if (list.length < 2) {
      btn.classList.add("property-card__image--single");
      btn.disabled = true;
      btn.removeAttribute("aria-label");
      return;
    }

    const badge = document.createElement("span");
    badge.className = "property-card__photo-count";
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = `${list.length} photos`;
    btn.appendChild(badge);

    let thumbList = [];
    try {
      thumbList = JSON.parse(btn.dataset.propertyGalleryThumbs || "[]");
    } catch (e) {
      /* the strip falls back to the full photos */
    }
    btn.addEventListener("click", () => {
      open(list, btn.dataset.propertyGalleryName, thumbList);
    });
  });

  prevBtn.addEventListener("click", prev);
  nextBtn.addEventListener("click", next);
  closers.forEach((el) => el.addEventListener("click", close));

  zoomOutBtn.addEventListener("click", () => setZoom(scale - ZOOM_STEP));
  zoomInBtn.addEventListener("click", () => setZoom(scale + ZOOM_STEP));
  zoomResetBtn.addEventListener("click", resetZoom);

  stage.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const direction = e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
      setZoom(scale + direction, e.clientX, e.clientY);
    },
    { passive: false }
  );

  stage.addEventListener("dblclick", (e) => {
    if (e.target.closest("button")) return;
    if (scale > MIN_SCALE) resetZoom();
    else setZoom(2, e.clientX, e.clientY);
  });

  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 1) {
      swipeStartX = e.clientX;
      dragStart = { x: e.clientX - panX, y: e.clientY - panY };
    } else if (pointers.size === 2) {
      const points = Array.from(pointers.values());
      pinchStartDistance = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
      pinchStartScale = scale;
      swipeStartX = null;
    }
  });

  stage.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 2) {
      const points = Array.from(pointers.values());
      const distance = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
      const centerX = (points[0].x + points[1].x) / 2;
      const centerY = (points[0].y + points[1].y) / 2;
      if (pinchStartDistance > 0) {
        setZoom(pinchStartScale * (distance / pinchStartDistance), centerX, centerY);
      }
      return;
    }

    if (scale > MIN_SCALE && dragStart) {
      e.preventDefault();
      stage.classList.add("is-panning");
      panX = e.clientX - dragStart.x;
      panY = e.clientY - dragStart.y;
      applyTransform();
    }
  });

  function finishPointer(e) {
    const wasSinglePointer = pointers.size === 1;
    const swipeDistance = swipeStartX === null ? 0 : e.clientX - swipeStartX;
    pointers.delete(e.pointerId);
    stage.classList.remove("is-panning");

    if (wasSinglePointer && scale === MIN_SCALE && images.length > 1 && Math.abs(swipeDistance) >= 50) {
      if (swipeDistance > 0) prev();
      else next();
    }

    swipeStartX = null;
    dragStart = null;

    if (pointers.size === 1) {
      const remaining = Array.from(pointers.values())[0];
      dragStart = { x: remaining.x - panX, y: remaining.y - panY };
    }
  }

  stage.addEventListener("pointerup", finishPointer);
  stage.addEventListener("pointercancel", finishPointer);

  window.addEventListener("resize", applyTransform);

  document.addEventListener("keydown", (e) => {
    if (modal.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft" && !e.shiftKey) prev();
    if (e.key === "ArrowRight" && !e.shiftKey) next();
    if (e.key === "+" || e.key === "=") setZoom(scale + ZOOM_STEP);
    if (e.key === "-") setZoom(scale - ZOOM_STEP);
    if (e.key === "0") resetZoom();
    if (e.shiftKey && e.key === "ArrowLeft") {
      panX += 60;
      applyTransform();
    }
    if (e.shiftKey && e.key === "ArrowRight") {
      panX -= 60;
      applyTransform();
    }
    if (e.shiftKey && e.key === "ArrowUp") {
      panY += 60;
      applyTransform();
    }
    if (e.shiftKey && e.key === "ArrowDown") {
      panY -= 60;
      applyTransform();
    }
    if (e.key === "Tab") {
      const focusable = Array.from(
        modal.querySelectorAll('button:not([hidden]), [href], [tabindex]:not([tabindex="-1"])')
      ).filter((el) => !el.disabled);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

}

// Contact page's "Find Us Across the Region" — a branch list that swaps
// the SAME visible map panel in place (no modal). "All Branches" restores
// the real Google My Maps embed (custom logo pins, every branch at once);
// picking one branch instead loads a plain google.com/maps search embed
// for that branch's real address, since My Maps' custom pins only exist
// on the full-network view. Separate data-region-map-* hooks so this
// can't collide with the other map pop-ups.
function initRegionMap() {
  const list = document.querySelector("[data-region-map-list]");
  const iframe = document.querySelector("[data-region-map-iframe]");
  if (!list || !iframe) return;

  const items = list.querySelectorAll("[data-region-map-item]");
  // The view is centred on the pins. A tall map (desktop) has room for one
  // zoom level closer; shorter ones would cut off the outermost pins.
  const tallSrc = iframe.dataset.regionMapAllSrcTall;
  const allBranchesSrc =
    tallSrc && iframe.parentElement.clientHeight >= 460 ? tallSrc : iframe.dataset.regionMapAllSrc;
  if (iframe.getAttribute("src") !== allBranchesSrc) iframe.src = allBranchesSrc;

  // "All Branches" doubles as a dropdown for the branch list (user request,
  // 2026-10-30): the list starts closed on every screen size and "All
  // Branches" opens/closes it. Without JS the list simply stays open.
  const allButton = list.querySelector('[data-region-map-mode="all"]');
  const entriesId = "region-map-entries";
  list.querySelectorAll("[data-region-map-entry]").forEach((entry) => {
    if (!entry.id) entry.id = `${entriesId}-${[...entry.parentNode.children].indexOf(entry)}`;
  });

  function setListOpen(open) {
    list.dataset.expanded = String(open);
    if (allButton) allButton.setAttribute("aria-expanded", String(open));
  }

  if (allButton) {
    allButton.setAttribute(
      "aria-controls",
      [...list.querySelectorAll("[data-region-map-entry]")].map((entry) => entry.id).join(" ")
    );
    setListOpen(false);
  }

  items.forEach((item) => {
    item.addEventListener("click", () => {
      items.forEach((el) => el.classList.remove("is-active"));
      item.classList.add("is-active");

      const isAll = item.dataset.regionMapMode === "all";
      if (isAll && allButton) setListOpen(list.dataset.expanded !== "true");
      // "All Branches" also opens/closes the list, so don't reload the
      // network map when it is already showing.
      const showingAll = iframe.classList.contains("is-mymaps");
      iframe.classList.toggle("is-mymaps", isAll);
      if (!(isAll && showingAll)) {
        iframe.src = isAll
          ? allBranchesSrc
          : `https://www.google.com/maps?q=${encodeURIComponent(item.dataset.regionMapQuery)}&output=embed`;
      }

      // Touch/no-hover devices can't preview a branch via mouseover, so
      // tapping one also expands its inline address/phone panel — see the
      // .contact-map__list-panel markup and CSS added alongside each entry.
      const entry = item.closest("[data-region-map-entry]");
      if (entry && !hasHoverInput()) {
        const wasOpen = entry.dataset.open === "true";
        list.querySelectorAll("[data-region-map-entry]").forEach((el) => (el.dataset.open = "false"));
        entry.dataset.open = String(!wasOpen);
      }
    });
  });

  initRegionMapTooltip(list, items);
}

function hasHoverInput() {
  return window.matchMedia("(hover: hover)").matches;
}

// Hover/focus card showing a branch's address + phone, built once and
// repositioned per-item so it can use position: fixed (escapes the
// scrollable list's overflow clipping) instead of living in each button.
function initRegionMapTooltip(list, items) {
  const tooltip = document.createElement("div");
  tooltip.className = "contact-map__tooltip";
  tooltip.setAttribute("role", "tooltip");
  document.body.appendChild(tooltip);

  const pinIcon =
    '<svg class="contact-map__tooltip-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-7.58 7-12A7 7 0 0 0 5 9c0 4.42 7 12 7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>';
  const phoneIcon =
    '<svg class="contact-map__tooltip-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13a8 8 0 0 1 16 0" /><rect x="2" y="13" width="5" height="7" rx="1.5" /><rect x="17" y="13" width="5" height="7" rx="1.5" /><path d="M20 20v1a2 2 0 0 1-2 2h-4" /></svg>';

  function show(item) {
    const address = item.dataset.regionMapAddress;
    if (!address || !hasHoverInput()) return;

    tooltip.innerHTML = `
      <span class="contact-map__tooltip-name">${item.querySelector("span").textContent}</span>
      <span class="contact-map__tooltip-row">${pinIcon}${address}</span>
      <span class="contact-map__tooltip-row">${phoneIcon}${item.dataset.regionMapPhone}</span>
    `;

    const rect = item.getBoundingClientRect();
    tooltip.style.top = `${rect.top}px`;
    tooltip.classList.add("is-visible");

    const tooltipRect = tooltip.getBoundingClientRect();
    const gutter = 12;
    const overflowsRight = rect.right + gutter + tooltipRect.width > window.innerWidth;
    tooltip.style.left = overflowsRight
      ? `${rect.left - gutter - tooltipRect.width}px`
      : `${rect.right + gutter}px`;

    const overflowsBottom = rect.top + tooltipRect.height > window.innerHeight;
    if (overflowsBottom) {
      tooltip.style.top = `${Math.max(gutter, window.innerHeight - tooltipRect.height - gutter)}px`;
    }
  }

  function hide() {
    tooltip.classList.remove("is-visible");
  }

  items.forEach((item) => {
    if (item.dataset.regionMapMode === "all") return;
    item.addEventListener("mouseenter", () => show(item));
    item.addEventListener("mouseleave", hide);
    item.addEventListener("focus", () => show(item));
    item.addEventListener("blur", hide);
    item.addEventListener("click", hide);
  });

  list.addEventListener("scroll", hide);
  window.addEventListener("resize", hide);
}

/* ==========================================================================
   Interaction layer — pairs with the "Interaction layer" block in
   assets/css/animations.css.

   Every function here is progressive enhancement: it decorates markup that
   already works, attaches nothing on touch-only devices where a hover
   effect can never fire, and bails entirely under reduced-motion. The page
   is complete and usable if none of it runs.
   ========================================================================== */

function motionAllowed() {
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Pointer effects are meaningless without a hover-capable pointer, and on
// touch they'd fire on tap and stick. Gate them here rather than per-effect.
function hasFinePointer() {
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

/* Hairline progress bar showing position through the document. */
function initScrollProgress() {
  if (!motionAllowed()) return;

  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);

  let ticking = false;

  function update() {
    ticking = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? window.scrollY / max : 0;
    bar.style.setProperty("--scroll-progress", Math.min(1, Math.max(0, progress)).toFixed(4));
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();
}

/* Cards: a soft highlight that tracks the cursor across the surface.
   Applied to the card classes the site already uses — no markup changes. */
const MOTION_CARD_SELECTOR = [
  ".loan-card",
  ".service-photo-card",
  // .about-mission__card removed 2026-12-11 (user request): the Mission /
  // Vision card stays still on hover (no lift, shadow or glow).
  ".about-history__card",
  ".about-board__card",
  ".branch-card",
  ".event-card",
  ".events-highlight-card",
].join(",");

function initCardSpotlight() {
  if (!motionAllowed() || !hasFinePointer()) return;

  document.querySelectorAll(MOTION_CARD_SELECTOR).forEach((card) => {
    card.setAttribute("data-spotlight", "");

    let frame = null;
    card.addEventListener(
      "pointermove",
      (e) => {
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = null;
          const rect = card.getBoundingClientRect();
          card.style.setProperty("--mx", ((e.clientX - rect.left) / rect.width) * 100 + "%");
          card.style.setProperty("--my", ((e.clientY - rect.top) / rect.height) * 100 + "%");
        });
      },
      { passive: true }
    );
  });
}

/* Genuine 3D tilt, deliberately limited to a few feature surfaces rather
   than every card — a whole grid of tilting panels reads as a gimmick, and
   on a bank that costs more trust than the effect is worth. */
// One feature surface per page, each a single instance — not a grid. The QR
// panel is deliberately excluded: people scan it off-screen with a phone,
// and a panel that tips away under the cursor gets in the way of that.
const MOTION_TILT_SELECTOR = [
  ".home-about__visual",
  ".about-history__card--wide",
].join(",");

function initTilt() {
  if (!motionAllowed() || !hasFinePointer()) return;

  const MAX_DEG = 5; // Small on purpose — enough to read as depth, not as a toy.

  document.querySelectorAll(MOTION_TILT_SELECTOR).forEach((el) => {
    el.setAttribute("data-tilt", "");

    let frame = null;

    el.addEventListener("pointerenter", () => el.classList.add("is-tilting"));

    el.addEventListener(
      "pointermove",
      (e) => {
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = null;
          const rect = el.getBoundingClientRect();
          const px = (e.clientX - rect.left) / rect.width - 0.5;
          const py = (e.clientY - rect.top) / rect.height - 0.5;
          // Invert X so the surface tips *toward* the cursor.
          el.style.setProperty("--tilt-x", (-py * MAX_DEG).toFixed(2) + "deg");
          el.style.setProperty("--tilt-y", (px * MAX_DEG).toFixed(2) + "deg");
        });
      },
      { passive: true }
    );

    el.addEventListener("pointerleave", () => {
      el.classList.remove("is-tilting");
      el.style.setProperty("--tilt-x", "0deg");
      el.style.setProperty("--tilt-y", "0deg");
    });
  });
}

/* Primary CTAs lean a few pixels toward the cursor as it approaches.
   Capped tight — a button that chases the pointer too far stops feeling
   like a button. */
function initMagneticButtons() {
  if (!motionAllowed() || !hasFinePointer()) return;

  const PULL = 4;

  document.querySelectorAll(".btn--primary, .btn--gold, .btn--navy").forEach((btn) => {
    let frame = null;

    btn.addEventListener(
      "pointermove",
      (e) => {
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = null;
          const rect = btn.getBoundingClientRect();
          const px = (e.clientX - rect.left) / rect.width - 0.5;
          const py = (e.clientY - rect.top) / rect.height - 0.5;
          btn.style.setProperty("--btn-pull-x", (px * PULL * 2).toFixed(2) + "px");
          btn.style.setProperty("--btn-pull-y", (py * PULL).toFixed(2) + "px");
        });
      },
      { passive: true }
    );

    btn.addEventListener("pointerleave", () => {
      btn.style.setProperty("--btn-pull-x", "0px");
      btn.style.setProperty("--btn-pull-y", "0px");
    });
  });
}

/* Loan applications are completed on an approved third-party domain. Make
   that boundary explicit before a visitor can submit personal information. */
function initExternalApplicationNotice() {
  document.querySelectorAll('a[href*="rbtbankinc.goodloan.com.ph"]').forEach((link) => {
    link.rel = "noopener external";

    link.addEventListener("click", (event) => {
      const destination = new URL(link.href, window.location.href);
      if (destination.hostname !== "rbtbankinc.goodloan.com.ph") {
        event.preventDefault();
        return;
      }

      const accepted = window.confirm(
        "You are leaving the official RBT Bank website and opening the GoodLoan application platform. " +
        "That service has its own privacy notice and terms. Verify the address before entering personal information. Continue?"
      );

      if (!accepted) event.preventDefault();
    });
  });
}

// Steady page changes (2026-12-09, user request: moving between pages
// should not look like a refresh). Two parts:
// 1. A menu click moves the active highlight to the clicked menu item
//    straight away, before the next page loads, so the header never shows
//    the old page as active. The header keeps its own view-transition name
//    (animations.css), so it stays still while the page content crossfades.
// 2. Speculation rules ask Chrome/Edge to prepare a page in the background
//    when the visitor hovers or starts to tap a link, so it opens almost
//    at once. Other browsers ignore them and navigate normally.
// The main pages' hero photos, exactly as their pages request them. Fetched
// quietly into the browser cache once the current page is idle, so that
// moving to another page shows its hero photo together with the page
// instead of the photo popping in a moment later (2026-12-09, user request).
// Keep this list in step with the heroes' <img src>. The second value (the
// smaller copies, same as the page's srcset) is filled in by
// scripts/build_responsive_images.py; leave it "" for a new entry.
const HERO_PHOTOS = [
  ["assets/images/about/Sunset%20Bank%20Building%20Over%20Coastal%20Horizon.png", "assets/images/sized/about/sunset-bank-building-over-coastal-horizon-640-54437dbb.jpg 640w, assets/images/sized/about/sunset-bank-building-over-coastal-horizon-900-54437dbb.jpg 900w, assets/images/sized/about/sunset-bank-building-over-coastal-horizon-1200-54437dbb.jpg 1200w, assets/images/sized/about/sunset-bank-building-over-coastal-horizon-1600-54437dbb.jpg 1600w, assets/images/sized/about/sunset-bank-building-over-coastal-horizon-2048-54437dbb.jpg 2048w"],
  ["assets/images/products-services/Sunset%20banking%20banner%20with%20clean%20left%20space.png", "assets/images/sized/products-services/sunset-banking-banner-with-clean-left-space-640-46a04e13.jpg 640w, assets/images/sized/products-services/sunset-banking-banner-with-clean-left-space-900-46a04e13.jpg 900w, assets/images/sized/products-services/sunset-banking-banner-with-clean-left-space-1200-46a04e13.jpg 1200w, assets/images/sized/products-services/sunset-banking-banner-with-clean-left-space-1600-46a04e13.jpg 1600w, assets/images/sized/products-services/sunset-banking-banner-with-clean-left-space-2048-46a04e13.jpg 2048w"],
  ["assets/images/careers/3.png", "assets/images/sized/careers/3-640-538007de.jpg 640w, assets/images/sized/careers/3-900-538007de.webp 900w, assets/images/sized/careers/3-1200-538007de.webp 1200w, assets/images/sized/careers/3-1600-538007de.webp 1600w, assets/images/sized/careers/3-2048-538007de.webp 2048w"],
  ["assets/images/events/events.png", "assets/images/sized/events/events-640-befc19d4.jpg 640w, assets/images/sized/events/events-900-befc19d4.jpg 900w, assets/images/sized/events/events-1200-befc19d4.jpg 1200w, assets/images/sized/events/events-1600-befc19d4.jpg 1600w, assets/images/sized/events/events-2048-befc19d4.webp 2048w"],
  ["assets/images/contacts/7.png", "assets/images/sized/contacts/7-640-8f325337.webp 640w, assets/images/sized/contacts/7-900-8f325337.webp 900w, assets/images/sized/contacts/7-1200-8f325337.webp 1200w, assets/images/sized/contacts/7-1600-8f325337.webp 1600w, assets/images/sized/contacts/7-2048-8f325337.webp 2048w"],
  ["assets/images/properties/Golden%20fields%20and%20rural%20futures.png", "assets/images/sized/properties/golden-fields-and-rural-futures-640-fcc40766.jpg 640w, assets/images/sized/properties/golden-fields-and-rural-futures-900-fcc40766.jpg 900w, assets/images/sized/properties/golden-fields-and-rural-futures-1200-fcc40766.jpg 1200w, assets/images/sized/properties/golden-fields-and-rural-futures-1600-fcc40766.jpg 1600w, assets/images/sized/properties/golden-fields-and-rural-futures-2048-fcc40766.jpg 2048w"],
];

function warmHeroPhotos() {
  // Desktop-sized screens on a normal connection only: spare phones on
  // mobile data and anyone who asked to save data.
  const net = navigator.connection;
  if (net && (net.saveData || /(^|-)2g$/.test(net.effectiveType || ""))) return;
  if (!window.matchMedia("(min-width: 901px)").matches) return;
  const start = () => {
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
    idle(() => {
      HERO_PHOTOS.forEach(([src, srcset]) => {
        const img = new Image();
        img.decoding = "async";
        if ("fetchPriority" in img) img.fetchPriority = "low";
        img.sizes = "100vw";
        img.srcset = srcset;
        img.src = src;
      });
      // the title bands' background photo, as site-chrome.css picks it
      new Image().src = window.matchMedia("(max-width: 1600px) and (max-resolution: 1.5dppx)").matches
        ? "assets/images/sized/shared-backgrounds/rbtbuilding-1600.webp"
        : "assets/images/shared/backgrounds/rbtbuilding.webp";
    });
  };
  if (document.prerendering) return; // a page being prepared in the background
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}

function initSteadyNavigation() {
  const links = document.querySelector("[data-nav-links]");
  if (links) {
    const tops = Array.from(links.querySelectorAll(":scope > li > a"));
    const pageOf = (a) => {
      try {
        const u = new URL(a.href, location.href);
        return u.origin === location.origin ? u.pathname.replace(/\/$/, "/index.html") : null;
      } catch (e) {
        return null;
      }
    };
    links.addEventListener("click", (event) => {
      const a = event.target.closest("a[href]");
      if (!a || event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const page = pageOf(a);
      if (!page) return;
      // close the open dropdown at once so it doesn't hang over the page change
      const header = a.closest("[data-site-header]");
      if (header) {
        header.classList.add("is-leaving");
        a.blur();
        window.addEventListener("pageshow", () => header.classList.remove("is-leaving"), { once: true });
      }
      const top = a.closest(".site-nav__links > li")?.querySelector(":scope > a");
      if (!top || top.getAttribute("aria-current") === "page") return;
      tops.forEach((t) => t.removeAttribute("aria-current"));
      top.setAttribute("aria-current", "page");
    });
  }

  warmHeroPhotos();

  if (window.HTMLScriptElement && HTMLScriptElement.supports &&
      HTMLScriptElement.supports("speculationrules")) {
    const rules = document.createElement("script");
    rules.type = "speculationrules";
    const where = {
      and: [
        { href_matches: "/*.html" },
        { not: { href_matches: "/landing.html" } },
        { not: { selector_matches: "[download], [target=_blank], [rel~=nofollow]" } }
      ]
    };
    // Prefetch is the fallback when the browser declines to prerender
    // (data saver, low memory).
    rules.textContent = JSON.stringify({
      prerender: [{ where, eagerness: "moderate" }],
      prefetch: [{ where, eagerness: "moderate" }]
    });
    document.head.appendChild(rules);
  }
}

/* Contact page "Send an email" (2026-12-28, user request). With a mouse the
   button opens a new Outlook.com message to the bank in a new tab, with no
   list of choices: a mailto: link does nothing visible on a computer with no
   email app set up. Phones, tablets and devices without JS keep the mailto:. */
function initOutlookEmail() {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  document.querySelectorAll("a[data-outlook-email]").forEach((button) => {
    const address = button.getAttribute("href").replace(/^mailto:/, "").split("?")[0];
    // This host uses the account already signed in; outlook.live.com showed
    // an account chooser or Microsoft's ad page instead.
    button.href = `https://outlook.cloud.microsoft/mail/deeplink/compose?to=${encodeURIComponent(address)}`;
    button.target = "_blank";
    button.rel = "noopener";
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initSteadyNavigation();
  initNavScroll();
  initNavToggle();
  initMobileSubmenus();
  initBackToTop();
  initBranchApplyToggle();
  initFaqAccordion();
  initFooterAccordion();
  initButtonRipple();
  initCounters();
  initBranchDirectory();
  initBranchMapModal();
  initPropertyMapModal();
  initPropertyGallery();
  initFlyerModal();
  initRequirementsModal();
  initRegionMap();
  initAdvancedSearchToggle();
  initPropertySearch();
  initPropertyInquiryLinks();
  initExternalApplicationNotice();
  initOutlookEmail();

  // Interaction layer — decoration only, safe to run last.
  initScrollProgress();
  initCardSpotlight();
});
