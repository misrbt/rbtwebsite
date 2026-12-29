"""Resize oversized website images without changing their public paths.

Run from the repository root with: python scripts/optimize_images.py
The original file is replaced only when the optimized result is smaller.
"""

from pathlib import Path

from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parents[1]

IMAGE_TARGETS = {
    "assets/images/shared/brand/rbt-logo.png": (512, 512),
    "_unused-images/bsp-logonew.png": (512, 512),
    "_unused-images/BOD/BELTRAN, A.png": (800, 1200),
    "_unused-images/OTHER SERVICES.png": (1000, 1400),
    "_unused-images/rbtbuilding.png": (1200, 900),
    "assets/images/events/hero section.jpg": (1920, 720),
    "assets/images/properties/hero.jpg": (1920, 720),
    "_unused-images/careers/hero 1.jpg": (1920, 720),
}

THUMBNAIL_TARGETS = {
    "assets/images/events/timeline/2015/picture.png": (900, 900),
    "assets/images/events/timeline/2017/picture2.png": (900, 900),
    "assets/images/events/timeline/2019/picture1.png": (900, 900),
    "assets/images/events/timeline/2023/japan/picture1.png": (900, 900),
    "assets/images/events/timeline/2023/bohol/picture1.png": (900, 900),
    "assets/images/events/timeline/2024/picture1.png": (900, 900),
    "assets/images/events/timeline/2025/ao/picture2.png": (900, 900),
}

WEBP_VARIANTS = {
    # Promotional graphics contain large text and sharp edges, so they need
    # a higher quality setting than ordinary photography to avoid halos and
    # block artifacts around lettering.
    "_unused-images/hero/update/DESKTOP (6).png": ((1920, 720), "DESKTOP (6).display.webp", 95),
    "_unused-images/hero/LOAN TASTIC.png": ((1920, 720), "LOAN TASTIC.display.webp", 95),
    "_unused-images/assets-hero/03-savings-teal.png": ((1920, 720), "03-savings-teal.display.webp", 95),
    "_unused-images/hero/04-entrepreneur-.png": ((1920, 720), "04-entrepreneur-.display.webp", 95),
    "_unused-images/assets-hero/05-loans-darker.png": ((1920, 720), "05-loans-darker.display.webp", 95),
    "_unused-images/hero/dark/06-fraud-alert-generated-dark.png": ((1920, 720), "06-fraud-alert-generated-dark.display.webp", 95),
    "_unused-images/REMITTANCE.png": ((900, 1200), "REMITTANCE.display.webp", 94),
    "_unused-images/OTHER SERVICES.png": ((900, 1200), "OTHER SERVICES.display.webp", 94),
    "_unused-images/events 1.jpg": ((1200, 900), "events-1.card.webp", 90),
    "assets/images/events/highlights/kibawe.jpeg": ((1200, 900), "kibawe.card.webp", 90),
    "_unused-images/properties/hero.png": ((1920, 720), "hero-display.webp", 94),
    "_unused-images/properties/Brgy talisayan poblacion 1.png": ((1200, 900), "Brgy talisayan poblacion 1.card.webp", 92),
    "_unused-images/properties/poblacion salay.png": ((1200, 900), "poblacion salay.card.webp", 92),
    "_unused-images/properties/brgy Mabuhay, baungon.png": ((1200, 900), "brgy Mabuhay, baungon.card.webp", 92),
    "_unused-images/properties/Brgy. Kitamban, Binuangan, Misamis Oriental.png": ((1200, 900), "Brgy. Kitamban, Binuangan, Misamis Oriental.card.webp", 92),
    "_unused-images/properties/brgy kitambis.png": ((1200, 900), "brgy kitambis.card.webp", 92),
    "_unused-images/properties/Gingoog brgy 21.png": ((1200, 900), "Gingoog brgy 21.card.webp", 92),
}


def optimize_image(relative_path: str, maximum_size: tuple[int, int]) -> None:
    source = ROOT / relative_path
    temporary = source.with_name(f"{source.stem}.optimized{source.suffix}")
    original_bytes = source.stat().st_size

    with Image.open(source) as opened:
        image = ImageOps.exif_transpose(opened)
        if image.width <= maximum_size[0] and image.height <= maximum_size[1]:
            print(f"{relative_path}: already within target dimensions")
            return
        image.thumbnail(maximum_size, Image.Resampling.LANCZOS)

        if source.suffix.lower() in {".jpg", ".jpeg"}:
            image.convert("RGB").save(
                temporary,
                quality=82,
                optimize=True,
                progressive=True,
            )
        else:
            image.save(temporary, optimize=True, compress_level=9)

    optimized_bytes = temporary.stat().st_size
    if optimized_bytes < original_bytes:
        temporary.replace(source)
        reduction = 100 - (optimized_bytes / original_bytes * 100)
        print(f"{relative_path}: {reduction:.1f}% smaller")
    else:
        temporary.unlink()
        print(f"{relative_path}: already optimal")


def create_thumbnail(relative_path: str, maximum_size: tuple[int, int]) -> None:
    source = ROOT / relative_path
    target = source.with_name(f"{source.stem}.cover.webp")

    with Image.open(source) as opened:
        image = ImageOps.exif_transpose(opened).convert("RGB")
        image.thumbnail(maximum_size, Image.Resampling.LANCZOS)
        image.save(target, format="WEBP", quality=90, method=6)

    print(f"{target.relative_to(ROOT)}: thumbnail ready")


def create_webp_variant(
    relative_path: str,
    maximum_size: tuple[int, int],
    output_name: str,
    quality: int,
) -> None:
    source = ROOT / relative_path
    target = source.with_name(output_name)

    with Image.open(source) as opened:
        image = ImageOps.exif_transpose(opened).convert("RGB")
        image.thumbnail(maximum_size, Image.Resampling.LANCZOS)
        image.save(target, format="WEBP", quality=quality, method=6)

    reduction = 100 - (target.stat().st_size / source.stat().st_size * 100)
    print(f"{target.relative_to(ROOT)}: {reduction:.1f}% smaller display variant")


if __name__ == "__main__":
    print("Image optimization is disabled. The website uses the original image files.")
