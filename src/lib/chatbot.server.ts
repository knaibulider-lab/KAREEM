// Server-only Google Gemini API integration with rate limiting, origin checks, timeout, and safe fallbacks.
// Never import this module from client components or at the top level of shared route files.
import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";
import { buildSystemInstruction } from "./chatbot-knowledge.server";
import type { ChatRequest, ChatResponse } from "./chatbot-types";
import { getSiteSettings } from "./site-store.server";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const REQUEST_TIMEOUT_MS = 15_000;
const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 20;
const BURST_WINDOW_MS = 15_000; // 15 seconds
const MAX_BURST_REQUESTS = 5;

interface EnvCache {
  mtimeMs: number;
  values: Record<string, string>;
}

const envCaches = new Map<string, EnvCache>();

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
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((BURST_WINDOW_MS - (now - oldestBurst)) / 1000)) };
  }
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = recent[0] ?? now;
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000)) };
  }

  recent.push(now);
  rateBuckets.set(clientKey, recent);
  return { allowed: true };
}

function getClientKey(): string {
  try {
    const ip = getRequestIP({ xForwardedFor: true });
    if (ip) return ip;
  } catch {
    // Ignore when request context lacks socket info.
  }
  try {
    const forwarded = getRequestHeader("x-forwarded-for");
    if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  } catch {
    // Ignore.
  }
  return "default-client";
}

function isOriginAllowed(): boolean {
  try {
    const origin = getRequestHeader("origin");
    if (!origin) return true; // Non-browser or same-origin server requests.

    const originUrl = new URL(origin);
    const host = getRequestHeader("host");
    if (host && originUrl.host === host) return true;

    const allowedEnv = getServerEnv("ALLOWED_ORIGINS");
    if (!allowedEnv) return false;

    const allowedList = allowedEnv
      .split(",")
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean);
    return allowedList.includes(origin.toLowerCase()) || allowedList.includes(originUrl.origin.toLowerCase());
  } catch {
    return false;
  }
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

function mapProviderError(err: unknown): ChatResponse {
  const status =
    typeof err === "object" && err !== null && "status" in err
      ? Number((err as { status?: unknown }).status)
      : undefined;
  const rawMessage = err instanceof Error ? err.message : String(err);

  // Log only sanitized metadata — never log API keys or full request payloads.
  console.error("[Chatbot] Gemini API error:", {
    status: Number.isFinite(status) ? status : "unknown",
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

export async function handleChatRequest(input: ChatRequest): Promise<ChatResponse> {
  if (!isOriginAllowed()) {
    return {
      ok: false,
      code: "forbidden_origin",
      error: "Request origin is not allowed.",
    };
  }

  const rate = checkRateLimit(getClientKey());
  if (!rate.allowed) {
    return {
      ok: false,
      code: "rate_limit",
      retryAfterSec: rate.retryAfterSec,
      error: `Too many messages sent. Please wait ${rate.retryAfterSec} seconds and try again.`,
    };
  }

  const apiKey = getServerEnv("GEMINI_API_KEY")?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    console.error("[Chatbot] GEMINI_API_KEY is missing or unconfigured.");
    return {
      ok: false,
      code: "not_configured",
      error: `The AI assistant is not configured yet. ${contactHint()}`,
    };
  }

  const contents = toGeminiContents(input.messages);
  if (contents.length === 0) {
    return {
      ok: false,
      code: "validation",
      error: "Please enter a message to get started.",
    };
  }

  const model = getServerEnv("GEMINI_MODEL")?.trim() || DEFAULT_MODEL;
  const ai = getGeminiClient(apiKey);
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const responsePromise = ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: buildSystemInstruction(),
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
    const reply = result.text?.trim();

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
  } finally {
    if (timer) clearTimeout(timer);
  }
}
