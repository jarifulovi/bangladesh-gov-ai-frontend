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
  id: string;
  role: "assistant" | "user";
  content: string;
  created_at?: string;
};

const EMPTY_ASSISTANT_MESSAGE: ChatMessage = {
  role: "assistant",
  text: "Hello! Ask me about public services, policies, or application steps.",
};

function formatTime(value?: string) {
  if (!value) return undefined;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Home() {
  const router = useRouter();

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [currentThreadId, setCurrentThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    EMPTY_ASSISTANT_MESSAGE,
  ]);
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
        headers: { "X-Session-Id": sessionId },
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
        headers: { "X-Session-Id": sessionId },
      });

      if (res.status === 401) return handleUnauthorized();
      if (!res.ok) {
        setStatusMessage("Unable to load history.");
        return;
      }

      const data: Thread[] = await res.json();
      setThreads(data);

      const nextThread = activeThreadId ?? data[0]?.id ?? null;
      if (nextThread) setCurrentThreadId(nextThread);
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
        headers: { "X-Session-Id": sessionId },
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

      const mapped: ChatMessage[] = data.map((item) => ({
        role: item.role,
        text: item.content,
        time: formatTime(item.created_at),
      }));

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
  <div className="h-screen w-screen bg-gradient-to-br from-stone-50 via-white to-stone-100">
    <div className="grid h-full w-full grid-cols-[280px_1fr] gap-4 p-4">

      {/* SIDEBAR */}
      <aside className="flex h-full flex-col gap-5 rounded-2xl bg-white/80 backdrop-blur-xl border border-stone-200/60 p-5 text-stone-800 shadow-lg">

        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-amber-500 to-emerald-600 shadow-md" />
          <div>
            <p className="text-xl font-medium tracking-tight">GovChat</p>
            <p className="text-[11px] uppercase tracking-wider text-stone-500">
              Public service assistant
            </p>
          </div>
        </div>

        <button
          onClick={handleNewChat}
          className="rounded-xl border border-stone-200 bg-gradient-to-r from-stone-50 to-white px-4 py-2.5 text-sm font-medium text-stone-700 transition-all hover:border-stone-300 hover:shadow-sm"
        >
          + New chat
        </button>

        <div className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
          History
        </div>

        <ul className="flex flex-col gap-2 overflow-y-auto">
          {threads.length ? (
            threads.map((thread) => (
              <li key={thread.id}>
                <button
                  onClick={() => handleSelectThread(thread.id)}
                  className={`w-full rounded-xl px-3 py-2 text-left text-sm transition-all ${
                    thread.id === currentThreadId
                      ? "bg-amber-50 border border-amber-200/50 shadow-sm"
                      : "hover:bg-stone-50"
                  }`}
                >
                  <div className="font-medium truncate">
                    {thread.title || "Untitled chat"}
                  </div>
                  <div className="mt-0.5 text-[10px] text-stone-500">
                    {formatTime(thread.created_at) || ""}
                  </div>
                </button>
              </li>
            ))
          ) : (
            <li className="px-3 py-4 text-center text-xs text-stone-500">
              {isLoadingThreads ? "Loading..." : "No chats yet"}
            </li>
          )}
        </ul>

        <button 
          onClick={handleLogout}
          className="mt-auto rounded-xl border border-stone-200 px-4 py-2.5 text-left text-sm text-stone-600 transition-all hover:bg-stone-50"
        >
          Log out
        </button>
      </aside>

      {/* MAIN */}
      <main className="flex h-full flex-col rounded-2xl bg-white shadow-xl border border-stone-200/60 overflow-hidden">

        {/* HEADER */}
        <div className="border-b border-stone-100 bg-white/80 backdrop-blur-sm px-6 py-4">
          <h2 className="text-base font-semibold text-stone-800">
            National Services Chat
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Ask about services, policies, and procedures
          </p>
        </div>

        {/* CHAT AREA */}
        <section className="flex-1 overflow-y-auto px-6 py-6 space-y-4 bg-gradient-to-b from-stone-50/50 to-white">

          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex w-full ${
                m.role === "user" ? "justify-end" : "justify-start"
              } animate-in fade-in slide-in-from-bottom-2 duration-200`}
            >
              <div
                className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm ${
                  m.role === "user"
                    ? "bg-gradient-to-br from-stone-800 to-stone-900 text-white rounded-br-md"
                    : "bg-white text-stone-700 border border-stone-200 rounded-bl-md"
                }`}
              >
                <p>{m.text}</p>
                {m.time && (
                  <div className="mt-1 text-[10px] opacity-50">
                    {m.time}
                  </div>
                )}
              </div>
            </div>
          ))}

        </section>

        {/* INPUT */}
        <div className="border-t border-stone-100 bg-white px-5 py-4">
          <form onSubmit={handleSubmit} className="flex gap-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 rounded-xl border border-stone-200 bg-stone-50/30 px-4 py-2.5 text-sm outline-none transition-all focus:border-stone-300 focus:bg-white focus:shadow-sm"
            />
            <button
              disabled={isSending}
              className="rounded-xl bg-gradient-to-r from-stone-800 to-stone-900 px-6 py-2.5 text-sm font-medium text-white transition-all hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSending ? (
                <span className="flex items-center gap-1">
                  <span className="inline-block h-3 w-3 animate-pulse rounded-full bg-white/80" />
                  ...
                </span>
              ) : (
                "Send"
              )}
            </button>
          </form>
        </div>

      </main>
    </div>
  </div>
);
}