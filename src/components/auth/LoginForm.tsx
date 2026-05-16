"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { storeSession } from "@/lib/auth/session";

type LoginResponse = {
  session_id?: string;
  user_id?: string;
  message?: string;
  detail?: string;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

function buildApiUrl(path: string) {
  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
}

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");

  const getErrorMessage = (statusCode: number) => {
    if (statusCode === 401) {
      return "Invalid email or password.";
    }
    if (statusCode === 400) {
      return "Check your details and try again.";
    }
    return "Unable to sign in right now.";
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("loading");
    setMessage("");

    try {
      const response = await fetch(buildApiUrl("/auth/login"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        setStatus("error");
        setMessage(getErrorMessage(response.status));
        return;
      }

      const data: LoginResponse | null = await response
        .json()
        .catch(() => null);

      if (data?.session_id && typeof data.user_id === "string" && data.user_id) {
        storeSession(data.session_id, data.user_id);
      } else if (data?.session_id) {
        storeSession(data.session_id);
      }

      setStatus("success");
      setMessage(
        data?.session_id
          ? "Signed in. Your session is saved."
          : "Signed in. No session id returned.",
      );
      if (data?.session_id) {
        router.replace("/");
      }
    } catch (error) {
      setStatus("error");
      setMessage("Login failed.");
    }
  };

  const statusClass =
    status === "success"
      ? "border-[rgba(15,31,31,0.2)] bg-[rgba(15,31,31,0.08)] text-[#0f1f1f]"
      : "border-[rgba(194,66,54,0.3)] bg-[rgba(194,66,54,0.12)] text-[#7a1d16]";

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      <div className="grid gap-2">
        <label
          className="text-[11px] uppercase tracking-[1.2px] text-[#4a5a58]"
          htmlFor="login-email"
        >
          Email address
        </label>
        <input
          id="login-email"
          className="rounded-xl border border-[rgba(13,26,23,0.15)] bg-white/95 px-3.5 py-3 text-sm focus:border-[rgba(240,169,74,0.6)] focus:outline-none focus:ring-2 focus:ring-[rgba(240,169,74,0.35)]"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          required
        />
      </div>

      <div className="grid gap-2">
        <label
          className="text-[11px] uppercase tracking-[1.2px] text-[#4a5a58]"
          htmlFor="login-password"
        >
          Password
        </label>
        <input
          id="login-password"
          className="rounded-xl border border-[rgba(13,26,23,0.15)] bg-white/95 px-3.5 py-3 text-sm focus:border-[rgba(240,169,74,0.6)] focus:outline-none focus:ring-2 focus:ring-[rgba(240,169,74,0.35)]"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Your password"
          autoComplete="current-password"
          required
        />
        <span className="text-xs text-[rgba(74,90,88,0.85)]">
          Use the same credentials you registered with.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          className="rounded-[14px] border border-[rgba(13,26,23,0.12)] bg-[#f0a94a] px-5 py-3 text-sm font-semibold text-[#2a1b0a] transition hover:-translate-y-0.5 hover:shadow-[0_12px_24px_rgba(240,169,74,0.2)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:shadow-none"
          type="submit"
          disabled={status === "loading"}
        >
          {status === "loading" ? "Signing in..." : "Sign in"}
        </button>
        <Link
          className="text-sm text-[#0d1a17] underline decoration-[rgba(13,26,23,0.3)] underline-offset-4"
          href="/register"
        >
          Create an account
        </Link>
      </div>

      {status !== "idle" ? (
        <div
          className={`rounded-xl border px-3 py-2 text-sm ${statusClass}`}
          role="status"
          aria-live="polite"
        >
          {message}
        </div>
      ) : null}
    </form>
  );
}
