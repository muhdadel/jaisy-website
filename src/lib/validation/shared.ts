import { z } from "zod";

export const brandAccentSchema = z.enum(["BLUE", "PINK", "YELLOW"]);
export const publicationStatusSchema = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);

export const reorderSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

export const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers, and hyphens only.",
  );
