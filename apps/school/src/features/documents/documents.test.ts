import { describe, expect, it } from "vitest";

import { checkFile, daysUntil, expiryBadge, sizeText, titleFrom } from "./documents";

describe("documents helpers", () => {
  it("checks the file before uploading", () => {
    expect(checkFile({ name: "Birth Cert.PDF", size: 1000 }, 10)).toBeNull();
    expect(checkFile({ name: "notes.txt", size: 1000 }, 10)).toContain("PDF");
    expect(checkFile({ name: "scan.jpg", size: 11 * 1024 * 1024 }, 10)).toBe(
      "Files can be up to 10 MB.",
    );
  });

  it("names and sizes files", () => {
    expect(titleFrom("efua-birth-cert.pdf")).toBe("efua-birth-cert");
    expect(sizeText(2_400_000)).toBe("2.3 MB");
    expect(sizeText(48_000)).toBe("47 KB");
  });

  it("flags expiry", () => {
    expect(daysUntil("2026-12-23", "2026-12-03")).toBe(20);
    expect(expiryBadge("2026-12-23", "2026-12-03")).toEqual({
      label: "Expires in 20 days",
      tone: "warning",
    });
    expect(expiryBadge("2026-12-01", "2026-12-03")?.label).toBe("Expired");
    expect(expiryBadge("2027-12-01", "2026-12-03")).toBeNull();
  });
});
