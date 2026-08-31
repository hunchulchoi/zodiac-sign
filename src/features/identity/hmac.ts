import { createHmac } from "node:crypto";

/** Derives a stable, non-reversible key without storing a provider subject. */
export function identityKey(provider: string, subject: string, secret: string): string {
  return createHmac("sha256", secret).update(`${provider}:${subject}`).digest("hex");
}
