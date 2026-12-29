"""Compress every image the website references, without visible quality loss.

Run from anywhere with: python scripts/compress_images.py [--dry-run]

How quality is protected
- Nothing is ever upscaled. Images are only downsized when they are larger
  than any screen can show (see MAX_EDGE and the per-folder caps below).
- Each image is encoded at the *lowest* quality that still measures as
  visually identical to the source (PSNR >= MIN_PSNR dB against the source
  at the same size). If no setting passes, the image is left untouched.
- A result is only kept when it saves at least MIN_SAVING of the bytes.

What it changes
- PNGs -> a WebP (or, for very detailed photos, a full-colour JPEG; for
  logos that lossy formats can't match, a lossless WebP) next to the PNG.
  The PNG itself is left as is; every reference in the HTML/CSS/JS is
  pointed at the new file.
- JPEGs -> re-encoded in place (same path, so no reference changes).
- rbt-logo.png -> resized in place (it is also the og:image / JSON-LD logo,
  which should stay PNG for social-media crawlers).
Every file replaced in place is first copied to BACKUP_DIR, outside the
website folder so it is never deployed.
"""

import argparse
import html
import re
import shutil
import sys
import urllib.parse
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
BACKUP_DIR = ROOT.parent / "rbtbank-image-originals"

MIN_PSNR = 40.0  # dB; above ~40 dB a difference is not visible
MIN_SAVING = 0.10
MAX_EDGE = 2560  # long edge; enough for 1280 CSS px on a 2x screen
WIDE_MAX_EDGE = 3200  # full-bleed banners (aspect >= 2.2)
CAPS = {
    # Logos and badges are shown at well under 200 CSS px.
    "assets/images/shared/brand/rbt-logo.png": 600,
    "_unused-images/bsp-logonew.png": 640,
    "_unused-images/pdic logo.png": 640,
    "assets/images/about/board/": 1600,
}
# Small or special-purpose files that are not worth touching.
SKIP = {
    "assets/images/shared/brand/favicon.png",
    "assets/images/home/loan-application-qr.png",  # must stay pixel-exact to scan
    "_unused-images/color palette.png",
}
IN_PLACE_PNG = {"assets/images/shared/brand/rbt-logo.png"}

QUALITIES = (82, 85, 88, 91, 94, 97)
SOURCE_GLOBS = ("*.html", "assets/css/*.css", "assets/js/*.js")
REF_PATTERN = re.compile(
    r"""(?:assets/images/|\.\./images/)[^"'<>\n]+?\.(?:jpe?g|png)(?=["')\s,?#])""",
    re.IGNORECASE,
)


def canonical(ref: str) -> str:
    path = urllib.parse.unquote(html.unescape(ref))
    if path.startswith("../images/"):
        path = "assets/images/" + path[len("../images/"):]
    return path


def find_references() -> dict[str, set[Path]]:
    refs: dict[str, set[Path]] = {}
    for pattern in SOURCE_GLOBS:
        for source in ROOT.glob(pattern):
            text = source.read_text(encoding="utf-8")
            for match in REF_PATTERN.findall(text):
                refs.setdefault(canonical(match), set()).add(source)
    return refs


def cap_for(rel: str, size: tuple[int, int]) -> int:
    for key, cap in CAPS.items():
        if rel == key or (key.endswith("/") and rel.startswith(key)):
            return cap
    width, height = size
    return WIDE_MAX_EDGE if width / height >= 2.2 else MAX_EDGE


def flatten(image: Image.Image) -> np.ndarray:
    """RGB as seen on a page (transparent areas composited on white)."""
    if image.mode == "RGBA":
        background = Image.new("RGBA", image.size, (255, 255, 255, 255))
        image = Image.alpha_composite(background, image)
    return np.asarray(image.convert("RGB"), dtype=np.float64)


def psnr(reference: np.ndarray, candidate: np.ndarray) -> float:
    mse = np.mean((reference - candidate) ** 2)
    return float("inf") if mse == 0 else 10 * np.log10(255.0 ** 2 / mse)


def encode(image: Image.Image, fmt: str, quality: int | None) -> bytes:
    buffer = BytesIO()
    # Keep the colour profile (phone photos are often Display P3); without it
    # the copy's colours look duller than the original's.
    icc = image.info.get("icc_profile")
    if fmt == "WEBP" and quality is None:
        image.save(buffer, "WEBP", lossless=True, quality=100, method=6, exact=True, icc_profile=icc)
    elif fmt == "WEBP":
        image.save(buffer, "WEBP", quality=quality, method=6, alpha_quality=100, icc_profile=icc)
    else:
        # Full-resolution colour (4:4:4) at the top settings keeps fine
        # detail such as foliage and lettering crisp.
        image.save(
            buffer, "JPEG", quality=quality, optimize=True, progressive=True,
            subsampling=0 if quality >= 94 else 2,
            icc_profile=image.info.get("icc_profile"),
        )
    return buffer.getvalue()


def candidates(image: Image.Image, is_png: bool) -> list[tuple[str, int | None]]:
    if not is_png:
        return [("JPEG", q) for q in QUALITIES]
    steps = [("WEBP", q) for q in QUALITIES]
    if image.mode == "RGB":
        steps += [("JPEG", 95), ("JPEG", 97)]
    return steps + [("WEBP", None)]  # lossless: identical pixels


def best_encoding(image: Image.Image, is_png: bool):
    reference = flatten(image)
    for fmt, quality in candidates(image, is_png):
        data = encode(image, fmt, quality)
        with Image.open(BytesIO(data)) as decoded:
            decoded.load()
            score = psnr(reference, flatten(decoded.convert(image.mode)))
        if score >= MIN_PSNR:
            return data, fmt, quality, score
    return None


def load(path: Path) -> Image.Image:
    with Image.open(path) as opened:
        icc = opened.info.get("icc_profile")
        image = ImageOps.exif_transpose(opened)
        has_alpha = image.mode in ("RGBA", "LA", "PA") or (
            image.mode == "P" and "transparency" in image.info
        )
        image = image.convert("RGBA" if has_alpha else "RGB")
        if has_alpha and image.getchannel("A").getextrema()[0] == 255:
            image = image.convert("RGB")  # alpha channel present but unused
    if icc:
        image.info["icc_profile"] = icc
    return image


def resize(image: Image.Image, cap: int) -> Image.Image:
    if max(image.size) <= cap:
        return image
    icc = image.info.get("icc_profile")
    resized = image.copy()
    resized.thumbnail((cap, cap), Image.Resampling.LANCZOS)
    if icc:
        resized.info["icc_profile"] = icc
    return resized


def backup(path: Path) -> None:
    target = BACKUP_DIR / path.relative_to(ROOT)
    if target.exists():
        return  # keep the very first original
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(path, target)


def new_target(path: Path, suffix: str, refs: dict[str, set[Path]]) -> Path:
    target = path.with_suffix(suffix)
    if target.exists():
        # Another file (sometimes one the site uses, e.g. properties/hero.jpg
        # next to hero.png) already has this name; never overwrite it.
        target = path.with_name(f"{path.stem}-optimized{suffix}")
    return target


def rewrite_references(old_rel: str, new_rel: str, files: set[Path], dry: bool) -> None:
    old_suffix = Path(old_rel).suffix
    new_tail = Path(new_rel).name[len(Path(old_rel).stem):]  # e.g. ".webp"
    for source in files:
        with open(source, encoding="utf-8", newline="") as handle:
            text = handle.read()  # newline="" keeps CRLF files CRLF

        def swap(match: re.Match) -> str:
            ref = match.group(0)
            if canonical(ref) != old_rel:
                return ref
            return ref[: -len(old_suffix)] + new_tail

        updated = REF_PATTERN.sub(swap, text)
        if updated != text and not dry:
            with open(source, "w", encoding="utf-8", newline="") as handle:
                handle.write(updated)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    refs = find_references()
    before = after = 0
    for rel in sorted(refs):
        path = ROOT / rel
        if rel in SKIP or rel.startswith("assets/images/sized/") or not path.exists():
            continue
        source_png = path.with_name(path.stem.removesuffix("-optimized") + ".png")
        if (BACKUP_DIR / rel).exists() or (path.suffix.lower() != ".png" and source_png.exists()):
            # Already produced by an earlier run; compressing an
            # already-compressed file again would only add generation loss.
            continue
        is_png = path.suffix.lower() == ".png"
        image = load(path)
        image = resize(image, cap_for(rel, image.size))
        size_before = path.stat().st_size

        if is_png and rel in IN_PLACE_PNG:
            buffer = BytesIO()
            image.save(buffer, "PNG", optimize=True)
            result, label = buffer.getvalue(), "PNG lossless"
        else:
            best = best_encoding(image, is_png)
            if best is None:
                print(f"KEEP   {rel}: no setting reached {MIN_PSNR} dB")
                continue
            result, fmt, quality, score = best
            suffix = ".webp" if fmt == "WEBP" else ".jpg"
            label = "lossless" if quality is None else f"q{quality}, {score:.1f} dB"

        if len(result) > size_before * (1 - MIN_SAVING):
            print(f"KEEP   {rel}: already efficient")
            continue

        if is_png and rel not in IN_PLACE_PNG:
            target = new_target(path, suffix, refs)
            if not args.dry_run:
                target.write_bytes(result)
                rewrite_references(rel, target.relative_to(ROOT).as_posix(), refs[rel], False)
        else:
            target = path
            if not args.dry_run:
                backup(path)
                path.write_bytes(result)

        before += size_before
        after += len(result)
        print(
            f"DONE   {rel} -> {target.name}: {size_before / 1024:,.0f} KB -> "
            f"{len(result) / 1024:,.0f} KB, {image.size[0]}x{image.size[1]} ({label})"
        )

    if before:
        print(f"\nTotal for changed images: {before / 1048576:.1f} MB -> {after / 1048576:.1f} MB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
