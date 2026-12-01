import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

export type ChatTurn = { role: "user" | "assistant"; text: string; at: string };

export type ChatConversation = {
  id: string;
  startedAt: string;
  updatedAt: string;
  page: string;
  messages: ChatTurn[];
};

const dataDir = path.join(process.cwd(), "data");
const conversationsPath = path.join(dataDir, "chat-conversations.json");
const MAX_CONVERSATIONS = 500;
const MAX_TURNS = 80;
const MAX_TEXT = 4000;

// Writes are queued so two replies finishing at once cannot overwrite each other.
let queue: Promise<unknown> = Promise.resolve();
function serialize<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

async function readAll(): Promise<ChatConversation[]> {
  try {
    const parsed = JSON.parse(await readFile(conversationsPath, "utf8"));
    return Array.isArray(parsed) ? (parsed as ChatConversation[]) : [];
  } catch {
    return [];
  }
}

async function writeAll(conversations: ChatConversation[]) {
  await mkdir(dataDir, { recursive: true });
  const temp = `${conversationsPath}.tmp`;
  await writeFile(temp, JSON.stringify(conversations, null, 2), "utf8");
  await rename(temp, conversationsPath);
}

export function isValidConversationId(id: unknown): id is string {
  return typeof id === "string" && /^[a-zA-Z0-9-]{8,64}$/.test(id);
}

export function appendChatTurns(id: string, page: string, turns: { role: ChatTurn["role"]; text: string }[]) {
  return serialize(async () => {
    const now = new Date().toISOString();
    const conversations = await readAll();
    let conversation = conversations.find((item) => item.id === id);
    if (!conversation) {
      conversation = { id, startedAt: now, updatedAt: now, page: page.slice(0, 200), messages: [] };
      conversations.unshift(conversation);
    }
    conversation.messages.push(...turns.map((turn) => ({ role: turn.role, text: turn.text.slice(0, MAX_TEXT), at: now })));
    conversation.messages = conversation.messages.slice(-MAX_TURNS);
    conversation.updatedAt = now;
    conversations.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    await writeAll(conversations.slice(0, MAX_CONVERSATIONS));
  });
}

export async function getChatConversations() {
  return readAll();
}

export function deleteChatConversations(id?: string) {
  return serialize(async () => {
    const conversations = await readAll();
    await writeAll(id ? conversations.filter((item) => item.id !== id) : []);
  });
}
