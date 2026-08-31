import { readVisitorIdentity } from "./anonymous-session";

export function identityFromCookieValues(legacy?: string, anonymous?: string) {
  return readVisitorIdentity(legacy, anonymous);
}
