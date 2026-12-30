import { createFileRoute } from "@tanstack/react-router";
import { chatRequestSchema, type ChatResponse } from "@/lib/chatbot-types";

function jsonResponse(payload: unknown, status = 200, corsOrigin?: string): Response {
  const headers: Record<string, string> = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  };
  if (corsOrigin) {
    headers["Access-Control-Allow-Origin"] = corsOrigin;
    headers["Vary"] = "Origin";
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { getAllowedCorsOrigin, getChatbotHealth } = await import("@/lib/chatbot.server");
        return jsonResponse(getChatbotHealth(), 200, getAllowedCorsOrigin(request));
      },
      OPTIONS: async ({ request }) => {
        const { getAllowedCorsOrigin } = await import("@/lib/chatbot.server");
        const corsOrigin = getAllowedCorsOrigin(request);
        const headers: Record<string, string> = {
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        };
        if (corsOrigin) {
          headers["Access-Control-Allow-Origin"] = corsOrigin;
          headers["Vary"] = "Origin";
        }
        return new Response(null, { status: 204, headers });
      },
      POST: async ({ request }) => {
        const { getAllowedCorsOrigin, handleChatRequest } = await import("@/lib/chatbot.server");
        const corsOrigin = getAllowedCorsOrigin(request);

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          const payload: ChatResponse = {
            ok: false,
            code: "validation",
            error: "Invalid JSON request body.",
          };
          return jsonResponse(payload, 400, corsOrigin);
        }

        const parsed = chatRequestSchema.safeParse(body);
        if (!parsed.success) {
          const payload: ChatResponse = {
            ok: false,
            code: "validation",
            error: parsed.error.issues[0]?.message ?? "Please enter a valid message.",
          };
          return jsonResponse(payload, 400, corsOrigin);
        }

        const result = await handleChatRequest(parsed.data, request);
        const status = result.ok
          ? 200
          : result.code === "forbidden_origin"
            ? 403
            : result.code === "rate_limit"
              ? 429
              : result.code === "validation"
                ? 400
                : result.code === "not_configured"
                  ? 503
                  : 502;

        return jsonResponse(result, status, corsOrigin);
      },
    },
  },
});
