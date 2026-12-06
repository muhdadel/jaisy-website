import { describe, expect, it } from "vitest";
import { getClientIp } from "@/lib/api/rate-limit";
import {
  ALL_HOME_SECTIONS_VISIBLE,
  isAnchorVisible,
  resolveHomeVisibility,
  showCapabilityMap,
} from "@/lib/data/home-sections";
import { assertCompleteOrdering } from "@/lib/services/ordering";
import { inquiryDefaults, inquirySchema } from "@/lib/validation/inquiry";

describe("home section visibility", () => {
  it("keeps sections missing from the CMS visible", () => {
    const visibility = resolveHomeVisibility([{ key: "clients", visible: false }]);
    expect(visibility.clients).toBe(false);
    expect(visibility.hero).toBe(true);
    expect(visibility.contact).toBe(true);
  });

  it("ignores unknown section keys", () => {
    const visibility = resolveHomeVisibility([{ key: "legacy", visible: false }]);
    expect(visibility).toEqual(ALL_HOME_SECTIONS_VISIBLE);
  });

  it("hides the capability map only when all three parts are hidden", () => {
    const partial = resolveHomeVisibility([
      { key: "services", visible: false },
      { key: "work", visible: false },
    ]);
    expect(showCapabilityMap(partial)).toBe(true);

    const none = resolveHomeVisibility([
      { key: "services", visible: false },
      { key: "work", visible: false },
      { key: "industries", visible: false },
    ]);
    expect(showCapabilityMap(none)).toBe(false);
    expect(isAnchorVisible("work", none)).toBe(false);
  });

  it("hides nav anchors for hidden sections and keeps unknown anchors", () => {
    const visibility = resolveHomeVisibility([{ key: "why", visible: false }]);
    expect(isAnchorVisible("why", visibility)).toBe(false);
    expect(isAnchorVisible("about", visibility)).toBe(true);
    expect(isAnchorVisible("careers", visibility)).toBe(true);
    expect(isAnchorVisible(null, visibility)).toBe(true);
  });
});

describe("reorder validation", () => {
  it("accepts a full permutation", () => {
    expect(() => assertCompleteOrdering(["b", "a", "c"], ["a", "b", "c"])).not.toThrow();
  });

  it("rejects missing, duplicate, or foreign ids", () => {
    expect(() => assertCompleteOrdering(["a", "b"], ["a", "b", "c"])).toThrow(/every item/);
    expect(() => assertCompleteOrdering(["a", "a", "b"], ["a", "b", "c"])).toThrow();
    expect(() => assertCompleteOrdering(["a", "b", "x"], ["a", "b", "c"])).toThrow();
  });
});

describe("inquiry honeypot", () => {
  const valid = {
    ...inquiryDefaults,
    fullName: "Sara Ahmed",
    email: "sara@example.com",
    phone: "+20 112 116 7181",
    message: "We need a booth for a trade show in March.",
  };

  it("lets a filled honeypot pass validation so the service can discard it silently", () => {
    const parsed = inquirySchema.safeParse({ ...valid, website: "https://spam.example" });
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.website).toBe("https://spam.example");
  });

  it("accepts a normal submission with an empty honeypot", () => {
    expect(inquirySchema.safeParse(valid).success).toBe(true);
  });
});

describe("client IP resolution", () => {
  const headers = (forwarded: string) => new Headers({ "x-forwarded-for": forwarded });

  it("takes the address appended by the trusted proxy, not the spoofable left side", () => {
    expect(getClientIp(headers("6.6.6.6, 203.0.113.9"), 1)).toBe("203.0.113.9");
    expect(getClientIp(headers("6.6.6.6, 203.0.113.9, 10.0.0.2"), 2)).toBe("203.0.113.9");
  });

  it("ignores X-Forwarded-For when no proxy is trusted", () => {
    expect(getClientIp(headers("6.6.6.6"), 0)).toBe("unknown");
  });
});
