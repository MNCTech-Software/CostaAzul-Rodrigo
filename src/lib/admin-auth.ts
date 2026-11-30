import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "vc_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 horas

function getAdminSecret(): string {
  return process.env.ADMIN_PASSWORD || "";
}

function getSigningKey(): string {
  // Deriva uma chave HMAC a partir de ADMIN_PASSWORD + CRON_SECRET
  return crypto
    .createHash("sha256")
    .update(`villa-carneiros-admin::${getAdminSecret()}::${process.env.CRON_SECRET || "local"}`)
    .digest("hex");
}

export function verifyAdminPassword(password: string): boolean {
  const expected = getAdminSecret();
  if (!expected) return false;
  const a = Buffer.from(password);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createAdminSessionToken(): string {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = `admin:${expiresAt}`;
  const signature = crypto
    .createHmac("sha256", getSigningKey())
    .update(payload)
    .digest("hex");
  return `${payload}:${signature}`;
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  if (!token || !getAdminSecret()) return false;
  const parts = token.split(":");
  if (parts.length !== 3) return false;
  const [role, expiresStr, signature] = parts;
  if (role !== "admin") return false;

  const expiresAt = Number(expiresStr);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;

  const payload = `${role}:${expiresStr}`;
  const expectedSig = crypto
    .createHmac("sha256", getSigningKey())
    .update(payload)
    .digest("hex");

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export function isCronOrAdminHeaderValid(request: Request): boolean {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    return true;
  }
  const adminHeader = request.headers.get("x-admin-password");
  if (adminHeader && verifyAdminPassword(adminHeader)) {
    return true;
  }
  return false;
}
