import { createServerFn } from "@tanstack/react-start";
import { chatRequestSchema, type ChatResponse } from "./chatbot-types";

export const sendChatMessage = createServerFn({ method: "POST" })
  .validator((input: unknown) => chatRequestSchema.parse(input))
  .handler(async ({ data }): Promise<ChatResponse> => {
    const { handleChatRequest } = await import("./chatbot.server");
    return handleChatRequest(data);
  });
