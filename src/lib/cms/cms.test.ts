import { describe, expect, it } from "vitest";
import { assertPasswordStrength } from "@/lib/auth/password";
import { can, permissionsFor } from "@/lib/auth/permissions";
import { validateUpload } from "@/lib/storage/validate-upload";

describe("password policy", () => {
  it("rejects short passwords", () => {
    expect(() => assertPasswordStrength("short")).toThrow(/12/);
  });

  it("accepts a long password", () => {
    expect(() => assertPasswordStrength("a-quite-long-pass")).not.toThrow();
  });
});

describe("roles", () => {
  it("gives editors content access only", () => {
    expect(can("EDITOR", "content:write")).toBe(true);
    expect(can("EDITOR", "users:manage")).toBe(false);
    expect(can("EDITOR", "settings:write")).toBe(false);
  });

  it("gives super admins every permission", () => {
    expect(permissionsFor("SUPER_ADMIN")).toContain("users:manage");
    expect(can("SUPER_ADMIN", "security:manage")).toBe(true);
  });
});

describe("upload validation", () => {
  const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
  const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const MP4 = new Uint8Array([0, 0, 0, 0x18, ...new TextEncoder().encode("ftypmp42")]);
  const HTML = new TextEncoder().encode("<html><script>");

  it("accepts jpeg images under the size cap", () => {
    const result = validateUpload({ name: "booth.jpg", type: "image/jpeg", size: 1024 }, JPEG);
    expect(result.kind).toBe("IMAGE");
    expect(result.mimeType).toBe("image/jpeg");
  });

  it("accepts mp4 video", () => {
    const result = validateUpload(
      { name: "showreel.mp4", type: "video/mp4", size: 1024 * 1024 },
      MP4,
    );
    expect(result.kind).toBe("VIDEO");
  });

  it("uses the server-side MIME type when the browser sends a generic one", () => {
    const result = validateUpload({ name: "logo.png", type: "", size: 10 }, PNG);
    expect(result.mimeType).toBe("image/png");
  });

  it("rejects unsupported types", () => {
    expect(() =>
      validateUpload({ name: "notes.exe", type: "application/octet-stream", size: 10 }, HTML),
    ).toThrow();
  });

  it("rejects an allowed MIME type paired with a disallowed extension", () => {
    expect(() =>
      validateUpload({ name: "page.html", type: "image/png", size: 10 }, PNG),
    ).toThrow();
  });

  it("rejects a MIME type that disagrees with the extension", () => {
    expect(() =>
      validateUpload({ name: "photo.jpg", type: "image/png", size: 10 }, JPEG),
    ).toThrow();
  });

  it("rejects files whose bytes do not match the extension", () => {
    expect(() =>
      validateUpload({ name: "photo.jpg", type: "image/jpeg", size: 10 }, HTML),
    ).toThrow(/contents/);
  });
});
