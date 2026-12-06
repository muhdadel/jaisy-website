import { z } from "zod";
import {
  IMAGE_MIME_TYPES,
  VIDEO_MIME_TYPES,
} from "@/lib/cms/constants";

export const mediaKindSchema = z.enum(["IMAGE", "VIDEO"]);

export const updateMediaSchema = z.object({
  alt: z.string().max(200).optional(),
  caption: z.string().max(500).optional(),
});

export const mediaListQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  kind: mediaKindSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(24),
});

export type MediaListQuery = z.infer<typeof mediaListQuerySchema>;

export const ALLOWED_UPLOAD_MIME = [
  ...IMAGE_MIME_TYPES,
  ...VIDEO_MIME_TYPES,
] as const;
