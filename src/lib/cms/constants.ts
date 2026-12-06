export const HOME_PAGE_SLUG = "home";

export const HOME_SECTION_KEYS = [
  "hero",
  "about",
  "vision",
  "services",
  "work",
  "industries",
  "latest-work",
  "why",
  "clients",
  "cta",
  "contact",
] as const;

export type HomeSectionKey = (typeof HOME_SECTION_KEYS)[number];

export const SESSION_COOKIE = "jaisy_session";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_MAX_ATTEMPTS = 5;
export const LOGIN_MAX_ATTEMPTS_PER_IP = 20;
export const MAX_SESSIONS_PER_USER = 5;

export const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 80 * 1024 * 1024;

export const IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export const VIDEO_MIME_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const;
