import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .max(200),
  password: z.string().min(1, "Please enter your password.").max(200),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const createUserSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  name: z.string().trim().min(2).max(80),
  password: z.string().min(12, "Password must be at least 12 characters.").max(200),
  role: z.enum(["SUPER_ADMIN", "EDITOR"]),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  role: z.enum(["SUPER_ADMIN", "EDITOR"]).optional(),
  password: z
    .string()
    .min(12, "Password must be at least 12 characters.")
    .max(200)
    .optional(),
});
