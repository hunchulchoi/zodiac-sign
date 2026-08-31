import { z } from "zod";

const booleanFromString = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");

const optionalString = (schema: z.ZodString) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const environmentSchema = z.object({
  DATABASE_URL: z.string().url(),
  S3_ENDPOINT: z.string().url(),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),
  S3_REGION: z.string().min(1),
  S3_FORCE_PATH_STYLE: booleanFromString,
  IDENTITY_HMAC_SECRET: z.string().min(32),
  SESSION_SECRET: z.string().min(32),
  APP_ORIGIN: optionalString(z.string().url()),
  KAKAO_REST_API_KEY: optionalString(z.string().min(1)),
  KAKAO_CLIENT_SECRET: optionalString(z.string().min(1)),
  KAKAO_REDIRECT_URI: optionalString(z.string().url()),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export type Env = z.infer<typeof environmentSchema>;

export function parseEnv(input: Record<string, string | undefined>): Env {
  return environmentSchema.parse(input);
}

let cachedEnv: Env | undefined;

export function env(): Env {
  cachedEnv ??= parseEnv(process.env);
  return cachedEnv;
}
