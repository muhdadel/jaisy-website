import { z } from "zod";

function emptyToUndefined(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Environment access is centralized so misconfiguration fails at boot
 * (PROMPT.md §8.2). CMS secrets stay optional so the GitHub Pages static
 * export can still build without a database.
 */
const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .url()
    .default("http://localhost:3000"),
  DATABASE_URL: z.string().url().optional(),
  AUTH_SECRET: z.string().min(32).optional(),
  AUTH_URL: z.string().url().optional(),
  /** Reverse proxies in front of the app (nginx/Caddy = 1, Cloudflare + nginx = 2). */
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
  INITIAL_ADMIN_EMAIL: z.string().email().optional(),
  INITIAL_ADMIN_PASSWORD: z.string().min(12).optional(),
  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  S3_ENDPOINT: z.string().url().optional(),
  S3_REGION: z.string().optional(),
  S3_BUCKET: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_PUBLIC_BASE_URL: z.string().url().optional(),
  EMAIL_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().email().optional(),
  EMAIL_TO: z.string().email().optional(),
});

const parsed = envSchema.safeParse({
  NODE_ENV: process.env.NODE_ENV,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  DATABASE_URL: emptyToUndefined(process.env.DATABASE_URL),
  AUTH_SECRET: emptyToUndefined(process.env.AUTH_SECRET),
  AUTH_URL: emptyToUndefined(process.env.AUTH_URL),
  TRUST_PROXY_HOPS: emptyToUndefined(process.env.TRUST_PROXY_HOPS),
  INITIAL_ADMIN_EMAIL: emptyToUndefined(process.env.INITIAL_ADMIN_EMAIL),
  INITIAL_ADMIN_PASSWORD: emptyToUndefined(process.env.INITIAL_ADMIN_PASSWORD),
  STORAGE_DRIVER: process.env.STORAGE_DRIVER ?? "local",
  S3_ENDPOINT: emptyToUndefined(process.env.S3_ENDPOINT),
  S3_REGION: emptyToUndefined(process.env.S3_REGION),
  S3_BUCKET: emptyToUndefined(process.env.S3_BUCKET),
  S3_ACCESS_KEY_ID: emptyToUndefined(process.env.S3_ACCESS_KEY_ID),
  S3_SECRET_ACCESS_KEY: emptyToUndefined(process.env.S3_SECRET_ACCESS_KEY),
  S3_PUBLIC_BASE_URL: emptyToUndefined(process.env.S3_PUBLIC_BASE_URL),
  EMAIL_API_KEY: emptyToUndefined(process.env.EMAIL_API_KEY),
  EMAIL_FROM: emptyToUndefined(process.env.EMAIL_FROM),
  EMAIL_TO: emptyToUndefined(process.env.EMAIL_TO),
});

if (!parsed.success) {
  throw new Error(
    `Invalid environment configuration:\n${parsed.error.issues
      .map((issue) => ` - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n")}`,
  );
}

const data = parsed.data;
const cmsEnabled = Boolean(data.DATABASE_URL);

if (cmsEnabled && !data.AUTH_SECRET) {
  throw new Error(
    "AUTH_SECRET is required when DATABASE_URL is set. Generate one with: openssl rand -base64 32",
  );
}

if (data.STORAGE_DRIVER === "s3") {
  const missing = [
    "S3_ENDPOINT",
    "S3_REGION",
    "S3_BUCKET",
    "S3_ACCESS_KEY_ID",
    "S3_SECRET_ACCESS_KEY",
    "S3_PUBLIC_BASE_URL",
  ].filter((key) => !data[key as keyof typeof data]);

  if (missing.length > 0) {
    throw new Error(
      `STORAGE_DRIVER=s3 requires: ${missing.join(", ")}`,
    );
  }
}

export const env = {
  ...data,
  cmsEnabled,
};
