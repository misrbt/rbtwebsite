# Website images

Only images the live website uses are kept here, one folder per page:

| Folder | Used on |
| --- | --- |
| `shared/brand/` | Logo, favicon and white footer logo (every page) |
| `shared/badges/` | BSP, PDIC and DPO badges in the footer (every page) |
| `shared/backgrounds/` | Contour texture and Main Office photo behind title bands |
| `home/` | Homepage: `hero/` banners, `award-popup/`, card photos in `events/`, `properties/`, `services/` |
| `about/` | About Us (`board/` = Board of Directors portraits) |
| `products-services/` | Products & Services |
| `careers/` | Careers (hero and hiring flyers) |
| `properties/` | Properties (hero and listing photos) |
| `events/` | Events: `highlights/` (Event Highlights cards and page), `timeline/<year>/` (albums) |
| `landing/` | The standalone `/landing` introduction |

Adding an image: put it in the folder of the page that shows it, or in `shared/`
if several pages show it, then run `python scripts/compress_images.py`
and `python scripts/build_responsive_images.py` (makes the smaller copies in
`sized/`, which is generated: never edit it by hand, but do deploy it).

Images that no page uses were moved to `_unused-images/` in the project root
(not deployed). `_unused-images/MOVES-2026-12-10.json` lists every old and new path.
