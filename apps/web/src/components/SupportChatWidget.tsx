"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { usePathname } from "next/navigation";

type Message = {
  id: number;
  sender: string;
  text: string;
  createdAt: string;
};

type Conversation = {
  publicToken: string;
  visitorName: string;
  status: string;
};

type MessagesResponse = {
  status: string;
  messages: Message[];
};

const STORAGE_KEY = "atlas-support-chat-token";

export default function SupportChatWidget() {
    const pathname = usePathname();
  const isCustomerPanel =
    pathname === "/panel" || pathname.startsWith("/panel/");
  const [isOpen, setIsOpen] = useState(false);
  const [token, setToken] = useState("");
  const [visitorName, setVisitorName] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [messageText, setMessageText] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [conversationStatus, setConversationStatus] = useState("OPEN");

  const bottomRef = useRef<HTMLDivElement>(null);
  const lastIdRef = useRef(0);

  useEffect(() => {
    try {
      const savedToken = sessionStorage.getItem(STORAGE_KEY);
      if (savedToken) {
        setToken(savedToken);
        setStarted(true);
      }
    } catch {
      // Storage may be unavailable in restricted browser contexts.
    }
  }, []);

  const loadMessages = useCallback(async () => {
    if (!token) return;

    try {
      const result = await api.get<MessagesResponse>(
        `/support-chat/conversations/${encodeURIComponent(token)}/messages?afterId=${lastIdRef.current}`,
        { cache: "no-store" },
      );

      setConversationStatus(result.status);

      if (result.messages.length > 0) {
        setMessages((current) => {
          const knownIds = new Set(current.map((message) => message.id));
          const fresh = result.messages.filter(
            (message) => !knownIds.has(message.id),
          );

          return [...current, ...fresh].sort((a, b) => a.id - b.id);
        });

        lastIdRef.current = Math.max(
          lastIdRef.current,
          ...result.messages.map((message) => message.id),
        );
      }
    } catch {
      // A temporary network error should not close the chat.
    }
  }, [token]);

  useEffect(() => {
    if (isCustomerPanel || !started || !token) return;

    void loadMessages();

    const timer = window.setInterval(() => {
      void loadMessages();
    }, 4000);

    return () => window.clearInterval(timer);
  }, [isCustomerPanel, started, token, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  async function startConversation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const conversation = await api.post<Conversation>(
        "/support-chat/conversations",
        {
          visitorName: visitorName.trim(),
          visitorPhone: visitorPhone.trim(),
        },
        { cache: "no-store" },
      );

      sessionStorage.setItem(STORAGE_KEY, conversation.publicToken);
      setToken(conversation.publicToken);
      setVisitorName(conversation.visitorName);
      setStarted(true);
      setMessages([]);
      lastIdRef.current = 0;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "شروع گفت‌وگو انجام نشد. دوباره تلاش کنید.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const text = messageText.trim();
    if (!text || !token || sending || conversationStatus !== "OPEN") return;

    setError("");
    setSending(true);

    try {
      const message = await api.post<Message>(
        `/support-chat/conversations/${encodeURIComponent(token)}/messages`,
        { text },
        { cache: "no-store" },
      );

      setMessages((current) =>
        current.some((item) => item.id === message.id)
          ? current
          : [...current, message].sort((a, b) => a.id - b.id),
      );

      lastIdRef.current = Math.max(lastIdRef.current, message.id);
      setMessageText("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "ارسال پیام انجام نشد. دوباره تلاش کنید.",
      );
    } finally {
      setSending(false);
    }
  }

  function newConversation() {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }

    setToken("");
    setStarted(false);
    setMessages([]);
    setMessageText("");
    setVisitorName("");
    setVisitorPhone("");
    setConversationStatus("OPEN");
    setError("");
    lastIdRef.current = 0;
  }
  if (isCustomerPanel) return null;



return (
  <div
    dir="rtl"
    className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-3 z-[100] md:bottom-6 md:right-6"
  >
    {isOpen && (
      <section
        aria-label="گفت‌وگوی پشتیبانی آنلاین"
        className="support-window-enter mb-3 flex h-[min(480px,calc(100dvh-120px))] w-[min(340px,calc(100vw-24px))] flex-col overflow-hidden rounded-[22px] border border-[color-mix(in_srgb,var(--dk-primary)_20%,white)] bg-white shadow-[0_15px_50px_color-mix(in_srgb,var(--dk-primary)_20%,transparent)]"
      >
        {/* Header */}
        <header className="relative flex items-center justify-between overflow-hidden support-chat-header-gradient px-4 py-3 text-white">
          <div className="pointer-events-none absolute -left-8 -top-12 h-28 w-28 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -bottom-14 right-20 h-24 w-24 rounded-full bg-white/10" />

          <div className="relative z-10 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-white/20 text-xl shadow-inner backdrop-blur-sm">
              ♡
            </div>

            <div>
              <h2 className="text-sm font-extrabold tracking-tight">
                پشتیبانی آنلاین
              </h2>

              <div className="mt-1 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-green-300 shadow-[0_0_8px_rgba(134,239,172,0.8)]" />

                <p className="text-[10px] text-white/90">
                  {started
                    ? "گفت‌وگو با پشتیبانی فروشگاه"
                    : "در خدمت شما هستیم"}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="بستن پنجره"
            className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-xl text-white transition hover:rotate-90 hover:bg-white/25"
          >
            ×
          </button>
        </header>

        {!started ? (
          /* Start conversation */
          <form
            onSubmit={startConversation}
            className="flex flex-1 flex-col justify-center gap-3 overflow-y-auto bg-gradient-to-b from-[color-mix(in_srgb,var(--dk-primary)_4%,white)] to-white p-4"
          >
            <div className="text-center">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--dk-primary)_10%,white)] text-2xl text-[var(--dk-primary)] shadow-sm">
                ♡
              </div>

              <h3 className="text-base font-extrabold text-gray-800">
                سلام! خوش اومدید
              </h3>

              <p className="mt-1 text-xs leading-6 text-gray-500">
                برای ارتباط با کارشناسان پشتیبانی، اطلاعات خود را وارد کنید.
              </p>
            </div>

            <label className="grid gap-1.5 text-xs font-semibold text-gray-700">
              نام و نام خانوادگی

              <input
                required
                minLength={2}
                maxLength={100}
                value={visitorName}
                onChange={(event) =>
                  setVisitorName(event.target.value)
                }
                placeholder="نام شما"
                autoComplete="name"
                className="rounded-xl border border-[var(--dk-border)] bg-white px-3 py-2.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-[var(--dk-primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--dk-primary)_15%,white)]"
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-gray-700">
              شماره موبایل

              <input
                required
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={visitorPhone}
                onChange={(event) =>
                  setVisitorPhone(event.target.value)
                }
                placeholder="مثلاً 09123456789"
                className="rounded-xl border border-[var(--dk-border)] bg-white px-3 py-2.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-[var(--dk-primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--dk-primary)_15%,white)]"
              />
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-[color-mix(in_srgb,var(--dk-error)_20%,white)] bg-[color-mix(in_srgb,var(--dk-error)_6%,white)] p-2 text-xs leading-5 text-[var(--dk-error)]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-[var(--dk-primary)] px-3 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "در حال اتصال..." : "شروع گفت‌وگو"}
            </button>

            <p className="text-center text-[10px] text-gray-400">
              اطلاعات شما نزد فروشگاه محفوظ خواهد بود.
            </p>
          </form>
        ) : (
          <>
            {/* Messages */}
            <div
              aria-live="polite"
              className="flex-1 space-y-3 overflow-y-auto bg-gradient-to-b from-[color-mix(in_srgb,var(--dk-primary)_4%,white)] to-[color-mix(in_srgb,var(--dk-primary)_7%,white)] p-3"
            >
              <div className="rounded-xl rounded-tr-md border border-[var(--dk-border)] bg-white p-3 text-xs leading-6 text-gray-600 shadow-sm">
                <div className="mb-1.5 flex items-center gap-2 font-bold text-[var(--dk-primary)]">
                  <span className="text-base">♡</span>
                  پشتیبانی فروشگاه
                </div>

                سلام {visitorName} عزیز!
                <br />
                به پشتیبانی آنلاین خوش آمدید. پیام خود را بنویسید؛
                همکاران ما در همین گفت‌وگو پاسخ می‌دهند.
              </div>

              {messages.map((message) => {
                const fromVisitor =
                  message.sender === "VISITOR" ||
                  message.sender === "CUSTOMER";

                return (
                  <div
                    key={message.id}
                    className={`flex ${
                      fromVisitor ? "justify-start" : "justify-end"
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-xl px-3 py-2 ${
                        fromVisitor
                          ? "rounded-br-md support-chat-gradient text-white shadow-sm "
                          : "rounded-bl-md border border-[var(--dk-border)] bg-white text-gray-800"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words text-xs leading-6">
                        {message.text}
                      </p>

                      <time
                        className={`mt-1.5 block text-left text-[9px] ${
                          fromVisitor
                            ? "text-white/75"
                            : "text-gray-400"
                        }`}
                      >
                        {new Date(
                          message.createdAt
                        ).toLocaleTimeString("fa-IR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </time>
                    </div>
                  </div>
                );
              })}

              {conversationStatus !== "OPEN" && (
                <p className="rounded-lg border border-amber-100 bg-amber-50 p-2 text-center text-xs text-amber-800">
                  این گفت‌وگو بسته شده است.
                </p>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Message form */}
            <form
              onSubmit={sendMessage}
              className="border-t border-[var(--dk-border)] bg-white p-3"
            >
              {error && (
                <p
                  role="alert"
                  className="mb-2 rounded-lg bg-[color-mix(in_srgb,var(--dk-error)_6%,white)] p-2 text-[11px] leading-5 text-[var(--dk-error)]"
                >
                  {error}
                </p>
              )}

              <div className="flex items-end gap-2">
                <textarea
                  value={messageText}
                  onChange={(event) =>
                    setMessageText(event.target.value)
                  }
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.shiftKey &&
                      !event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                  maxLength={3000}
                  rows={2}
                  disabled={
                    sending || conversationStatus !== "OPEN"
                  }
                  placeholder="پیام خود را بنویسید..."
                  aria-label="متن پیام"
                  className="max-h-24 min-h-10 flex-1 resize-y rounded-xl border border-[var(--dk-border)] bg-[var(--dk-card)] px-3 py-2.5 text-xs text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[var(--dk-primary)] focus:bg-white focus:ring-2 focus:ring-[color-mix(in_srgb,var(--dk-primary)_15%,white)] disabled:bg-gray-100"
                />

                <button
                  type="submit"
                  disabled={
                    sending ||
                    !messageText.trim() ||
                    conversationStatus !== "OPEN"
                  }
                  aria-label="ارسال پیام"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl support-chat-gradient text-lg text-white shadow-md  transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
                >
                  ↑
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-[var(--dk-border)] pt-2">
                <span className="flex items-center gap-1.5 text-[10px] text-gray-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                  پشتیبانی آنلاین فروشگاه
                </span>

                <button
                  type="button"
                  onClick={newConversation}
                  className="text-[11px] font-semibold text-[var(--dk-primary)] transition hover:text-[var(--dk-primary)] hover:underline"
                >
                  گفت‌وگوی جدید
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    )}

    {/* Floating circular button */}
    <button
      type="button"
      onClick={() => setIsOpen((open) => !open)}
      aria-label={
        isOpen
          ? "بستن پشتیبانی"
          : "باز کردن پشتیبانی آنلاین"
      }
      aria-expanded={isOpen}
      className="group relative ml-auto flex h-[58px] w-[58px] items-center justify-center rounded-full border-[3px] border-white support-chat-gradient support-chat-shadow text-white  transition-all duration-300 hover:-translate-y-1 hover:scale-105  focus:outline-none focus:ring-4 focus:ring-[color-mix(in_srgb,var(--dk-primary)_25%,white)] active:scale-95"
    >
      {!isOpen && (
        <span
          className="support-pulse pointer-events-none absolute inset-0 rounded-full border-2 border-[var(--dk-primary)]"
          aria-hidden="true"
        />
      )}

      <span className="relative z-10 text-[26px] leading-none transition-transform duration-300 group-hover:scale-110">
        {isOpen ? (
          "×"
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-7 w-7"
          >
            <path d="M3 14v-3a9 9 0 0 1 18 0v3" />
            <rect x="3" y="12" width="4" height="7" rx="2" />
            <rect x="17" y="12" width="4" height="7" rx="2" />
            <path d="M21 17v1a3 3 0 0 1-3 3h-3" />
          </svg>
        )}
      </span>

      {!isOpen && (
        <>
          <span className="support-online-pulse absolute right-0.5 top-0.5 h-3 w-3 rounded-full border-2 border-white bg-green-500" />

          <span className="absolute -top-2 right-[66px] whitespace-nowrap rounded-full border border-[var(--dk-border)] bg-white px-2.5 py-1 text-[10px] font-bold text-[var(--dk-primary)] opacity-0 shadow-lg transition-all duration-300 group-hover:opacity-100">
            چطور می‌تونیم کمکتون کنیم؟
          </span>
        </>
      )}
    </button>
  </div>
);
}
