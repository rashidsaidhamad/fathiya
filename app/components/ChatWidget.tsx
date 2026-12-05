"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FaCommentDots, FaPaperPlane, FaPlus, FaTimes, FaWhatsapp } from "react-icons/fa";
import { toWhatsAppHref } from "../../lib/contactLinks";

type ChatMessage = { role: "user" | "assistant"; text: string };

type ChatWidgetProps = {
  name: string;
  saveHistory: boolean;
  greeting: string;
  logoUrl: string;
  whatsapp: string;
  whatsappMessage: string;
};

const STORAGE_KEY = "archipelago:chat";
const ID_KEY = "archipelago:chat-id";

function conversationId() {
  try {
    const existing = window.sessionStorage.getItem(ID_KEY);
    if (existing) return existing;
    const created = window.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    window.sessionStorage.setItem(ID_KEY, created);
    return created;
  } catch {
    return undefined;
  }
}
const SUGGESTIONS = ["Show me villas for sale", "Apartments under $300,000", "How can foreigners buy land?", "Talk to an agent"];

function loadSaved(): ChatMessage[] {
  try {
    const parsed = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string").slice(-30) : [];
  } catch {
    return [];
  }
}

function safeHref(href: string) {
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (/^https?:\/\//i.test(href) || /^(mailto|tel):/i.test(href)) return href;
  return null;
}

// Renders **bold** and [links](/path) without ever injecting HTML.
function renderInline(text: string, keyPrefix: string) {
  const nodes: React.ReactNode[] = [];
  const pattern = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    if (match[1]) {
      nodes.push(<strong key={`${keyPrefix}-b${i}`}>{match[1]}</strong>);
    } else {
      const href = safeHref(match[3]);
      if (!href) {
        nodes.push(match[2]);
      } else if (href.startsWith("/")) {
        nodes.push(
          <Link key={`${keyPrefix}-l${i}`} href={href}>
            {match[2]}
          </Link>,
        );
      } else {
        nodes.push(
          <a key={`${keyPrefix}-l${i}`} href={href} target="_blank" rel="noreferrer">
            {match[2]}
          </a>,
        );
      }
    }
    last = pattern.lastIndex;
    i += 1;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function MessageBody({ text }: { text: string }) {
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  const flushList = (key: string) => {
    if (list.length === 0) return;
    blocks.push(
      <ul key={key}>
        {list.map((item, i) => (
          <li key={i}>{renderInline(item, `${key}-${i}`)}</li>
        ))}
      </ul>,
    );
    list = [];
  };
  text.split("\n").forEach((line, index) => {
    const bullet = line.match(/^\s*(?:[-*•]|\d+\.)\s+(.*)$/);
    if (bullet) {
      list.push(bullet[1]);
      return;
    }
    flushList(`list-${index}`);
    if (line.trim()) blocks.push(<p key={`p-${index}`}>{renderInline(line, `p-${index}`)}</p>);
  });
  flushList("list-end");
  return <>{blocks.map((block, i) => <Fragment key={i}>{block}</Fragment>)}</>;
}

export default function ChatWidget({ name, saveHistory, greeting, logoUrl, whatsapp, whatsappMessage }: ChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const restored = useRef(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const whatsappHref = toWhatsAppHref(whatsapp, whatsappMessage);

  function openChat() {
    if (!restored.current) {
      restored.current = true;
      setMessages(loadSaved());
    }
    setOpen(true);
  }

  useEffect(() => {
    if (!restored.current) return;
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // Storage may be unavailable; the chat still works for this page.
    }
  }, [messages]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 150);
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Clears the visible chat and starts a fresh conversation (also a new entry in the admin history).
  function startNewChat() {
    if (busy) return;
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
      window.sessionStorage.removeItem(ID_KEY);
    } catch {
      // Storage may be unavailable; clearing the screen is enough.
    }
    setMessages([]);
    setInput("");
    inputRef.current?.focus();
  }

  async function send(text: string) {
    const question = text.trim();
    if (!question || busy) return;
    if (/^talk to an agent$/i.test(question)) {
      setMessages((prev) => [
        ...prev,
        { role: "user", text: question },
        { role: "assistant", text: `Of course! You can reach our team directly on [WhatsApp](${whatsappHref}), or send a message through the [contact page](/contact).` },
      ]);
      return;
    }

    const history: ChatMessage[] = [...messages, { role: "user", text: question }];
    setMessages([...history, { role: "assistant", text: "" }]);
    setInput("");
    setBusy(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-16), conversationId: conversationId(), page: window.location.pathname }),
      });
      if (!response.body) throw new Error("No response");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let reply = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        const current = reply;
        setMessages((prev) => [...prev.slice(0, -1), { role: "assistant", text: current }]);
      }
      if (!response.ok && !reply.trim()) throw new Error("Request failed");
    } catch {
      setMessages((prev) => [
        ...prev.slice(0, -1),
        { role: "assistant", text: `Sorry, something went wrong. Please try again, or contact our team on [WhatsApp](${whatsappHref}).` },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={`floating-contact-button floating-chat${open ? " is-open" : ""}`}
        onClick={() => (open ? setOpen(false) : openChat())}
        aria-label={open ? "Close chat" : `Chat with ${name}`}
        aria-expanded={open}
        aria-controls="chat-panel"
        title={open ? "Close chat" : "Ask our assistant"}
      >
        {open ? <FaTimes size={22} aria-hidden="true" /> : <FaCommentDots size={26} aria-hidden="true" />}
      </button>

      {open ? (
        <section id="chat-panel" className="chat" role="dialog" aria-label={name}>
          <header className="chat__head">
            <span className="chat__logo" style={{ backgroundImage: `url('${logoUrl}')` }} aria-hidden="true" />
            <span className="chat__title">
              <strong>{name}</strong>
              <small>
                <span className="chat__dot" aria-hidden="true" /> Online · AI assistant
              </small>
            </span>
            {messages.length > 0 ? (
              <button type="button" className="chat__new" onClick={startNewChat} disabled={busy} title="Start a new chat">
                <FaPlus size={11} aria-hidden="true" /> New chat
              </button>
            ) : null}
            <button type="button" className="chat__close" onClick={() => setOpen(false)} aria-label="Close chat">
              <FaTimes size={15} aria-hidden="true" />
            </button>
          </header>

          <div className="chat__list" ref={listRef} aria-live="polite">
            <div className="chat__msg chat__msg--assistant">
              <MessageBody text={greeting} />
            </div>
            {messages.map((message, index) => (
              <div key={index} className={`chat__msg chat__msg--${message.role}`}>
                {message.text ? (
                  message.role === "assistant" ? <MessageBody text={message.text} /> : <p>{message.text}</p>
                ) : (
                  <span className="chat__typing" aria-label="Assistant is typing">
                    <span />
                    <span />
                    <span />
                  </span>
                )}
              </div>
            ))}
            {messages.length === 0 ? (
              <div className="chat__suggest">
                {SUGGESTIONS.map((suggestion) => (
                  <button key={suggestion} type="button" onClick={() => send(suggestion)}>
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <form
            className="chat__form"
            onSubmit={(event) => {
              event.preventDefault();
              void send(input);
            }}
          >
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value.slice(0, 1200))}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send(input);
                }
              }}
              placeholder="Ask about a property…"
              rows={1}
              aria-label="Your message"
            />
            <button type="submit" disabled={busy || !input.trim()} aria-label="Send message">
              <FaPaperPlane size={15} aria-hidden="true" />
            </button>
          </form>
          <footer className="chat__foot">
            <span>{saveHistory ? "AI assistant · chats are saved to improve our service" : "AI assistant · answers may contain mistakes"}</span>
            <a href={whatsappHref} target="_blank" rel="noreferrer">
              <FaWhatsapp size={12} aria-hidden="true" /> Talk to a person
            </a>
          </footer>
        </section>
      ) : null}
    </>
  );
}
