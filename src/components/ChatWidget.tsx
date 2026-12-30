import { useEffect, useRef, useState } from "react";
import {
  Bot,
  MessageCircle,
  Minus,
  Phone,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { ChatMessage, ChatResponse } from "@/lib/chatbot-types";
import { useSiteSettings } from "@/lib/site-context";
import { buildWhatsappLink } from "@/lib/site-types";
import { Button } from "./ui/button";

const STORAGE_KEY = "hgc_chat_history_v1";

const QUICK_PROMPTS = [
  "uPVC window price?",
  "Aluminium rate kya hai?",
  "Free measurement visit?",
  "Contact details",
];

function createWelcomeMessage(businessName: string): ChatMessage {
  return {
    role: "assistant",
    content: `Hello! I'm the ${businessName} assistant.\nAsk me in **English**, **Hindi**, or **Hinglish** about uPVC windows, aluminium work, glass projects, pricing, or booking a free measurement visit.`,
  };
}

function loadSessionHistory(businessName: string): ChatMessage[] {
  if (typeof window === "undefined") return [createWelcomeMessage(businessName)];
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [createWelcomeMessage(businessName)];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createWelcomeMessage(businessName)];
    }
    const valid = parsed.filter(
      (item): item is ChatMessage =>
        item != null &&
        typeof item === "object" &&
        ((item as ChatMessage).role === "user" || (item as ChatMessage).role === "assistant") &&
        typeof (item as ChatMessage).content === "string" &&
        (item as ChatMessage).content.trim().length > 0,
    );
    return valid.length > 0 ? valid.slice(-20) : [createWelcomeMessage(businessName)];
  } catch {
    return [createWelcomeMessage(businessName)];
  }
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  // Pure React safe renderer: supports **bold**, https:// links, and internal /paths without dangerouslySetInnerHTML.
  const tokenRegex = /(\*\*[^*]+\*\*|https?:\/\/[^\s)]+|\/(?:products|gallery|about|pricing|contact)\b)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (/^https?:\/\//i.test(part)) {
      const cleanUrl = part.replace(/[.,;!?]+$/, "");
      const trailing = part.slice(cleanUrl.length);
      return (
        <span key={idx}>
          <a
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all underline underline-offset-2 hover:opacity-80"
          >
            {cleanUrl.includes("wa.me/") ? "Open WhatsApp" : cleanUrl}
          </a>
          {trailing}
        </span>
      );
    }
    if (/^\/(?:products|gallery|about|pricing|contact)$/.test(part)) {
      return (
        <a key={idx} href={part} className="underline underline-offset-2 hover:opacity-80">
          {part}
        </a>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function MessageText({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  return (
    <div className="space-y-1.5 break-words">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex gap-2 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-60" />
              <span>{renderInlineFormatting(bulletMatch[1]!)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
}

export function ChatWidget() {
  const site = useSiteSettings();
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [createWelcomeMessage(site.name)]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState("");
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setMessages(loadSessionHistory(site.name));
    setHydrated(true);
  }, [site.name]);

  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-20)));
    } catch {
      // Ignore storage quota or private-mode restrictions.
    }
  }, [messages, hydrated]);

  useEffect(() => {
    if (!open || minimized) return;
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
    const timer = window.setTimeout(() => inputRef.current?.focus(), 120);
    return () => window.clearTimeout(timer);
  }, [open, minimized, messages.length, loading]);

  async function sendText(rawText: string, reuseExisting = false) {
    const text = rawText.trim();
    if (!text || loading) return;

    setErrorText("");
    setLastFailedPrompt(null);

    const nextMessages: ChatMessage[] = reuseExisting
      ? messages
      : [...messages, { role: "user" as const, content: text }].slice(-20);

    if (!reuseExisting) {
      setMessages(nextMessages);
      setInput("");
    }

    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });

      let response: ChatResponse | null = null;
      try {
        response = (await res.json()) as ChatResponse;
      } catch {
        response = null;
      }

      if (!response || !response.ok) {
        const fallbackMsg =
          res.status === 404
            ? "The AI chat service endpoint (/api/chat) could not be reached. Please try again shortly or reach us on WhatsApp."
            : "Could not connect to the assistant right now. Please try again or reach us on WhatsApp.";
        setErrorText(response && !response.ok ? response.error : fallbackMsg);
        setLastFailedPrompt(text);
        return;
      }
      setMessages((prev) =>
        [...prev, { role: "assistant" as const, content: response.reply }].slice(-20),
      );
    } catch {
      setErrorText(
        "Could not connect to the assistant right now. Please try again or reach us on WhatsApp.",
      );
      setLastFailedPrompt(text);
    } finally {
      setLoading(false);
    }
  }

  function handleClear() {
    setMessages([createWelcomeMessage(site.name)]);
    setErrorText("");
    setLastFailedPrompt(null);
    setInput("");
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage restrictions.
      }
    }
  }

  const hasUserMessages = messages.some((m) => m.role === "user");
  const whatsappUrl = buildWhatsappLink(
    site.whatsapp,
    "Hi, I need help with uPVC windows, glass, or aluminium work.",
  );

  const isExpanded = open && !minimized;

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (isExpanded) {
      document.documentElement.dataset["chatOpen"] = "true";
    } else {
      delete document.documentElement.dataset["chatOpen"];
    }
    return () => {
      delete document.documentElement.dataset["chatOpen"];
    };
  }, [isExpanded]);

  return (
    <>
      {isExpanded && (
        <section
          role="dialog"
          aria-label={`${site.name} AI Assistant`}
          onKeyDown={(e) => {
            if (e.key === "Escape") setMinimized(true);
          }}
          className="fixed inset-x-3 bottom-3 z-[60] flex max-h-[82dvh] flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl sm:inset-x-auto sm:bottom-[5.25rem] sm:right-5 sm:h-[540px] sm:w-[380px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 bg-primary px-4 py-3.5 text-primary-foreground">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15">
                <Sparkles className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold">{site.name}</p>
                <p className="flex items-center gap-1.5 text-[11px] opacity-85">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  AI Assistant · EN / हिंदी / Hinglish
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {hasUserMessages && (
                <button
                  type="button"
                  onClick={handleClear}
                  title="Clear chat"
                  aria-label="Clear chat"
                  className="rounded-md p-1.5 opacity-80 transition hover:bg-primary-foreground/15 hover:opacity-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setMinimized(true)}
                title="Minimize chat"
                aria-label="Minimize chat"
                className="rounded-md p-1.5 opacity-80 transition hover:bg-primary-foreground/15 hover:opacity-100"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setMinimized(false);
                }}
                title="Close chat"
                aria-label="Close chat"
                className="rounded-md p-1.5 opacity-80 transition hover:bg-primary-foreground/15 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-secondary/35 px-4 py-4 text-sm">
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={`${msg.role}-${idx}`}
                  className={`flex gap-2 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {!isUser && (
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Bot className="h-3.5 w-3.5" />
                    </span>
                  )}
                  <div
                    className={
                      isUser
                        ? "max-w-[82%] rounded-2xl rounded-br-sm bg-primary px-3.5 py-2.5 text-primary-foreground shadow-sm"
                        : "max-w-[85%] rounded-2xl rounded-bl-sm border bg-card px-3.5 py-2.5 text-foreground shadow-sm"
                    }
                  >
                    <MessageText content={msg.content} />
                  </div>
                </div>
              );
            })}

            {!hasUserMessages && !loading && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendText(prompt)}
                    className="rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition hover:border-primary hover:text-primary"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Bot className="h-3.5 w-3.5" />
                </span>
                <div
                  className="flex items-center gap-1 rounded-2xl rounded-bl-sm border bg-card px-3.5 py-3 shadow-sm"
                  aria-label="Assistant is typing"
                >
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/70 [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/70 [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/70" />
                </div>
              </div>
            )}

            {errorText && (
              <div
                role="alert"
                className="space-y-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
              >
                <p>{errorText}</p>
                <div className="flex flex-wrap gap-2">
                  {lastFailedPrompt && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void sendText(lastFailedPrompt, true)}
                      className="h-7 border-destructive/30 bg-card px-2.5 text-xs text-foreground"
                    >
                      <RotateCcw className="h-3 w-3" /> Retry
                    </Button>
                  )}
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground hover:opacity-90"
                  >
                    <MessageCircle className="h-3 w-3" /> WhatsApp
                  </a>
                  <a
                    href={`tel:${site.phone.replace(/\s/g, "")}`}
                    className="inline-flex h-7 items-center gap-1 rounded-md border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-accent"
                  >
                    <Phone className="h-3 w-3" /> Call
                  </a>
                </div>
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendText(input);
            }}
            className="border-t bg-card p-3"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                maxLength={1000}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void sendText(input);
                  }
                }}
                placeholder="Ask about uPVC, glass, aluminium..."
                aria-label="Type your message"
                className="max-h-24 min-h-[42px] flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
              <Button
                type="submit"
                size="icon"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="h-[42px] w-[42px] shrink-0 rounded-xl"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <p className="mt-1.5 text-center text-[10px] text-muted-foreground">
              AI answers are estimates — final quote confirmed on free measurement visit.
            </p>
          </form>
        </section>
      )}

      {/* Floating launcher */}
      <button
        type="button"
        onClick={() => {
          if (open && minimized) {
            setMinimized(false);
          } else {
            setOpen((prev) => !prev);
            setMinimized(false);
          }
        }}
        aria-label={isExpanded ? "Close AI assistant" : "Open AI assistant"}
        aria-expanded={isExpanded}
        className={`fixed bottom-5 right-5 z-50 flex h-14 items-center gap-2 rounded-full bg-primary text-primary-foreground shadow-soft transition-all hover:scale-105 ${
          isExpanded ? "w-14 justify-center px-0" : "px-4"
        }`}
      >
        <span className="relative flex items-center justify-center">
          {isExpanded ? <X className="h-6 w-6" /> : <Bot className="h-6 w-6" />}
          {minimized && hasUserMessages && (
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-primary" />
          )}
        </span>
        {!isExpanded && <span className="text-sm font-semibold">Ask AI</span>}
      </button>
    </>
  );
}
