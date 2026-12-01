import { GoogleGenAI, ThinkingLevel, type Content } from "@google/genai";
import { NextResponse, type NextRequest } from "next/server";
import { getSiteContent } from "../../../lib/contentStore";
import { buildChatbotInstruction } from "../../../lib/chatbotPrompt";
import { isAdminRequest } from "../../../lib/adminAuth";
import { appendChatTurns, isValidConversationId } from "../../../lib/chatStore";

const MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
// Used in order when the main model is overloaded or rate limited.
const FALLBACK_MODELS = (process.env.GEMINI_FALLBACK_MODELS ?? "gemini-3.5-flash,gemini-3.7-flash")
  .split(",")
  .map((name) => name.trim())
  .filter((name) => name && name !== MODEL);
const RETRYABLE_STATUS = new Set([408, 429, 500, 503, 504]);
const REQUEST_TIMEOUT_MS = 15000;
const MAX_HISTORY = 16;
const MAX_MESSAGE_CHARS = 1200;
const RATE_LIMIT = { windowMs: 10 * 60 * 1000, max: 25 };

// Simple per-visitor limit so the API key cannot be used to run up a bill.
const requestLog = new Map<string, number[]>();

function rateLimited(key: string) {
  const now = Date.now();
  const recent = (requestLog.get(key) ?? []).filter((time) => now - time < RATE_LIMIT.windowMs);
  if (recent.length >= RATE_LIMIT.max) {
    requestLog.set(key, recent);
    return true;
  }
  recent.push(now);
  requestLog.set(key, recent);
  if (requestLog.size > 5000) {
    for (const [ip, times] of requestLog) {
      if (times.every((time) => now - time >= RATE_LIMIT.windowMs)) requestLog.delete(ip);
    }
  }
  return false;
}

type IncomingMessage = { role: "user" | "assistant"; text: string };

function parseMessages(body: unknown): IncomingMessage[] | null {
  const raw = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const messages = raw
    .filter((m): m is IncomingMessage => Boolean(m) && typeof m === "object" && ((m as IncomingMessage).role === "user" || (m as IncomingMessage).role === "assistant") && typeof (m as IncomingMessage).text === "string")
    .map((m) => ({ role: m.role, text: m.text.trim().slice(0, MAX_MESSAGE_CHARS) }))
    .filter((m) => m.text.length > 0)
    .slice(-MAX_HISTORY);
  if (messages.length === 0 || messages[messages.length - 1].role !== "user") return null;
  // Gemini expects the conversation to start with a user turn.
  while (messages.length > 0 && messages[0].role !== "user") messages.shift();
  return messages;
}

function plainReply(text: string, status = 200) {
  return new Response(text, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const content = await getSiteContent();
  if (content.chatbot && content.chatbot.enabled === false) {
    return NextResponse.json({ error: "The chat assistant is turned off." }, { status: 403 });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return plainReply(
      `Sorry, the chat assistant is not set up yet. Please contact our team on WhatsApp (${content.contactActions.whatsapp}) or by phone (${content.contactActions.phone}), or use the [contact page](/contact).`,
    );
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  if (rateLimited(ip)) {
    return plainReply("You have sent a lot of messages in a short time. Please wait a few minutes, or reach our team directly on WhatsApp.", 429);
  }

  const body = await request.json().catch(() => null);
  const messages = parseMessages(body);
  if (!messages) {
    return NextResponse.json({ error: "Invalid message." }, { status: 400 });
  }

  const conversationId = (body as { conversationId?: unknown })?.conversationId;
  const page = typeof (body as { page?: unknown })?.page === "string" ? ((body as { page: string }).page) : "";
  const saveHistory = content.chatbot?.saveHistory !== false && isValidConversationId(conversationId);
  const question = messages[messages.length - 1].text;

  const contents: Content[] = messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.text }] }));
  // We retry across models ourselves, so the SDK should fail fast instead of retrying for minutes.
  const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: REQUEST_TIMEOUT_MS, retryOptions: { attempts: 1 } } });

  const systemInstruction = buildChatbotInstruction(content);
  let reply = "";
  let lastError: unknown = null;
  // Try the main model, then each fallback, when Google reports it is busy, over quota or slow.
  // The full answer is collected first so a model failing halfway can still be replaced by the next one.
  const attempts = [MODEL, ...FALLBACK_MODELS];
  for (let i = 0; i < attempts.length && !reply; i += 1) {
    try {
      const response = await ai.models.generateContent({
        model: attempts[i],
        contents,
        config: {
          systemInstruction,
          maxOutputTokens: 1024,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      reply = response.text?.trim() ?? "";
      if (!reply) lastError = new Error(`Empty reply from ${attempts[i]}`);
    } catch (error) {
      lastError = error;
      const status = (error as { status?: number }).status;
      const timedOut = error instanceof Error && /abort|timeout/i.test(`${error.name} ${error.message}`);
      if (!timedOut && (!status || !RETRYABLE_STATUS.has(status))) break;
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }

  if (!reply) {
    console.error("Chat request failed", lastError);
    return plainReply("Sorry, I could not answer right now. Please try again in a moment, or contact our team on WhatsApp.", 502);
  }

  if (saveHistory) {
    appendChatTurns(conversationId as string, page, [
      { role: "user", text: question },
      { role: "assistant", text: reply },
    ]).catch((error) => console.error("Could not save chat conversation", error));
  }

  return plainReply(reply);
}

// Lets the admin panel show whether the Gemini key is configured, without exposing it.
export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ configured: Boolean(process.env.GEMINI_API_KEY?.trim()), model: MODEL });
}
