import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";

export const ADMIN_SESSION_COOKIE = "zodiac_admin_session";
export type AdminSession = { adminId: string; email: string };

function secret() {
  return new TextEncoder().encode(env().SESSION_SECRET);
}

export async function createAdminSession(admin: AdminSession): Promise<string> {
  return new SignJWT({ ...admin, purpose: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(secret());
}

export async function readAdminSession(value: string | undefined): Promise<AdminSession | undefined> {
  if (!value) return undefined;
  try {
    const { payload } = await jwtVerify(value, secret(), { algorithms: ["HS256"] });
    if (payload.purpose !== "admin" || typeof payload.adminId !== "string" || typeof payload.email !== "string") return undefined;
    return { adminId: payload.adminId, email: payload.email };
  } catch {
    return undefined;
  }
}

export const adminCookieOptions = {
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 2,
};
