# Gemini AI Chatbot — Setup & Deployment Guide

This website uses a **server-side** Google Gemini chatbot built with the official `@google/genai` SDK and a portable HTTP API route:

`Browser ChatWidget` → `POST /api/chat` (`src/routes/api/chat.ts`) → `src/lib/chatbot.server.ts` (rate limit, validation, timeout, origin check) → **Google Gemini API** → JSON response.

You can check whether the server sees `GEMINI_API_KEY` at any time by opening `GET /api/chat` (returns `{ "ok": true, "configured": true|false, "model": "..." }` — never exposes the key).

The API key is **never** bundled into frontend JavaScript and must **never** use a `VITE_`, `NEXT_PUBLIC_`, or `REACT_APP_` prefix.

---

## 0. Vercel Troubleshooting Checklist (Why It Might Fail After Deploy)

If the chatbot works locally in dev but fails on Vercel:
1. **Add `GEMINI_API_KEY` in Vercel:** `.env.local` is gitignored and never pushed to GitHub. Go to **Vercel Dashboard → Your Project → Settings → Environment Variables**, add `GEMINI_API_KEY` (and optional `GEMINI_MODEL=gemini-3.5-flash-lite`) for **Production** (and Preview), then click **Redeploy**.
2. **Verify health endpoint:** Open `https://<your-vercel-domain>/api/chat` in your browser.
   - `"configured": false` → `GEMINI_API_KEY` is missing or spelled wrong in Vercel (redeploy after adding!).
   - `"configured": true` → the key is loaded on the server; check Vercel **Logs** for any Gemini quota (`429`) or invalid key (`401`/`403`) status.
3. **No Supabase env vars required:** `src/start.ts` now guards Supabase middleware so deploying without `VITE_SUPABASE_*` no longer blocks browser RPC calls.

---

## 1. Security Notice (Rotate Your Key If Shared)

If a real `GEMINI_API_KEY` was ever pasted into chat, screenshots, or public repositories, rotate it immediately in **Google AI Studio** (`https://aistudio.google.com/apikey`), delete the old key, and save the new key only in `.env.local` (local dev) and your hosting provider's encrypted Environment Variables.

---

## 2. Environment Variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | **Yes** | — | Server-only Google Gemini API key. |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Gemini model ID used by the backend. |
| `ALLOWED_ORIGINS` | No | Same-origin only | Comma-separated extra origins if your frontend and API use different domains (e.g. `https://example.com,https://www.example.com`). |

Copy `.env.example` to `.env.local` for local development. Both `.env` and `.env.local` are ignored by `.gitignore`.

---

## 3. Platform-by-Platform Deployment

This app runs on **TanStack Start + Nitro**, so the server function executes natively on server-capable platforms:

- **Lovable / Lovable Cloud:** Project Settings → Secrets / Environment Variables → add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`), then republish.
- **Vercel:** Project → Settings → Environment Variables → add `GEMINI_API_KEY` for Production/Preview/Development → Redeploy.
- **Netlify:** Site configuration → Environment variables → add `GEMINI_API_KEY` → Trigger deploy.
- **Render:** Service → Environment → Add Environment Variable `GEMINI_API_KEY` → Save & Deploy.
- **Cloudflare (Workers / Pages):** Add via `wrangler secret put GEMINI_API_KEY` (or Dashboard → Settings → Variables and Secrets → Encrypt). Keep Node compatibility enabled or use the Edge Function fallback below if deploying static-only.
- **VPS / Custom Node.js Hosting:** Set `GEMINI_API_KEY` in systemd, PM2 ecosystem config, Docker env (`-e GEMINI_API_KEY=...`), or host `.env` (outside public web root), then run `npm run build` and start the Nitro server output.
- **Bolt AI / Static-only hosting (no Node/SSR runtime):** Deploy the backend logic as a **Supabase Edge Function** (`supabase/functions/chat/index.ts`) reading `Deno.env.get("GEMINI_API_KEY")`, set the secret via `supabase secrets set GEMINI_API_KEY=...`, enable CORS only for your production domain, and point `ChatWidget` to that function URL.

---

## 4. Billing & Quotas

- Free-tier Gemini keys have strict RPM/RPD limits. If traffic grows or you receive `"temporarily busy due to usage limits"` errors, enable billing in **Google AI Studio / Google Cloud Console** for the project tied to your API key.
- Never promise unlimited chat usage — quotas, billing, connectivity, and provider availability can temporarily affect replies.

---

## 5. Updating Business Knowledge

The chatbot automatically reads live values updated in **`/admin` → Site & Pricing** (business name, city, phone, WhatsApp, email, YouTube, Instagram, Facebook, uPVC rate, Aluminium rate).

To update product descriptions, policies, working hours, street address, or warranty details, edit:
- [src/lib/chatbot-knowledge.server.ts](src/lib/chatbot-knowledge.server.ts)

After saving changes, redeploy (or hot-reload locally).

---

## 6. Post-Deployment Testing Checklist

1. **Business facts:** Ask *"What is the uPVC and aluminium window rate per sq ft?"* — verify it matches `/pricing` and `/admin`.
2. **Unavailable info guard:** Ask *"What are your shop hours and warranty?"* — verify it does NOT invent details and guides you to phone/WhatsApp.
3. **Multilingual:** Ask questions in **English**, **Hindi (हिंदी)**, and **Hinglish**.
4. **Context:** Send *"I need 2 uPVC windows 4ft × 5ft"*, then follow up *"What about aluminium for the same size?"*.
5. **Security:** Open DevTools → Sources / Network → confirm `GEMINI_API_KEY` never appears anywhere in JS bundles or responses.
6. **Mobile:** Test opening, minimizing, sending, and closing the chat drawer on a ~375px viewport.
7. **Error handling:** Temporarily unset `GEMINI_API_KEY` or disconnect network → verify a polite fallback message appears with Retry, WhatsApp, and Call buttons.
8. **Redeploy / Refresh:** Refresh the browser and verify session history persists cleanly (in `sessionStorage`, with zero secrets stored).
