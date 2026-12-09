# Brand fonts (self-hosted)

The three apps load their fonts from these files with `next/font/local` (each app's
`src/app/fonts.ts`), so neither development nor builds need to reach Google Fonts. Downloading
from Google failed on some networks (`Can't resolve '@vercel/turbopack-next/internal/font/google/font'`).

| File                              | Font                       | Axes                               | Used for                                                                    |
| --------------------------------- | -------------------------- | ---------------------------------- | --------------------------------------------------------------------------- |
| `plus-jakarta-sans-latin.woff2`   | Plus Jakarta Sans, Latin   | weight 200–800                     | text (preloaded)                                                            |
| `bricolage-grotesque-latin.woff2` | Bricolage Grotesque, Latin | weight 200–800, optical size 12–96 | headings (preloaded)                                                        |
| `noto-sans-latin-ext.woff2`       | Noto Sans, Latin Extended  | weight 100–900                     | letters the others lack: ɛ ɔ ŋ ɖ ƒ ʋ ɣ, ₵ and other accents (not preloaded) |

From Fontsource 5.3.1 (`@fontsource-variable/*`), the Google Fonts files. All three are under
the SIL Open Font License 1.1 (the `OFL-*.txt` files here), which allows bundling them.
