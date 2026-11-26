import { Inter, Lato, Noto_Sans, Raleway } from "next/font/google";

/*
 * Three typefaces, one job each:
 *   Raleway — display: page and section headings ("Run your whole school from one place."),
 *             big figures and the wordmark. Elegant at large sizes; too thin and wide for text.
 *   Lato    — reading: paragraphs, leads, FAQ answers, legal text. Warm and easy on long lines.
 *   Inter   — interface: navigation, buttons, form fields and labels, badges, captions and
 *             tabular numbers. Built for screens at small sizes, with clear 1/l/I and 0/O.
 *
 * Fallback: pupils' names and Ghanaian-language subjects (Twi, Ewe, Ga, Dagbani…) use letters
 * such as ɛ ɔ ŋ ɖ ƒ ʋ ɣ, and prices use the cedi sign (₵). Where one of the three fonts lacks a
 * character, the browser uses Noto Sans for that character instead of a random system font.
 * Noto is not preloaded: its files download only on pages that actually contain such letters.
 *
 * `subsets` lists what is preloaded. Only Latin is preloaded; Latin Extended faces are still
 * declared and download on demand (unicode-range) the first time such a letter appears.
 */

/** Interface text. Variable font — one file covers every weight. */
export const fontSans = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

/** Reading text. Lato is not variable: regular and bold only (semibold maps to bold). */
export const fontBody = Lato({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-lato",
});

/** Headings. Variable font; headings use 700, the wordmark and small figures 600. */
export const fontDisplay = Raleway({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-raleway",
});

/** Character fallback only (see above). */
export const fontFallback = Noto_Sans({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-noto-sans",
});
