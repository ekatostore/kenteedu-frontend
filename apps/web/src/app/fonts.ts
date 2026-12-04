import { Bricolage_Grotesque, Noto_Sans, Plus_Jakarta_Sans } from "next/font/google";

/*
 * Two typefaces, one job each:
 *   Bricolage Grotesque — display: page titles, section headings, big figures and the
 *                         wordmark. A characterful grotesque with plain, sturdy shapes (a
 *                         simple "&"), clearly different from the text around it. Variable,
 *                         with an optical-size axis, so it is drawn tighter at 44px than at 20px.
 *   Plus Jakarta Sans   — everything else: paragraphs, navigation, buttons, form fields and
 *                         labels, badges, captions and tables. Friendly and very legible at
 *                         small sizes on phones, with clear 1/l/I and 0/O.
 *
 * Fallback: pupils' names and Ghanaian-language subjects (Twi, Ewe, Ga, Dagbani…) use letters
 * such as ɛ ɔ ŋ ɖ ƒ ʋ ɣ, and prices use the cedi sign (₵). Where a font lacks a character,
 * the browser uses Noto Sans for that character instead of a random system font. Noto is not
 * preloaded: its files download only on pages that actually contain such letters.
 *
 * `subsets` lists what is preloaded. Only Latin is preloaded; Latin Extended faces are still
 * declared and download on demand (unicode-range) the first time such a letter appears.
 */

/** Interface and reading text. Variable font — one file covers every weight. */
export const fontSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
});

/** Headings and display figures. Variable weight and optical size; headings use 600. */
export const fontDisplay = Bricolage_Grotesque({
  subsets: ["latin"],
  display: "swap",
  axes: ["opsz"],
  variable: "--font-bricolage",
});

/** Character fallback only (see above). */
export const fontFallback = Noto_Sans({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-noto-sans",
});
