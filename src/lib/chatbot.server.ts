// Server-only Google Gemini API integration with rate limiting, origin checks, retries, timeout, and safe fallbacks.
// Never import this module from client components or at the top level of shared route files.
import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";
import { buildSystemInstruction } from "./chatbot-knowledge.server";
import type { ChatRequest, ChatResponse } from "./chatbot-types";
import { getSiteSettings } from "./site-store.server";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const REQUEST_TIMEOUT_MS = 20_000;
const RETRY_DELAY_MS = 700;
const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 20;
const BURST_WINDOW_MS = 15_000; // 15 seconds
const MAX_BURST_REQUESTS = 5;

interface EnvCache {
  mtimeMs: number;
  values: Record<string, string>;
}

const envCaches = new Map<string, EnvCache>();

function sanitizeEnvValue(value: string): string {
  // Remove BOM, zero-width spaces, line breaks, and accidental surrounding quotes/whitespace.
  let cleaned = value.replace(/[\u200B-\u200D\uFEFF\r\n]/g, "").trim();
  while (
    cleaned.length >= 2 &&
    ((cleaned.startsWith('"') && cleaned.endsWith('"')) ||
      (cleaned.startsWith("'") && cleaned.endsWith("'")))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

function parseDotEnvFile(filePath: string): Record<string, string> {
  try {
    const stat = fs.statSync(filePath);
    const cached = envCaches.get(filePath);
    if (cached && cached.mtimeMs === stat.mtimeMs) return cached.values;

    const raw = fs.readFileSync(filePath, "utf8");
    const values: Record<string, string> = {};
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      values[key] = sanitizeEnvValue(trimmed.slice(eq + 1));
    }
    envCaches.set(filePath, { mtimeMs: stat.mtimeMs, values });
    return values;
  } catch {
    return {};
  }
}

function getRuntimeEnvObject(): Record<string, string | undefined> | undefined {
  if (typeof process !== "undefined" && process.env) return process.env;
  const globalProc = (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process;
  return globalProc?.env;
}

function getServerEnv(name: string): string | undefined {
  const env = getRuntimeEnvObject();
  const fromProcess = env?.[name];
  if (typeof fromProcess === "string") {
    const cleaned = sanitizeEnvValue(fromProcess);
    if (cleaned.length > 0) return cleaned;
  }

  // Only fall back to local .env files outside Vercel serverless deployments.
  if (env?.["VERCEL"]) return undefined;

  try {
    const cwd = process.cwd();
    for (const filename of [".env.local", ".env"]) {
      const values = parseDotEnvFile(path.resolve(cwd, filename));
      if (values[name]) return values[name];
    }
  } catch {
    // Ignore on runtimes without filesystem access.
  }
  return undefined;
}

interface GeminiKeyInfo {
  apiKey: string | undefined;
  keyExists: boolean;
  keyLength: number;
  isPlaceholder: boolean;
  validationPassed: boolean;
  source: "process.env" | "dotenv" | "missing";
  vercelEnv: string;
  nodeVersion: string;
  similarEnvKeys: string[];
}

function inspectGeminiApiKey(): GeminiKeyInfo {
  const env = getRuntimeEnvObject();
  const vercelEnv = env?.["VERCEL_ENV"] || (env?.["VERCEL"] ? "vercel" : "local");
  const nodeVersion =
    typeof process !== "undefined" && typeof process.version === "string"
      ? process.version
      : "unknown";

  const directProcessVal =
    typeof process !== "undefined" ? process.env["GEMINI_API_KEY"] : undefined;
  const rawProcessVal =
    typeof directProcessVal === "string" ? directProcessVal : env?.["GEMINI_API_KEY"];

  let source: GeminiKeyInfo["source"] = "missing";
  let cleaned = "";

  if (typeof rawProcessVal === "string") {
    cleaned = sanitizeEnvValue(rawProcessVal);
    if (cleaned.length > 0) {
      source = "process.env";
    }
  }

  if (source === "missing" && !env?.["VERCEL"]) {
    const fromFile = getServerEnv("GEMINI_API_KEY");
    if (fromFile) {
      cleaned = sanitizeEnvValue(fromFile);
      if (cleaned.length > 0) {
        source = "dotenv";
      }
    }
  }

  // Names only — NEVER read or log values of other env vars.
  const similarEnvKeys = env
    ? Object.keys(env).filter(
        (key) =>
          key !== "GEMINI_API_KEY" &&
          key !== "GEMINI_MODEL" &&
          /gemini|genai|google_api/i.test(key),
      )
    : [];

  const keyExists = cleaned.length > 0;
  const keyLength = cleaned.length;
  const isPlaceholder =
    keyExists && cleaned.toLowerCase() === "your_gemini_api_key_here";
  const validationPassed = keyExists && !isPlaceholder;

  return {
    apiKey: validationPassed ? cleaned : undefined,
    keyExists,
    keyLength,
    isPlaceholder,
    validationPassed,
    source,
    vercelEnv,
    nodeVersion,
    similarEnvKeys,
  };
}

function logKeyDiagnostic(level: "info" | "error", message: string, info: GeminiKeyInfo): void {
  const payload = {
    keyExists: info.keyExists,
    keyLength: info.keyLength,
    isPlaceholder: info.isPlaceholder,
    validationPassed: info.validationPassed,
    source: info.source,
    vercelEnv: info.vercelEnv,
    nodeVersion: info.nodeVersion,
    similarEnvKeys: info.similarEnvKeys,
  };
  if (level === "error") console.error(message, payload);
  else console.info(message, payload);
}

function readHeader(name: string, request?: Request): string | undefined {
  if (request) {
    return request.headers.get(name) ?? undefined;
  }
  try {
    return getRequestHeader(name);
  } catch {
    return undefined;
  }
}

// Lightweight sliding-window rate limiter (use Redis/Upstash/Cloudflare KV for multi-region scale).
const rateBuckets = new Map<string, number[]>();

function checkRateLimit(clientKey: string): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const now = Date.now();

  if (rateBuckets.size > 500) {
    for (const [key, timestamps] of rateBuckets.entries()) {
      const fresh = timestamps.filter((ts) => now - ts < RATE_WINDOW_MS);
      if (fresh.length === 0) rateBuckets.delete(key);
      else rateBuckets.set(key, fresh);
    }
  }

  const recent = (rateBuckets.get(clientKey) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  const burst = recent.filter((ts) => now - ts < BURST_WINDOW_MS);

  if (burst.length >= MAX_BURST_REQUESTS) {
    const oldestBurst = burst[0] ?? now;
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((BURST_WINDOW_MS - (now - oldestBurst)) / 1000)),
    };
  }
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = recent[0] ?? now;
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000)),
    };
  }

  recent.push(now);
  rateBuckets.set(clientKey, recent);
  return { allowed: true };
}

function getClientKey(request?: Request): string {
  const forwarded = readHeader("x-forwarded-for", request);
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";

  const realIp = readHeader("x-real-ip", request) ?? readHeader("cf-connecting-ip", request);
  if (realIp) return realIp.trim();

  try {
    const ip = getRequestIP({ xForwardedFor: true });
    if (ip) return ip;
  } catch {
    // Ignore when request context lacks socket info.
  }
  return "default-client";
}

function isOriginAllowed(request?: Request): boolean {
  try {
    const secFetchSite = readHeader("sec-fetch-site", request)?.toLowerCase();
    if (secFetchSite === "same-origin") return true;

    const origin = readHeader("origin", request);
    if (!origin) return true; // Non-browser or same-origin server requests.

    const originUrl = new URL(origin);
    const originHost = originUrl.host.toLowerCase();

    // Check Host, X-Forwarded-Host (Vercel/Netlify/Render proxies), and request URL host.
    const candidateHosts = new Set<string>();
    const hostHeader = readHeader("host", request);
    if (hostHeader) candidateHosts.add(hostHeader.split(",")[0]!.trim().toLowerCase());

    const forwardedHost = readHeader("x-forwarded-host", request);
    if (forwardedHost) candidateHosts.add(forwardedHost.split(",")[0]!.trim().toLowerCase());

    if (request?.url) {
      try {
        candidateHosts.add(new URL(request.url).host.toLowerCase());
      } catch {
        // Ignore malformed request URL.
      }
    }

    if (candidateHosts.has(originHost)) return true;

    const allowedEnv = getServerEnv("ALLOWED_ORIGINS");
    if (!allowedEnv) return false;

    const allowedList = allowedEnv
      .split(",")
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean);
    return (
      allowedList.includes(origin.toLowerCase()) ||
      allowedList.includes(originUrl.origin.toLowerCase())
    );
  } catch {
    return false;
  }
}

export function getAllowedCorsOrigin(request?: Request): string | undefined {
  const origin = readHeader("origin", request);
  if (!origin) return undefined;
  if (!isOriginAllowed(request)) return undefined;
  return origin;
}

export function getChatbotHealth() {
  const info = inspectGeminiApiKey();
  const model = getServerEnv("GEMINI_MODEL")?.trim() || DEFAULT_MODEL;
  logKeyDiagnostic(
    info.validationPassed ? "info" : "error",
    info.validationPassed
      ? "[Chatbot] Health check: GEMINI_API_KEY detected."
      : "[Chatbot] Health check: GEMINI_API_KEY is missing or unconfigured.",
    info,
  );
  return {
    ok: true as const,
    configured: info.validationPassed,
    keyExists: info.keyExists,
    keyLength: info.keyLength,
    validationPassed: info.validationPassed,
    model,
    runtime: "node" as const,
  };
}

function contactHint(): string {
  const site = getSiteSettings();
  return `You can call us at ${site.phone} or message us on WhatsApp for quick help.`;
}

function toGeminiContents(messages: ChatRequest["messages"]) {
  // Gemini expects the conversation to begin with a user turn.
  const firstUserIdx = messages.findIndex((m) => m.role === "user");
  const relevant = firstUserIdx === -1 ? [] : messages.slice(firstUserIdx);

  return relevant.map((msg) => ({
    role: msg.role === "assistant" ? ("model" as const) : ("user" as const),
    parts: [{ text: msg.content }],
  }));
}

function getErrorStatus(err: unknown): number | undefined {
  if (typeof err === "object" && err !== null && "status" in err) {
    const num = Number((err as { status?: unknown }).status);
    return Number.isFinite(num) ? num : undefined;
  }
  return undefined;
}

function isTransientError(err: unknown): boolean {
  const status = getErrorStatus(err);
  if (status === 500 || status === 502 || status === 503 || status === 504) return true;
  const msg = err instanceof Error ? err.message : String(err);
  return /fetch failed|ECONNRESET|ETIMEDOUT|UNAVAILABLE/i.test(msg);
}

function mapProviderError(err: unknown): ChatResponse {
  const status = getErrorStatus(err);
  const rawMessage = err instanceof Error ? err.message : String(err);

  // Log only sanitized metadata — never log API keys or full request payloads.
  console.error("[Chatbot] Gemini API error:", {
    status: status ?? "unknown",
    type: err instanceof Error ? err.name : "Error",
  });

  if (rawMessage === "CHAT_TIMEOUT") {
    return {
      ok: false,
      code: "timeout",
      error: `The assistant took too long to respond. Please try again. ${contactHint()}`,
    };
  }

  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return {
      ok: false,
      code: "quota",
      error: `Our AI assistant is temporarily busy due to usage limits. Please try again shortly. ${contactHint()}`,
    };
  }

  if (
    status === 401 ||
    status === 403 ||
    /API_KEY_INVALID|API key not valid|unauthenticated|permission denied/i.test(rawMessage)
  ) {
    return {
      ok: false,
      code: "not_configured",
      error: `The AI assistant API key is invalid or unauthorized. Please update GEMINI_API_KEY in Vercel Environment Variables and redeploy. ${contactHint()}`,
    };
  }

  return {
    ok: false,
    code: "unavailable",
    error: `The AI assistant is temporarily unavailable. ${contactHint()}`,
  };
}

let cachedClientKey = "";
let cachedClient: GoogleGenAI | null = null;

function getGeminiClient(apiKey: string): GoogleGenAI {
  if (!cachedClient || cachedClientKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedClientKey = apiKey;
  }
  return cachedClient;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithTimeout(
  ai: GoogleGenAI,
  model: string,
  contents: ReturnType<typeof toGeminiContents>,
  systemInstruction: string,
): Promise<string | undefined> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const responsePromise = ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        temperature: 0.4,
        maxOutputTokens: 512,
        abortSignal: controller.signal,
      },
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error("CHAT_TIMEOUT"));
      }, REQUEST_TIMEOUT_MS);
    });

    const result = await Promise.race([responsePromise, timeoutPromise]);
    return result.text?.trim();
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function handleChatRequest(
  input: ChatRequest,
  request?: Request,
): Promise<ChatResponse> {
  if (!isOriginAllowed(request)) {
    return {
      ok: false,
      code: "forbidden_origin",
      error: "Request origin is not allowed.",
    };
  }

  const rate = checkRateLimit(getClientKey(request));
  if (!rate.allowed) {
    return {
      ok: false,
      code: "rate_limit",
      retryAfterSec: rate.retryAfterSec,
      error: `Too many messages sent. Please wait ${rate.retryAfterSec} seconds and try again.`,
    };
  }

  const keyInfo = inspectGeminiApiKey();
  if (!keyInfo.validationPassed || !keyInfo.apiKey) {
    logKeyDiagnostic("error", "[Chatbot] GEMINI_API_KEY is missing or unconfigured.", keyInfo);
    return {
      ok: false,
      code: "not_configured",
      error: `The AI assistant is not configured yet. Please add GEMINI_API_KEY in your hosting environment variables and redeploy. ${contactHint()}`,
    };
  }
  const apiKey = keyInfo.apiKey;

  const contents = toGeminiContents(input.messages);
  if (contents.length === 0) {
    return {
      ok: false,
      code: "validation",
      error: "Please enter a message to get started.",
    };
  }

  const configuredModel = getServerEnv("GEMINI_MODEL")?.trim() || DEFAULT_MODEL;
  const ai = getGeminiClient(apiKey);
  const systemInstruction = buildSystemInstruction();

  try {
    let reply: string | undefined;

    try {
      reply = await generateWithTimeout(ai, configuredModel, contents, systemInstruction);
    } catch (firstErr) {
      const firstStatus = getErrorStatus(firstErr);

      // If a deprecated/custom GEMINI_MODEL returns 404, fall back to the default supported model.
      if (firstStatus === 404 && configuredModel !== DEFAULT_MODEL) {
        console.warn("[Chatbot] Configured GEMINI_MODEL unavailable; falling back to default:", {
          configuredModel,
          fallbackModel: DEFAULT_MODEL,
        });
        reply = await generateWithTimeout(ai, DEFAULT_MODEL, contents, systemInstruction);
      } else if (isTransientError(firstErr)) {
        // Retry once on transient provider 5xx / network hiccups.
        await sleep(RETRY_DELAY_MS);
        reply = await generateWithTimeout(ai, configuredModel, contents, systemInstruction);
      } else {
        throw firstErr;
      }
    }

    if (!reply) {
      return {
        ok: false,
        code: "unavailable",
        error: `I couldn't generate a reply just now. Please rephrase your question. ${contactHint()}`,
      };
    }

    return { ok: true, reply };
  } catch (err) {
    return mapProviderError(err);
  }
}
