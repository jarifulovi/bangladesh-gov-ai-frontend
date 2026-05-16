"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { clearSession, getSessionId } from "@/lib/auth/session";

type Thread = {
  id: string;
  title?: string | null;
  created_at?: string;
};

type ChatMessage = {
  role: "assistant" | "user";
  text: string;
  time?: string;
};

type ChatResponse = {
  response: string;
  session_id: string;
  thread_id: string;
};

type HistoryMessage = {
  user_message: string;
  assistant_response: string;
  created_at?: string;
};

const EMPTY_ASSISTANT_MESSAGE: ChatMessage = {
  role: "assistant",
  text: "Hello! Ask me about public services, policies, or application steps.",
};

function formatTime(value?: string) {
  if (!value) {
    return undefined;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function Home() {
  const router = useRouter();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [currentThreadId, setCurrentThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([EMPTY_ASSISTANT_MESSAGE]);
  const [input, setInput] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isLoadingThreads, setIsLoadingThreads] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const headerStatus = useMemo(() => {
    if (!sessionId) return "Sign in required";
    if (isSending) return "Sending";
    return "Connected";
  }, [sessionId, isSending]);

  const handleUnauthorized = () => {
    clearSession();
    router.replace("/login");
  };

  const handleLogout = async () => {
    if (sessionId) {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          "X-Session-Id": sessionId,
        },
      }).catch(() => {});
    }

    clearSession();
    router.replace("/login");
  };

  const loadThreads = async (activeThreadId?: string | null) => {
    if (!sessionId) return;

    setIsLoadingThreads(true);

    try {
      const res = await fetch("/api/history", {
        headers: {
          "X-Session-Id": sessionId,
        },
      });

      if (res.status === 401) return handleUnauthorized();

      if (!res.ok) {
        setStatusMessage("Unable to load history.");
        return;
      }

      const data: Thread[] = await res.json();
      setThreads(data);

      const nextThread = activeThreadId ?? data[0]?.id ?? null;

      if (nextThread) {
        setCurrentThreadId(nextThread);
      }
    } catch {
      setStatusMessage("Unable to load history.");
    } finally {
      setIsLoadingThreads(false);
    }
  };

  const loadMessages = async (threadId: string) => {
    if (!sessionId || !threadId) return;

    try {
      const res = await fetch(`/api/history/${threadId}/messages`, {
        headers: {
          "X-Session-Id": sessionId,
        },
      });

      if (res.status === 401) return handleUnauthorized();

      if (res.status === 404) {
        setStatusMessage("Thread not found.");
        return;
      }

      if (!res.ok) {
        setStatusMessage("Unable to load messages.");
        return;
      }

      const data: HistoryMessage[] = await res.json();

      const mapped: ChatMessage[] = data.flatMap((item) => [
        {
          role: "user",
          text: item.user_message,
          time: formatTime(item.created_at),
        },
        {
          role: "assistant",
          text: item.assistant_response,
          time: formatTime(item.created_at),
        },
      ]);

      setMessages(mapped.length ? mapped : [EMPTY_ASSISTANT_MESSAGE]);
    } catch {
      setStatusMessage("Unable to load messages.");
    }
  };

  useEffect(() => {
    const id = getSessionId();

    if (!id) {
      router.replace("/login");
      setIsCheckingAuth(false);
      return;
    }

    setSessionId(id);
    setIsCheckingAuth(false);
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    void loadThreads();
  }, [sessionId]);

  useEffect(() => {
    if (!currentThreadId || !sessionId) return;
    void loadMessages(currentThreadId);
  }, [currentThreadId, sessionId]);

  const handleNewChat = () => {
    setCurrentThreadId(null);
    setMessages([EMPTY_ASSISTANT_MESSAGE]);
    setStatusMessage("");
  };

  const handleSelectThread = (threadId: string) => {
    if (!threadId) return;
    setCurrentThreadId(threadId);
    setStatusMessage("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionId || isSending) return;

    const trimmed = input.trim();
    if (!trimmed) return;

    setIsSending(true);
    setInput("");
    setStatusMessage("");

    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        text: trimmed,
        time: formatTime(new Date().toISOString()),
      },
    ]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Session-Id": sessionId,
        },
        body: JSON.stringify({
          message: trimmed,
          thread_id: currentThreadId ?? undefined,
        }),
      });

      if (res.status === 401) return handleUnauthorized();

      if (!res.ok) {
        setStatusMessage("Unable to send message.");
        return;
      }

      const data: ChatResponse = await res.json();

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.response,
          time: formatTime(new Date().toISOString()),
        },
      ]);

      if (data.thread_id && data.thread_id !== currentThreadId) {
        setCurrentThreadId(data.thread_id);
        void loadThreads(data.thread_id);
      }
    } catch {
      setStatusMessage("Unable to send message.");
    } finally {
      setIsSending(false);
    }
  };

  if (isCheckingAuth) return null;

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#fdf7ee,_#f3f7f6_45%,_#e8efed_100%)] px-4 py-6 md:px-8 md:py-8">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 md:grid-cols-[minmax(240px,320px)_minmax(0,1fr)]">
        <aside className="flex h-full flex-col gap-6 rounded-[28px] bg-gradient-to-br from-[#0f1f1f] via-[#0f2a26] to-[#12332f] p-6 text-[#e6f1ef] shadow-[0_24px_80px_rgba(12,20,20,0.2)] md:sticky md:top-8 md:h-[calc(100vh-64px)]">
          <div className="flex items-center gap-3">
            <div className="h-[38px] w-[38px] rounded-[12px] bg-[radial-gradient(circle_at_top_right,_#f0a94a,_#2f746f)] shadow-[0_8px_20px_rgba(240,169,74,0.35)]" />
          <div>
            <p className="text-[20px] font-semibold tracking-[-0.4px]">GovChat</p>
            <p className="text-[12px] uppercase tracking-[1.8px] text-[rgba(230,241,239,0.7)]">
              Public service assistant
            </p>
          </div>
        </div>

          <button
            className="rounded-full border border-[rgba(240,169,74,0.4)] bg-[rgba(240,169,74,0.12)] px-4 py-3 text-sm font-semibold text-[#f7d6aa] transition hover:-translate-y-0.5 hover:shadow-[0_12px_24px_rgba(240,169,74,0.2)]"
            type="button"
            onClick={handleNewChat}
          >
            New chat
          </button>

          <div className="text-[12px] uppercase tracking-[1.6px] text-[rgba(230,241,239,0.6)]">
            History
          </div>
          <ul className="flex flex-col gap-3">
            {threads.length ? (
              threads.map((thread) => (
                <li key={thread.id}>
                  <button
                    className={`flex w-full flex-col gap-2 rounded-[14px] border px-3 py-2 text-left text-sm transition ${
                      thread.id === currentThreadId
                        ? "border-[rgba(240,169,74,0.6)] bg-[rgba(240,169,74,0.14)] text-[#f7e7d2]"
                        : "border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.06)] text-[rgba(230,241,239,0.9)] hover:-translate-y-0.5 hover:border-[rgba(240,169,74,0.35)]"
                    }`}
                    type="button"
                    onClick={() => handleSelectThread(thread.id)}
                  >
                    <span className="font-semibold">
                      {thread.title || "Untitled chat"}
                    </span>
                    <span className="text-[11px] uppercase tracking-[1px] text-[rgba(230,241,239,0.65)]">
                      {formatTime(thread.created_at) || ""}
                    </span>
                  </button>
                </li>
              ))
            ) : (
              <li className="rounded-[14px] border border-dashed border-[rgba(255,255,255,0.2)] px-3 py-2 text-[13px] text-[rgba(230,241,239,0.6)]">
                {isLoadingThreads ? "Loading history..." : "No chats yet."}
              </li>
            )}
          </ul>

          <div className="mt-auto flex flex-col gap-3">
            <button
              className="rounded-full border border-[rgba(255,255,255,0.2)] px-4 py-2 text-xs font-semibold uppercase tracking-[1.6px] text-[rgba(230,241,239,0.7)] transition hover:border-[rgba(240,169,74,0.6)] hover:text-[#f7e7d2]"
              type="button"
              onClick={handleLogout}
            >
              Log out
            </button>
            <div className="text-[12px] text-[rgba(230,241,239,0.55)]">
              {sessionId ? "Session active." : "Redirecting to sign in..."}
            </div>
          </div>
        </aside>

        <main className="flex flex-col gap-6 rounded-[28px] border border-[rgba(15,31,31,0.12)] bg-[rgba(255,255,255,0.72)] p-6 shadow-[0_24px_80px_rgba(12,20,20,0.15)] backdrop-blur-[18px] md:p-8">
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[26px] font-semibold tracking-[-0.5px] text-[#0d1a17]">
                National Services Chat
              </p>
              <p className="text-[14px] text-[#4a5a58]">
                Guidance, forms, and policy summaries in one place.
              </p>
            </div>
            <div className="flex items-center gap-2 text-[12px] uppercase tracking-[1px] text-[#4a5a58]">
              <span className="h-2 w-2 rounded-full bg-[#f0a94a] shadow-[0_0_12px_rgba(240,169,74,0.6)]" />
              {headerStatus}
            </div>
          </header>

          <section className="flex min-h-[360px] flex-1 flex-col gap-4 rounded-[20px] border border-[rgba(255,255,255,0.7)] bg-[rgba(255,255,255,0.85)] p-4">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`max-w-[70%] rounded-[16px] border px-4 py-3 text-sm ${
                  message.role === "assistant"
                    ? "self-start border-[rgba(45,42,37,0.08)] bg-[#f4f0e8] text-[#2d2a25]"
                    : "self-end border-[rgba(15,31,31,0.2)] bg-[#153734] text-[#f4fbfa]"
                }`}
              >
                <p className="leading-relaxed">{message.text}</p>
                {message.time ? (
                  <span className="mt-2 block text-[11px] opacity-70">
                    {message.time}
                  </span>
                ) : null}
              </div>
            ))}
          </section>

          {statusMessage ? (
            <div
              className="rounded-[12px] border border-[rgba(194,66,54,0.3)] bg-[rgba(194,66,54,0.12)] px-4 py-2 text-[13px] text-[#7a1d16]"
              role="status"
            >
              {statusMessage}
            </div>
          ) : null}

          <form className="grid grid-cols-[1fr_auto] gap-3" onSubmit={handleSubmit}>
            <input
              className="rounded-[14px] border border-[rgba(13,26,23,0.1)] bg-[rgba(255,255,255,0.9)] px-4 py-3 text-sm focus:border-[rgba(240,169,74,0.6)] focus:outline-none focus:ring-2 focus:ring-[rgba(240,169,74,0.35)]"
              type="text"
              placeholder="Ask about a service, policy, or requirement..."
              value={input}
              onChange={(event) => setInput(event.target.value)}
              disabled={!sessionId || isSending}
            />
            <button
              className="rounded-[14px] border border-[rgba(13,26,23,0.15)] bg-[#f0a94a] px-5 py-3 text-sm font-semibold text-[#2a1b0a] transition hover:-translate-y-0.5 hover:shadow-[0_12px_24px_rgba(240,169,74,0.2)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:shadow-none"
              type="submit"
              disabled={!sessionId || isSending}
            >
              {isSending ? "Sending..." : "Send"}
            </button>
          </form>
        </main>
      </div>
    </div>
  );
}
