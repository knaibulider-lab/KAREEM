// Server-only module: never import from client components or at the top level of shared route files.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { deleteCookie, getCookie, getRequestHeader, getRequestProtocol, setCookie } from "@tanstack/react-start/server";

export const ADMIN_COOKIE_NAME = "hgc_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

interface EnvCache {
  mtimeMs: number;
  values: Record<string, string>;
}

const envCaches = new Map<string, EnvCache>();

function parseDotEnvFile(filePath: string): Record<string, string> {
  try {
    const stat = fs.statSync(filePath);
    const cached = envCaches.get(filePath);
    if (cached && cached.mtimeMs === stat.mtimeMs) {
      return cached.values;
    }

    const raw = fs.readFileSync(filePath, "utf8");
    const values: Record<string, string> = {};
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      values[key] = val;
    }
    envCaches.set(filePath, { mtimeMs: stat.mtimeMs, values });
    return values;
  } catch {
    return {};
  }
}

function getServerEnv(name: string): string | undefined {
  const fromProcess = process.env[name];
  if (fromProcess && fromProcess.length > 0) return fromProcess;

  const cwd = process.cwd();
  for (const filename of [".env.local", ".env"]) {
    const values = parseDotEnvFile(path.resolve(cwd, filename));
    if (values[name]) return values[name];
  }
  return undefined;
}

function getAdminConfig() {
  const email = getServerEnv("ADMIN_EMAIL")?.trim().toLowerCase();
  const passwordHash = getServerEnv("ADMIN_PASSWORD_HASH")?.trim();
  const sessionSecret = getServerEnv("ADMIN_SESSION_SECRET")?.trim();

  if (!email || !passwordHash || !sessionSecret) {
    throw new Error(
      "Admin authentication is not configured. Set ADMIN_EMAIL, ADMIN_PASSWORD_HASH, and ADMIN_SESSION_SECRET in .env.local or your server environment.",
    );
  }
  return { email, passwordHash, sessionSecret };
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  const expected = Buffer.from(expectedHex, "hex");
  const derived = crypto.scryptSync(password, salt, expected.length);
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

interface SessionPayload {
  email: string;
  iat: number;
  exp: number;
}

function signSession(payload: SessionPayload, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string, secret: string): SessionPayload | null {
  const dot = token.indexOf(".");
  if (dot === -1) return null;
  const encoded = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  if (!safeEqualStrings(sig, expectedSig)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (
      typeof payload.email !== "string" ||
      typeof payload.exp !== "number" ||
      Date.now() > payload.exp
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function isHttpsRequest(): boolean {
  try {
    const forwarded = getRequestHeader("x-forwarded-proto");
    if (forwarded) return forwarded.split(",")[0]?.trim() === "https";
    return getRequestProtocol() === "https";
  } catch {
    return false;
  }
}

export function verifyAdminCredentials(email: string, password: string): { ok: true; email: string } | { ok: false } {
  const config = getAdminConfig();
  const normalizedEmail = email.trim().toLowerCase();

  // Always run scrypt verification to reduce timing differences between bad email and bad password.
  const passwordValid = verifyPasswordHash(password, config.passwordHash);
  const emailValid = safeEqualStrings(normalizedEmail, config.email);

  if (!emailValid || !passwordValid) {
    return { ok: false };
  }
  return { ok: true, email: config.email };
}

export function createAdminSessionCookie(email: string): void {
  const config = getAdminConfig();
  const now = Date.now();
  const token = signSession(
    {
      email,
      iat: now,
      exp: now + SESSION_TTL_SECONDS * 1000,
    },
    config.sessionSecret,
  );

  setCookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
    secure: isHttpsRequest(),
  });
}

export function clearAdminSessionCookie(): void {
  deleteCookie(ADMIN_COOKIE_NAME, {
    path: "/",
  });
}

export function getCurrentAdminSession(): { authenticated: true; email: string } | { authenticated: false } {
  try {
    const config = getAdminConfig();
    const token = getCookie(ADMIN_COOKIE_NAME);
    if (!token) return { authenticated: false };
    const payload = verifySessionToken(token, config.sessionSecret);
    if (!payload) return { authenticated: false };
    if (!safeEqualStrings(payload.email, config.email)) return { authenticated: false };
    return { authenticated: true, email: payload.email };
  } catch {
    return { authenticated: false };
  }
}

export function requireAdminSession(): { email: string } {
  const session = getCurrentAdminSession();
  if (!session.authenticated) {
    throw new Error("Unauthorized: Please sign in as admin.");
  }
  return { email: session.email };
}
