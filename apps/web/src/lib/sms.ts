const GSM_BASIC =
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?" +
  "¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
const GSM_EXTENDED = "^{}\\[~]|€\f";

const basic = new Set(GSM_BASIC);
const extended = new Set(GSM_EXTENDED);

export interface SmsLength {
  encoding: "GSM-7" | "UCS-2";
  characters: number;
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
