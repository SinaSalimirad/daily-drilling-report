import * as z from "zod";

const envSchema = z.object({
  origin: z.url().default("http://localhost:3000"),
  PORT: z.coerce.number().int().default(3001),
  DATABASE_URL: z.url(),
  NODE_ENV: z.enum(["development", "production"]).default("development"),
});

export type Env = z.infer<typeof envSchema>;

export const env: Env = envSchema.parse(process.env);
