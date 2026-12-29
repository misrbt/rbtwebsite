"""Build the display derivatives used only by landing.html.

Run from the repository root with: python scripts/build_intro_images.py
The source is the same building photograph the homepage and About page
show (source original, now kept in _unused-images/rbtbuilding.png, 2048x1536); it is never modified and
never upscaled. Smaller copies get a light unsharp mask to keep signage
and architecture crisp after downsampling.
"""

from pathlib import Path

from PIL import Image, ImageFilter, ImageOps


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "_unused-images/rbtbuilding.png"
OUT_DIR = ROOT / "assets/images/landing"
# The shared logo is a 3000px PNG; the intro header and door decal never
# draw it larger than ~130 CSS px, and the hall's wall sign ~400 CSS px,
# so small intro-only copies are enough.
LOGO_SOURCE = ROOT / "assets/images/shared/brand/rbt-logo.png"
LOGO_TARGETS = {
    ROOT / "assets/images/landing/rbt-logo-256.webp": 256,
    # The lit logo on the far wall of the interior hall.
    ROOT / "assets/images/landing/rbt-logo-768.webp": 768,
}

VARIANTS = {
    "rbtbuilding-2048.webp": 2048,
    "rbtbuilding-1400.webp": 1400,
    "rbtbuilding-800.webp": 800,
}


def build() -> None:
    with Image.open(SOURCE) as opened:
        base = ImageOps.exif_transpose(opened).convert("RGB")

    for name, width in VARIANTS.items():
        height = round(base.height * width / base.width)
        if width < base.width:
            image = base.resize((width, height), Image.Resampling.LANCZOS)
            image = image.filter(ImageFilter.UnsharpMask(radius=1, percent=45, threshold=2))
        else:
            image = base
        target = OUT_DIR / name
        image.save(target, format="WEBP", quality=88, method=6)
        print(f"{target.relative_to(ROOT)}: {width}x{height}, {target.stat().st_size // 1024} KB")

    with Image.open(LOGO_SOURCE) as opened:
        source_logo = opened.convert("RGBA")
    for target, size in LOGO_TARGETS.items():
        logo = source_logo.resize((size, size), Image.Resampling.LANCZOS)
        logo.save(target, format="WEBP", quality=90, method=6)
        print(f"{target.relative_to(ROOT)}: {size}x{size}, {target.stat().st_size // 1024} KB")


if __name__ == "__main__":
    build()
