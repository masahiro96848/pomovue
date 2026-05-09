import { z } from "zod";

export const createFcmTokenSchema = z.object({
  token: z.string().min(1, "トークンは必須です"),
  userAgent: z.string().max(500).optional().default(""),
});

export type CreateFcmTokenInput = z.infer<typeof createFcmTokenSchema>;

export const deleteFcmTokenSchema = z.object({
  token: z.string().min(1, "トークンは必須です"),
});

export type DeleteFcmTokenInput = z.infer<typeof deleteFcmTokenSchema>;
