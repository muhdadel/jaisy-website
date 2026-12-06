import path from "node:path";
import { ApiError } from "@/lib/api/response";
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from "@/lib/cms/constants";

export interface ValidatedUpload {
  kind: "IMAGE" | "VIDEO";
  mimeType: string;
  extension: string;
  originalName: string;
  sizeBytes: number;
}

interface UploadFormat {
  kind: "IMAGE" | "VIDEO";
  mimeType: string;
  extensions: readonly string[];
  matches: (head: Uint8Array) => boolean;
}

/** Bytes needed to recognise every supported format. */
export const UPLOAD_SNIFF_BYTES = 16;

function startsWith(head: Uint8Array, signature: readonly number[], offset = 0) {
  return signature.every((byte, index) => head[offset + index] === byte);
}

function ascii(head: Uint8Array, offset: number, text: string) {
  return startsWith(head, [...text].map((char) => char.charCodeAt(0)), offset);
}

const isIsoMedia = (head: Uint8Array) =>
  ["ftyp", "moov", "mdat", "wide", "free", "skip"].some((box) => ascii(head, 4, box));

const FORMATS: readonly UploadFormat[] = [
  {
    kind: "IMAGE",
    mimeType: "image/jpeg",
    extensions: [".jpg", ".jpeg"],
    matches: (head) => startsWith(head, [0xff, 0xd8, 0xff]),
  },
  {
    kind: "IMAGE",
    mimeType: "image/png",
    extensions: [".png"],
    matches: (head) => startsWith(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  },
  {
    kind: "IMAGE",
    mimeType: "image/webp",
    extensions: [".webp"],
    matches: (head) => ascii(head, 0, "RIFF") && ascii(head, 8, "WEBP"),
  },
  {
    kind: "IMAGE",
    mimeType: "image/gif",
    extensions: [".gif"],
    matches: (head) => ascii(head, 0, "GIF87a") || ascii(head, 0, "GIF89a"),
  },
  {
    kind: "VIDEO",
    mimeType: "video/mp4",
    extensions: [".mp4"],
    matches: isIsoMedia,
  },
  {
    kind: "VIDEO",
    mimeType: "video/quicktime",
    extensions: [".mov"],
    matches: isIsoMedia,
  },
  {
    kind: "VIDEO",
    mimeType: "video/webm",
    extensions: [".webm"],
    matches: (head) => startsWith(head, [0x1a, 0x45, 0xdf, 0xa3]),
  },
];

const GENERIC_MIME_TYPES = new Set(["", "application/octet-stream"]);
const MIME_ALIASES: Record<string, string> = { "image/jpg": "image/jpeg" };

function unsupported(): never {
  throw new ApiError(
    "VALIDATION_ERROR",
    "Unsupported file type. Upload JPG, PNG, WebP, GIF, MP4, WebM, or MOV.",
    422,
  );
}

/**
 * The extension picks the format, the browser's MIME type must agree with it,
 * and the leading bytes must match that format's signature.
 */
export function validateUpload(
  file: { name: string; type: string; size: number },
  head: Uint8Array,
): ValidatedUpload {
  const originalName = file.name.replace(/[/\\]/g, "").trim();
  if (!originalName) {
    throw new ApiError("VALIDATION_ERROR", "A file name is required.", 422);
  }

  const extension = path.extname(originalName).toLowerCase();
  const format = FORMATS.find((candidate) => candidate.extensions.includes(extension));
  if (!format) unsupported();

  const clientType = file.type.toLowerCase();
  const declared = MIME_ALIASES[clientType] ?? clientType;
  if (!GENERIC_MIME_TYPES.has(declared) && declared !== format.mimeType) unsupported();
  if (!format.matches(head)) {
    throw new ApiError(
      "VALIDATION_ERROR",
      "The file contents do not match its type. Re-export the file and try again.",
      422,
    );
  }

  const max = format.kind === "VIDEO" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (file.size <= 0 || file.size > max) {
    throw new ApiError(
      "VALIDATION_ERROR",
      format.kind === "VIDEO"
        ? "Videos must be between 1 byte and 80 MB."
        : "Images must be between 1 byte and 12 MB.",
      422,
    );
  }

  return {
    kind: format.kind,
    mimeType: format.mimeType,
    extension,
    originalName,
    sizeBytes: file.size,
  };
}

export function createStorageKey(extension: string): string {
  const safeExt = extension.replace(/[^a-z0-9.]/gi, "") || ".bin";
  const stamp = new Date().toISOString().slice(0, 10);
  const id = crypto.randomUUID();
  return `${stamp}/${id}${safeExt}`;
}
