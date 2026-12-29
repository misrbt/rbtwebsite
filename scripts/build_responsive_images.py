"""Make small copies of the site's images so each screen downloads only what
it needs (srcset). Added 2026-12-23 for faster loading.

Run from anywhere with: python scripts/build_responsive_images.py
Rerun after adding or replacing an image, and after
build_highlight_pages.py (which rewrites event-highlights.html).

- Originals are NEVER changed. Copies go to assets/images/sized/, which holds
  nothing else and can be deleted and rebuilt at any time. Every <img> keeps
  its original `src` (fallback, and what the photo viewers open); this script
  only adds/updates `srcset` and `sizes`.
- No visible quality loss: every copy uses the lowest quality that still
  measures PSNR >= 40 dB against the original at the same size (the rule and
  code of compress_images.py). A copy no lighter than the original is not used.
- File names carry a hash of the original's content, so a replaced photo gets
  new names and browsers never show the old one from their cache.
- scripts/image-sizes.json says how large each image is shown, per page, as a
  `sizes` value (measured in a browser). An image not listed gets "100vw":
  never blurry, only less saving. Add a line for new images shown small.
"""

import hashlib
import html
import json
import re
import urllib.parse
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from compress_images import best_encoding, load, resize

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets/images/sized"
MAIN_JS = ROOT / "assets/js/main.js"
SIZES_FILE = ROOT / "scripts/image-sizes.json"
LADDER = (96, 160, 256, 400, 640, 900, 1200, 1600, 2048, 2560)
MIN_BYTES = 30 * 1024  # smaller files are not worth it
SKIP_PAGES = {"404.html", "landing.html"}  # landing.html has its own set
SKIP_IMAGES = {"assets/images/home/loan-application-qr.png"}  # must stay pixel-exact
# CSS backgrounds: fixed names, referenced by hand in the stylesheets.
BACKGROUNDS = {
    "assets/images/shared/backgrounds/rbtbuilding.webp": (900, 1600),
}
IMG = re.compile(r"<img\b[^>]*>", re.S)
COMMENT = re.compile(r"<!--.*?-->", re.S)
GALLERY = re.compile(r"""data-property-gallery-images=(["'])(.*?)\1""", re.S)
GALLERY_THUMBS = re.compile(r"""\s+data-property-gallery-thumbs=(["']).*?\1""", re.S)


def slug(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def rel_of(src):
    return urllib.parse.unquote(html.unescape(src)).split("?")[0]


def widest(sizes):
    """Largest width in real pixels worth making for this `sizes` value."""
    parts = [p.strip() for p in sizes.split(",")]
    need = 0
    for part in parts:
        value = part.split()[-1]
        limit = re.search(r"max-width:\s*(\d+)px", part)
        if value.endswith("vw"):
            view = int(limit[1]) if limit else 1920
            shown = float(value[:-2]) / 100 * view
        else:
            shown = float(value[:-2])
        ratio = 2 if not limit else 2 if int(limit[1]) > 600 else 2.2
        need = max(need, shown * ratio)
    return need


def narrowest(sizes):
    """Smallest width any screen would pick: a 320px phone at 2x, or a 1x laptop."""
    phone, *rest = [p.strip().split()[-1] for p in sizes.split(",")]
    last = rest[-1] if rest else phone
    low = float(phone[:-2]) / 100 * 320 * 2 if phone.endswith("vw") else float(phone[:-2])
    return min(low, float(last[:-2]) if last.endswith("px") else low)


def build(job):
    """Make one image's copies; returns (rel, [(width, path)...], source width)."""
    rel, need, low, thumb, exact = job
    path = ROOT / rel
    digest = hashlib.sha256(path.read_bytes()).hexdigest()[:8]
    image = load(path)
    if "sRGB IEC" in str(image.info.get("icc_profile", b"")[:4000].decode("latin-1").replace("\0", "")):
        del image.info["icc_profile"]  # plain sRGB is what browsers assume anyway
    width, height = image.size
    size = path.stat().st_size
    if exact:
        steps = [w for w in exact if w < width]
    else:
        steps = [w for w in LADDER if w < width * 0.94]
        top = next((i for i, w in enumerate(steps) if w >= need), None)
        steps = steps[: top + 1] if top is not None else steps + [width]
        steps = [w for i, w in enumerate(steps)
                 if w >= low or i == len(steps) - 1 or (thumb and w == 256)]
    made = []
    folder = OUT / slug(str(Path(rel).parent.relative_to("assets/images")))
    for step in steps:
        stem = f"{slug(Path(rel).stem)}-{step}" + ("" if exact else f"-{digest}")
        found = next((p for p in (folder / f"{stem}.webp", folder / f"{stem}.jpg") if p.exists()), None)
        if found is None or (exact and found.stat().st_mtime < path.stat().st_mtime):
            small = image if step == width else resize(
                image, max(step, round(height * step / width)))
            best = best_encoding(small, True)
            if best is None or len(best[0]) >= size * 0.92:
                continue
            folder.mkdir(parents=True, exist_ok=True)
            found = folder / f"{stem}.{'webp' if best[1] == 'WEBP' else 'jpg'}"
            found.write_bytes(best[0])
        made.append((step, found.relative_to(ROOT).as_posix()))
    return rel, made, width


def main():
    shown = json.loads(SIZES_FILE.read_text(encoding="utf-8"))
    pages = [p for p in sorted(ROOT.glob("*.html")) if p.name not in SKIP_PAGES]
    need, low, thumbs = {}, {}, set()

    def sizes_for(page, rel):
        return shown.get(f"{page}|{rel}") or shown.get(f"*|{rel}") or "100vw"

    def usable(rel):
        path = ROOT / rel
        return (rel.startswith("assets/images/") and rel not in SKIP_IMAGES
                and path.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp")
                and path.is_file() and path.stat().st_size >= MIN_BYTES)

    texts = {}
    for page in pages:
        with open(page, encoding="utf-8", newline="") as handle:
            texts[page] = handle.read()
        live = COMMENT.sub("", texts[page])
        for tag in IMG.findall(live):
            src = re.search(r'\ssrc="([^"]+)"', tag)
            if src and usable(rel_of(src[1])):
                rel = rel_of(src[1])
                need[rel] = max(need.get(rel, 0), widest(sizes_for(page.name, rel)))
                low[rel] = min(low.get(rel, 9999), narrowest(sizes_for(page.name, rel)))
        for match in GALLERY.finditer(live):
            thumbs.update(rel_of(s) for s in json.loads(html.unescape(match[2])))
    for rel in thumbs:
        if usable(rel):
            need[rel] = max(need.get(rel, 0), 256)

    jobs = [(rel, n, low.get(rel, 256), rel in thumbs, None) for rel, n in need.items()]
    jobs += [(rel, 0, 0, False, widths) for rel, widths in BACKGROUNDS.items()]
    made, keep = {}, set()
    with ProcessPoolExecutor(max_workers=8) as pool:
        for (rel, *_, exact), (_, files, width) in zip(jobs, pool.map(build, jobs)):
            keep.update(f for _, f in files)
            if not exact:
                made[rel] = (files, width)

    for page, text in texts.items():
        def add(match):
            tag = match[0]
            src = re.search(r'\ssrc="([^"]+)"', tag)
            if not src:
                return tag
            rel = rel_of(src[1])
            tag = re.sub(r'\s+srcset="[^"]*"|\s+sizes="[^"]*"', "", tag)
            files, width = made.get(rel, ([], 0))
            if not files:
                return tag
            entries = [f"{f} {w}w" for w, f in files]
            wanted = widest(sizes_for(page.name, rel))
            if files[-1][0] < min(wanted, width * 0.94):  # original is still the best large one
                entries.append(f"{urllib.parse.quote(rel)} {width}w".replace(",", "%2C"))
            sizes = sizes_for(page.name, rel)
            extra = f' srcset="{", ".join(entries)}" sizes="{sizes}"'
            return re.sub(r'(\ssrc="[^"]+")', lambda m: m[1] + extra, tag, count=1)

        def gallery(match):
            quote = match[1]
            small = []
            for src in json.loads(html.unescape(match[2])):
                files = made.get(rel_of(src), ([], 0))[0]
                small.append(next((f for w, f in files if w >= 160), src))
            value = json.dumps(small, ensure_ascii=False)
            value = value.replace('"', "&quot;") if quote == '"' else value.replace("'", "&#39;")
            return f"{match[0]} data-property-gallery-thumbs={quote}{value}{quote}"

        updated = IMG.sub(add, GALLERY_THUMBS.sub("", text))
        updated = GALLERY.sub(gallery, updated)
        if updated != text:
            with open(page, "w", encoding="utf-8", newline="") as handle:
                handle.write(updated)

    # main.js warms the other pages' hero photos: give it the same srcset.
    with open(MAIN_JS, encoding="utf-8", newline="") as handle:
        script = handle.read()

    def warm(match):
        rel = rel_of(match[2])
        files, _ = made.get(rel, ([], 0))
        srcset = ", ".join(f"{f} {w}w" for w, f in files)
        return f'{match[1]}["{match[2]}", "{srcset}"],'

    block = re.compile(r"(const HERO_PHOTOS = \[)(.*?)(\r?\n\];)", re.S)
    updated = block.sub(lambda m: m[1] + re.sub(
        r'(\n\s*)\["([^"]+)", "[^"]*"\],', warm, m[2]) + m[3], script)
    if updated != script:
        with open(MAIN_JS, "w", encoding="utf-8", newline="") as handle:
            handle.write(updated)
        print("main.js HERO_PHOTOS updated: bump main.js?v= on every page")

    # Copies of replaced photos are no longer referenced: drop them.
    for old in OUT.rglob("*.*"):
        if old.relative_to(ROOT).as_posix() not in keep:
            old.unlink()
    total = sum((ROOT / f).stat().st_size for f in keep)
    print(f"{len(made)} images, {len(keep)} copies, {total / 1048576:.1f} MB in assets/images/sized")


if __name__ == "__main__":
    main()
