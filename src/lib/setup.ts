import { createHmac, timingSafeEqual } from "node:crypto";

export const cookieName = "__Host-cureation-setup";
export const lifetime = 30 * 60;

export function matches(value: string, key: string) {
  const a = Buffer.from(value),
    b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Only a short-lived signed expiry goes into the browser cookie.
export function setupToken(key: string, expires = Date.now() + lifetime * 1000) {
  return expires + "." + createHmac("sha256", key).update(String(expires)).digest("hex");
}

export function validSetupToken(token: string, key: string) {
  const expires = Number(token.split(".")[0]);
  return expires > Date.now() && matches(token, setupToken(key, expires));
}
