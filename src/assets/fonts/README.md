# Fonts for generated images

Open Graph images and icons are drawn on the server, where the `next/font` files aren't
available. To use the brand fonts in them, add these files here (both families are free
from Google Fonts under the SIL Open Font License):

- `Raleway-Bold.ttf` — titles
- `Inter-Regular.ttf` — subtitles and the address
- `Inter-ExtraBold.ttf` — the eyebrow, logo letter and button

Missing files are skipped and a plain sans-serif is used. Only TTF or OTF works (not WOFF2).
Google Fonts ships these two families as variable fonts; use the static files from the
download's `static/` folder.
