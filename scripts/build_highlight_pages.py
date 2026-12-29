"""Build event-highlights.html, one page listing every Event Highlight.

Run from anywhere with: python scripts/build_highlight_pages.py

The Event Highlights cards in events.html are the only source: each card's
title (h3), photo and text become one entry on event-highlights.html (with
an id to link to), and the page gets the same header, footer, chat and
back-to-top markup as events.html. The script also points every card's
photo and title on events.html at its entry (event-highlights.html#<id>),
so rerun it after adding, removing or editing a highlight card.
Added 2026-10-30 at the user's request: clicking a highlight opens one page
that shows it, with all the other highlights listed below as you scroll,
instead of a pop-up. The page has no hero (2026-12-23, user request): it
opens on the "Moments of Service" index. After running this, rerun
scripts/build_responsive_images.py to put the smaller photo copies back.
"""

import html
import re
import urllib.parse
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
EVENTS = ROOT / "events.html"
PAGE = "event-highlights.html"

CARD = re.compile(r'<article class="events-highlight-card"[^>]*>(.*?)</article>', re.S)
H3 = re.compile(r"<h3>(.*?)</h3>", re.S)
MEDIA = re.compile(
    r'<(?:div|a) class="(events-highlight-card__media[^"]*)"[^>]*>(\s*<img.*?/>\s*)</(?:div|a)>', re.S
)
IMG_SRC = re.compile(r'src="([^"]+)"')
IMG_ALT = re.compile(r'alt="([^"]*)"')
TEXT = re.compile(r"<p>(.*?)</p>", re.S)
LINK_TAG = re.compile(r"</?a[^>]*>")
MORE = re.compile(r'\s*<a class="events-highlight-card__more"[^>]*>.*?</a>', re.S)

# Category, date and place for each highlight (2026-12-10 redesign), taken
# only from facts in the card's own text on events.html. A new card without
# an entry here still works: it shows as "Highlight" with no date line.
ICONS = {
    "trophy": '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    "star": '<path d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4l-5.2 2.7 1-5.8L3.5 9.2l5.9-.9z"/>',
    "leaf": '<path d="M5 21c0-9.5 6-15.2 15-16 0 9.5-6 15.2-15 16zM5 21l8.5-8.5"/>',
    "heart": '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/><path d="M6.5 11.5h3l1.5-2.5 2 4 1.5-1.5h3"/>',
    "branch": '<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6"/>',
    "calendar": '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    "pin": '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    "people": '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5a3 3 0 0 1 0 6M21 20c0-2.6-1.6-4.8-4-5.6"/>',
}

META = {
    "diamond-award-at-the-2026-g-r-e-a-t-rural-bank-awards": {
        "category": "Recognition", "icon": "trophy",
        "facts": [("calendar", "November 18&ndash;19, 2026"), ("pin", "Conrad Manila")],
    },
    "butuan-blu-office-relocation-and-blessing": {
        "category": "BLU Relocation", "icon": "branch",
        "facts": [("calendar", "October 19, 2026"), ("pin", "Butuan City")],
    },
    "blu-surigao-opening": {
        "category": "BLU Opening", "icon": "branch",
        "facts": [("calendar", "September 25, 2026"), ("pin", "Surigao")],
    },
    "rbt-bank-60-in-the-service-to-the-community": {
        "category": "Anniversary", "icon": "star",
        "facts": [("calendar", "March 12, 2026"), ("star", "Diamond anniversary")],
    },
    "caring-for-the-environment-mangrove-planting": {
        "category": "Environment", "icon": "leaf",
        "facts": [("pin", "Guiwanon &amp; Tagbocboc, Talisayan")],
    },
    "bringing-health-and-hope-to-communities": {
        "category": "Community Health", "icon": "heart",
        "facts": [("people", "With Gingoog Sanitarium and Hospital &amp; 4K MBA")],
    },
    "blu-kibawe-opening": {
        "category": "BLU Opening", "icon": "branch",
        "facts": [("calendar", "January 19, 2025"), ("pin", "Poblacion, West Kibawe, Bukidnon")],
    },
    "blu-claveria-opening": {
        "category": "BLU Opening", "icon": "branch",
        "facts": [("calendar", "October 3, 2025"), ("pin", "Poblacion, Claveria, Misamis Oriental")],
    },
}

# Section colours after the featured (navy) first entry; neighbours never match.
TONES = ["steel", "champagne", "ivory"]


def icon(name: str, cls: str) -> str:
    return (
        f'<svg class="{cls}" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" '
        f'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
        f'{ICONS[name]}</svg>'
    )


def meta_of(h: dict) -> dict:
    return META.get(h["slug"], {"category": "Highlight", "icon": "star", "facts": []})


def plain(fragment: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", fragment)).strip()


def slugify(title_html: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", plain(title_html).lower()).strip("-")


def read_highlights(page: str) -> list[dict]:
    section = page[page.index('class="events-highlights"'):page.index('class="events-timeline"')]
    highlights = []
    for body in CARD.findall(section):
        title_html = LINK_TAG.sub("", H3.search(body).group(1)).strip()
        img = MEDIA.search(body).group(2)
        highlights.append({
            "title_html": title_html,
            "title": plain(title_html),
            "src": IMG_SRC.search(img).group(1),
            "alt": IMG_ALT.search(img).group(1),
            "text_html": " ".join(TEXT.search(body).group(1).split()),
            "slug": slugify(title_html),
        })
    return highlights


def link_cards(page: str, highlights: list[dict]) -> str:
    """Point each card's title and photo at its entry (idempotent)."""
    by_title = {h["title_html"]: h for h in highlights}

    def card(match: re.Match) -> str:
        block = match.group(0)
        title_html = LINK_TAG.sub("", H3.search(block).group(1)).strip()
        href = f"{PAGE}#{by_title[title_html]['slug']}"
        block = H3.sub(lambda _: f'<h3><a href="{href}">{title_html}</a></h3>', block, count=1)
        # The photo repeats the title link, so it stays out of the tab order
        # and the accessibility tree.
        block = MEDIA.sub(
            lambda m: f'<a class="{m.group(1)}" href="{href}" tabindex="-1" aria-hidden="true">{m.group(2)}</a>',
            block,
            count=1,
        )
        # Descriptions are clamped to the same few lines on every card, so
        # each card ends with a "View more" link to its full story.
        block = MORE.sub("", block)
        more = (
            f'\n                  <a class="events-highlight-card__more" href="{href}" '
            f'aria-label="View more: {plain(title_html)}">View more</a>'
        )
        return re.sub(r"(</p>)", lambda m: m.group(1) + more, block, count=1)

    return CARD.sub(card, page)


def between(page: str, start: str, end: str, include_end: bool = True) -> str:
    i = page.index(start)
    j = page.index(end, i) + (len(end) if include_end else 0)
    return page[i:j]


def entry(h: dict, i: int, highlights: list[dict]) -> str:
    first = i == 0
    loading = 'fetchpriority="high"' if first else 'loading="lazy"'
    # Real dimensions reserve each photo's space before it loads, so a link
    # to an entry further down lands on it instead of being pushed away.
    with Image.open(ROOT / urllib.parse.unquote(h["src"])) as img:
        width, height = img.size
    m = meta_of(h)
    tone = "navy" if first else TONES[(i - 1) % len(TONES)]
    side = " hl-feature--flip" if i % 2 else ""
    facts = "".join(
        f'<li>{icon(k, "hl-feature__fact-icon")}<span>{v}</span></li>' for k, v in m["facts"]
    )
    facts_html = f'\n              <ul class="hl-feature__facts">{facts}</ul>' if facts else ""
    # A blank line in the card (<br /><br />) starts a new paragraph here.
    text_html = "\n          ".join(
        f'<p class="hl-feature__text">{part.strip()}</p>'
        for part in re.split(r"(?:<br\s*/?>\s*){2,}", h["text_html"])
    )
    return f"""
    <article class="hl-feature hl-feature--{tone}{side}" id="{h['slug']}" tabindex="-1" aria-labelledby="{h['slug']}-title">
      <div class="container hl-feature__inner">
        <figure class="hl-feature__photo" data-aos="fade-up">
          <span class="hl-feature__mat">
            <img src="{h['src']}" width="{width}" height="{height}" alt="{h['alt']}" {loading} decoding="async" />
          </span>
        </figure>
        <div class="hl-feature__copy" data-aos="fade-up">
          <p class="hl-feature__kicker">
            <span class="hl-feature__cat">{icon(m["icon"], "hl-feature__cat-icon")}{m["category"]}</span>
          </p>
          <h2 class="hl-feature__title" id="{h['slug']}-title">{h['title_html']}</h2>{facts_html}
          {text_html}
        </div>
      </div>
    </article>"""


def index_item(h: dict, i: int) -> str:
    m = meta_of(h)
    when = next((v for k, v in m["facts"] if k == "calendar"), "")
    when_html = f'<span class="hl-index__when">{when}</span>' if when else ""
    return f"""
          <li>
            <a class="hl-index__item" href="#{h['slug']}">
              <span class="hl-index__cat">{icon(m["icon"], "hl-index__cat-icon")}{m["category"]}</span>
              <span class="hl-index__title">{h['title_html']}</span>
              {when_html}
              <span class="hl-index__go" aria-hidden="true">&darr;</span>
            </a>
          </li>"""


def build_page(page: str, highlights: list[dict], nl: str) -> str:
    header = between(page, '<a class="skip-link"', "</header>")
    footer = between(page, "<!-- ==================== Footer", "</footer>")
    extras = between(page, '<button type="button" class="back-to-top"', "<script src=", include_end=False).rstrip()
    styles = "\n".join(
        line for line in between(page, '<link rel="stylesheet" href="assets/css/style.css', "</head>", include_end=False).splitlines()
        if line.strip()
    )
    scripts = "".join(
        f"  {tag}\n"
        for tag in re.findall(r'<script src="assets/js/(?:main|chatbot|animations)\.js[^"]*"[^>]*></script>', page)
    )
    title = "Event Highlights — RBT Bank, Inc."
    desc = html.escape(
        "CSR activities, community programs and branch openings of RBT Bank Inc.: "
        + ", ".join(h["title"] for h in highlights) + "."
    )
    url = "/event-highlights"
    image = "/" + highlights[0]["src"]
    entries = "\n".join(entry(h, i, highlights) for i, h in enumerate(highlights))
    index = "".join(index_item(h, i) for i, h in enumerate(highlights))
    last_tone = "navy" if len(highlights) == 1 else TONES[(len(highlights) - 2) % len(TONES)]
    closing_tone = "steel" if last_tone == "ivory" else "ivory"

    out = f"""<!doctype html>
<html lang="en">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title}</title>
  <link rel="icon" type="image/png" href="assets/images/shared/brand/favicon.png" />
  <meta name="description" content="{desc}" />

  <link rel="canonical" href="https://rbtbank.com{url}" />

  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="RBT Bank, Inc." />
  <meta property="og:locale" content="en_PH" />
  <meta property="og:url" content="https://rbtbank.com{url}" />
  <meta property="og:title" content="{title}" />
  <meta property="og:description" content="{desc}" />
  <meta property="og:image" content="https://rbtbank.com{image}" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="{title}" />
  <meta name="twitter:description" content="{desc}" />
  <meta name="twitter:image" content="https://rbtbank.com{image}" />

  <script type="application/ld+json">
  {{
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {{ "@type": "ListItem", "position": 1, "name": "Home", "item": "https://rbtbank.com/" }},
      {{ "@type": "ListItem", "position": 2, "name": "Events", "item": "https://rbtbank.com/events" }},
      {{ "@type": "ListItem", "position": 3, "name": "Event Highlights", "item": "https://rbtbank.com{url}" }}
    ]
  }}
  </script>

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="preconnect" href="https://cdn.jsdelivr.net" />
  <link
    href="https://fonts.googleapis.com/css2?family=Inter:wght@200;400;500;600;700;800&family=Playfair+Display:wght@600;700;800&family=Archivo+Black&family=Charm:wght@400;700&display=swap"
    rel="stylesheet" />

  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/aos@2.3.4/dist/aos.css" media="print" onload="this.media='all'" />

{styles}
</head>

<body class="site-chrome">
  <!-- Generated by scripts/build_highlight_pages.py from the Event Highlights
       cards on events.html. Edit the cards there and rerun the script; don't
       edit this file by hand. -->
  {header}

  <main id="main-content" tabindex="-1">
    <section class="hl-index" id="highlights-index" aria-labelledby="hl-index-heading">
      <div class="container">
        <h1 class="sr-only">Event Highlights</h1>
        <div class="section-heading section-heading--center">
          <span class="section-eyebrow">In this collection</span>
          <h2 id="hl-index-heading">Moments of Service</h2>
          <p>Choose a highlight to read its story, or scroll to see them all.</p>
        </div>
        <ol class="hl-index__list">{index}
        </ol>
      </div>
    </section>
{entries}

    <section class="hl-closing hl-closing--{closing_tone}">
      <div class="container hl-closing__inner">
        <h2 class="hl-closing__title">More from RBT Bank</h2>
        <p class="hl-closing__text">See every highlight together, or browse the photo albums on our timeline of events.</p>
        <div class="hl-closing__actions">
          <a class="btn btn--primary" href="events.html#highlights"><span aria-hidden="true">&larr;</span> Back to Events</a>
          <a class="btn btn--primary" href="events.html#timeline">Timeline of Events</a>
        </div>
      </div>
    </section>
  </main>

  {footer}

  {extras}

  <script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js" defer></script>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js" defer></script>
  <script src="https://cdn.jsdelivr.net/npm/aos@2.3.4/dist/aos.js" defer></script>
{scripts}  <script>
    // Opened from a card on the Events page (event-highlights.html#<id>):
    // once everything has loaded, bring that highlight to the top and focus
    // it, in case late layout (fonts, reveals) moved it after the browser's
    // own jump to the anchor.
    window.addEventListener("load", function () {{
      var target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (!target) return;
      target.scrollIntoView({{ block: "start", behavior: "instant" }});
      target.focus({{ preventScroll: true }});
    }});
  </script>
</body>

</html>
"""
    return out.replace("\r\n", "\n").replace("\n", nl)


def main() -> None:
    raw = EVENTS.read_bytes().decode("utf-8")
    nl = "\r\n" if "\r\n" in raw else "\n"
    page = raw.replace("\r\n", "\n")
    highlights = read_highlights(page)

    linked = link_cards(page, highlights)
    if linked != page:
        EVENTS.write_bytes(linked.replace("\n", nl).encode("utf-8"))
        print("events.html: card links updated")

    (ROOT / PAGE).write_bytes(build_page(linked, highlights, nl).encode("utf-8"))
    print(f"{PAGE}: {len(highlights)} highlights")
    for h in highlights:
        print(f"  #{h['slug']}")


if __name__ == "__main__":
    main()
