// @vitest-environment node
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { downloads, formatFileSize } from "./downloads";

const publicFile = (href: string) => join(process.cwd(), "public", href);

describe("downloads", () => {
  it.each(Object.entries(downloads))(
    "%s exists and its listed size is current (rerun the generator, then update `bytes`)",
    (_name, file) => {
      expect(statSync(publicFile(file.href)).size).toBe(file.bytes);
      expect(file.href.endsWith(file.fileName)).toBe(true);
    },
  );

  it("lists the preview image's real dimensions", () => {
    const { src, width, height } = downloads.reportCard.preview;
    const png = readFileSync(publicFile(src));
    // PNG header: width and height are big-endian integers at bytes 16 and 20.
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([width, height]);
  });

  it("formats sizes the way the cards show them", () => {
    expect(formatFileSize(49_759)).toBe("49 KB");
    expect(formatFileSize(900)).toBe("900 bytes");
    expect(formatFileSize(3_400_000)).toBe("3.2 MB");
  });
});
