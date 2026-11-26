/**
 * SMS length rules. Messages in the GSM 03.38 basic character set fit 160 characters in one
 * SMS (153 per part when split). Any other character — a curly apostrophe ’, the cedi sign ₵,
 * ɛ or ɔ — switches the whole message to UCS-2: 70 characters (67 per part). That's why sample
 * messages write "GHS" and straight quotes.
 */

const GSM_BASIC =
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?" +
  "¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
/** Extension table: allowed, but each takes two characters. */
const GSM_EXTENDED = "^{}\\[~]|€\f";

const basic = new Set(GSM_BASIC);
const extended = new Set(GSM_EXTENDED);

export interface SmsLength {
  encoding: "GSM-7" | "UCS-2";
  /** Characters as the network counts them. */
  characters: number;
  /** Number of SMS the message is sent as. */
  parts: number;
}

export function smsLength(text: string): SmsLength {
  const chars = Array.from(text);
  const isGsm = chars.every((char) => basic.has(char) || extended.has(char));

  if (isGsm) {
    const characters = chars.reduce((total, char) => total + (extended.has(char) ? 2 : 1), 0);
    return {
      encoding: "GSM-7",
      characters,
      parts: characters <= 160 ? 1 : Math.ceil(characters / 153),
    };
  }

  const characters = Array.from(text).reduce(
    (total, char) => total + ((char.codePointAt(0) ?? 0) > 0xffff ? 2 : 1),
    0,
  );
  return {
    encoding: "UCS-2",
    characters,
    parts: characters <= 70 ? 1 : Math.ceil(characters / 67),
  };
}
