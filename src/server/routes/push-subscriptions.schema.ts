import * as v from "valibot";

const token = v.pipe(v.string(), v.minLength(1, "トークンを入力してください"));

export const createFcmTokenSchema = v.object({
  token,
  userAgent: v.optional(v.string()),
});

export const deleteFcmTokenSchema = v.object({
  token,
});
