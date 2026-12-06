import type { BrandAccent as PrismaAccent, PlatformKey as PrismaPlatform } from "@prisma/client";
import type { BrandAccent, PlatformKey } from "@/lib/content/types";

export function toPublicAccent(value: PrismaAccent): BrandAccent {
  return value.toLowerCase() as BrandAccent;
}

export function toPrismaAccent(value: BrandAccent): PrismaAccent {
  return value.toUpperCase() as PrismaAccent;
}

export function toPublicPlatform(value: PrismaPlatform): PlatformKey {
  return value.toLowerCase() as PlatformKey;
}

export function toPrismaPlatform(value: PlatformKey): PrismaPlatform {
  return value.toUpperCase() as PrismaPlatform;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

export function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}
