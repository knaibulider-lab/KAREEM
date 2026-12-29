import { z } from "zod";

export const MAX_CHAT_MESSAGES = 20;
export const MAX_MESSAGE_LENGTH = 1000;

export const chatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z
    .string()
    .trim()
    .min(1, "Message cannot be empty.")
    .max(MAX_MESSAGE_LENGTH, `Message must be ${MAX_MESSAGE_LENGTH} characters or less.`),
});

export const chatRequestSchema = z.object({
  messages: z
    .array(chatMessageSchema)
    .min(1, "Please enter a message.")
    .max(MAX_CHAT_MESSAGES, "Conversation limit reached. Please clear chat to start fresh."),
});

export type ChatMessage = z.infer<typeof chatMessageSchema>;
export type ChatRequest = z.infer<typeof chatRequestSchema>;

export type ChatErrorCode =
  | "validation"
  | "rate_limit"
  | "quota"
  | "timeout"
  | "not_configured"
  | "forbidden_origin"
  | "unavailable";

export type ChatResponse =
  | {
      ok: true;
      reply: string;
    }
  | {
      ok: false;
      code: ChatErrorCode;
      error: string;
      retryAfterSec?: number;
    };
