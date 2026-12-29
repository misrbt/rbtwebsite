# Cinematic introduction images

The introduction uses the same building photograph as the main website (`_unused-images/rbtbuilding.png`, 2048×1536). It is shown unfiltered: no blur, grayscale, or dimming filters. The original file is never modified or upscaled.

## Display derivatives

`landing.html` serves WebP copies built from that photograph:

- `rbtbuilding-2048.webp` (native size), `rbtbuilding-1400.webp`, `rbtbuilding-800.webp`: responsive `srcset` for the opening, branch and closing shots. The two smaller copies get a light unsharp mask after downsampling. The 800 copy also supplies the reflection in the door glass.
- `rbt-logo-768.webp`: larger copy of the logo for the logo wall inside the hall.
- `rbt-logo-256.webp`: small copy of the shared `assets/images/shared/brand/rbt-logo.png` (3000 px, 1.7 MB) for the intro header and door decal. The shared logo is not changed.

Regenerate all of them with `python scripts/build_intro_images.py` after replacing either source image.

The entrance coordinates in `assets/js/intro.js` (`ENTRANCE`, with `IMAGE_ASPECT`/`IMAGE_HEIGHT`) are measured on this photograph. If the building image is replaced, re-measure them, or the doorway light and the glass doors will no longer line up with the real entrance. The camera never zooms the photo past about 1.8 device pixels per source pixel (`MAX_UPSCALE`), so it stays sharp. The deeper push happens under the light flare, after the photo has dissolved.

`rbt-building-premium.png` is an earlier AI-enhanced rendition that is no longer referenced by any page. It can be deleted.

The building WebPs are used by `landing.html` and, since 2026-10-22, by the homepage's opening reveal (`index.html`, `.home-reveal`). The logo copies are used only by `landing.html`.
