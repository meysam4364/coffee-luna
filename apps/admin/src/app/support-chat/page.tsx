"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

type Message = {
  id: number;
  sender: string;
  source?: string;
  text: string;
  createdAt: string;
};

type Conversation = {
  id: number;
  visitorName: string;
  visitorPhone: string;
  status: string;
  lastMessageAt: string;
  createdAt: string;
  messages: {
    text: string;
    sender: string;
    createdAt: string;
  }[];
};

export default function SupportChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    try {
      const result = await api.get("/support-chat/admin/conversations");
const payload = result as {
  data?: Conversation[];
} | Conversation[];

const rows: Conversation[] = Array.isArray(payload)
  ? payload
  : Array.isArray(payload.data)
    ? payload.data
    : [];

      setConversations(rows);
      setSelectedId((current) => {
        if (current !== null && rows.some((item: Conversation) => item.id === current)) {
          return current;
        }
        return rows.length ? rows[0].id : null;
      });
      setError("");
    } catch {
      setError("دریافت فهرست گفت‌وگوها ناموفق بود. ورود به پنل و اتصال API را بررسی کنید.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMessages = useCallback(async (conversationId: number, initial = false) => {
    try {
      const afterId = initial ? 0 : messagesRef.current.reduce(
        (max, item) => Math.max(max, item.id),
        0,
      );

      const result = await api.get(
        `/support-chat/admin/conversations/${conversationId}/messages?afterId=${afterId}`,
      );
    const payload = result as {
  data?: { messages?: Message[] };
  messages?: Message[];
};

const messageList = payload.data?.messages ?? payload.messages ?? [];
const incoming: Message[] = Array.isArray(messageList) ? messageList : [];

      if (initial) {
        setMessages(incoming);
        messagesRef.current = incoming;
      } else if (incoming.length) {
        setMessages((current) => {
          const merged = [...current, ...incoming];
          messagesRef.current = merged;
          return merged;
        });
      }
    } catch {
      setError("دریافت پیام‌ها ناموفق بود.");
    }
  }, []);

  const messagesRef = useRef<Message[]>([]);

  useEffect(() => {
    void loadConversations();
    const timer = window.setInterval(() => void loadConversations(), 5000);
    return () => window.clearInterval(timer);
  }, [loadConversations]);

  useEffect(() => {
    if (selectedId === null) {
      setMessages([]);
      messagesRef.current = [];
      return;
    }

    setMessages([]);
    messagesRef.current = [];
    void loadMessages(selectedId, true);

    const timer = window.setInterval(() => {
      void loadMessages(selectedId);
    }, 3000);

    return () => window.clearInterval(timer);
  }, [selectedId, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  async function sendReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const messageText = text.trim();

    if (!messageText || selectedId === null || sending) return;

    setSending(true);
    setError("");

    try {
      await api.post(`/support-chat/admin/conversations/${selectedId}/messages`, {
        text: messageText,
      });
      setText("");
      await loadMessages(selectedId);
      await loadConversations();
    } catch {
      setError("ارسال پاسخ ناموفق بود. وضعیت گفت‌وگو و اتصال API را بررسی کنید.");
    } finally {
      setSending(false);
    }
  }

  const selected = conversations.find((item) => item.id === selectedId);

  return (
    <main dir="rtl" className="mx-auto max-w-7xl p-4 md:p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">پشتیبانی آنلاین</h1>
        <p className="mt-2 text-sm text-gray-500">
          گفت‌وگوهای مشتریان فروشگاه و پاسخ‌گویی مستقیم
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid min-h-[620px] grid-cols-1 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm md:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="border-b border-gray-200 md:border-b-0 md:border-l">
          <div className="border-b border-gray-200 p-4">
            <h2 className="font-semibold text-gray-800">گفت‌وگوها</h2>
            <p className="mt-1 text-xs text-gray-500">
              {conversations.length} گفت‌وگو
            </p>
          </div>

          <div className="max-h-[620px] overflow-y-auto">
            {loading ? (
              <p className="p-4 text-sm text-gray-500">در حال دریافت...</p>
            ) : conversations.length === 0 ? (
              <p className="p-4 text-sm text-gray-500">هنوز گفت‌وگویی ثبت نشده است.</p>
            ) : (
              conversations.map((conversation) => {
                const active = selectedId === conversation.id;
                const last = conversation.messages?.[0];

                return (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => setSelectedId(conversation.id)}
                    className={`block w-full border-b border-gray-100 p-4 text-right transition hover:bg-gray-50 ${
                      active ? "bg-blue-50" : "bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-gray-900">
                        {conversation.visitorName}
                      </span>
                      <span className={`rounded-full px-2 py-1 text-xs ${
                        conversation.status === "OPEN"
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}>
                        {conversation.status === "OPEN" ? "باز" : "بسته"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-500">{conversation.visitorPhone}</p>
                    <p className="mt-2 truncate text-sm text-gray-600">
                      {last?.text ?? "هنوز پیامی ثبت نشده"}
                    </p>
                    <p className="mt-2 text-xs text-gray-400">
                      {new Date(conversation.lastMessageAt).toLocaleString("fa-IR")}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className="flex min-h-[520px] min-w-0 flex-col">
          {selected ? (
            <>
              <header className="border-b border-gray-200 p-4">
                <h2 className="font-semibold text-gray-900">{selected.visitorName}</h2>
                <p className="mt-1 text-sm text-gray-500">{selected.visitorPhone}</p>
              </header>

              <div className="flex-1 space-y-3 overflow-y-auto bg-gray-50 p-4">
                {messages.length === 0 ? (
                  <p className="py-8 text-center text-sm text-gray-500">
                    هنوز پیامی در این گفت‌وگو نیست.
                  </p>
                ) : (
                  messages.map((message) => {
                    const fromVisitor = message.sender === "VISITOR";

                    return (
                      <div
                        key={message.id}
                        className={`flex ${fromVisitor ? "justify-start" : "justify-end"}`}
                      >
                        <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                          fromVisitor
                            ? "rounded-tr-sm bg-white text-gray-800 shadow-sm"
                            : "rounded-tl-sm bg-blue-600 text-white"
                        }`}>
                          <p className="whitespace-pre-wrap break-words text-sm">{message.text}</p>
                          <p className={`mt-2 text-[10px] ${
                            fromVisitor ? "text-gray-400" : "text-blue-100"
                          }`}>
                            {fromVisitor ? "مشتری" : message.source === "BALE" ? "بله / پشتیبانی" : "پشتیبانی"}
                            {" · "}
                            {new Date(message.createdAt).toLocaleTimeString("fa-IR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={sendReply} className="flex gap-2 border-t border-gray-200 bg-white p-3">
                <textarea
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder={selected.status === "OPEN" ? "پاسخ خود را بنویسید..." : "این گفت‌وگو بسته است"}
                  disabled={selected.status !== "OPEN" || sending}
                  maxLength={3000}
                  rows={2}
                  className="min-w-0 flex-1 resize-y rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500 disabled:bg-gray-100"
                />
                <button
                  type="submit"
                  disabled={selected.status !== "OPEN" || sending || !text.trim()}
                  className="self-end rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sending ? "در حال ارسال..." : "ارسال"}
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-gray-500">
              یک گفت‌وگو را از فهرست انتخاب کنید.
            </div>
          )}
        </section>
      </div>
    </main>
  );
}