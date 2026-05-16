"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { storeSession } from "@/lib/auth/session";

type RegisterResponse = {
  session_id?: string;
  user_id?: string;
  message?: string;
  detail?: string;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

function buildApiUrl(path: string) {
  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
}

export default function RegisterForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");

  const getErrorMessage = (statusCode: number) => {
    if (statusCode === 400) {
      return "Unable to register with those details.";
    }
    if (statusCode === 409) {
      return "An account already exists for that email.";
    }
    return "Unable to create an account right now.";
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("loading");
    setMessage("");

    const trimmedName = fullName.trim();
    // Always send all fields, set full_name to null if empty
    const payload = {
      email,
      password,
      full_name: trimmedName ? trimmedName : null,
    };

    try {
      const response = await fetch(buildApiUrl("/auth/register"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        setStatus("error");
        setMessage(getErrorMessage(response.status));
        return;
      }

      const data: RegisterResponse | null = await response
        .json()
        .catch(() => null);

      if (data?.session_id) {
        storeSession(data.session_id, data.user_id);
      }

      setStatus("success");
      setMessage(
        data?.session_id
          ? "Account created. Your session is saved."
          : "Account created. No session id returned.",
      );
      if (data?.session_id) {
        router.replace("/");
      }
    } catch (error) {
      setStatus("error");
      setMessage("Registration failed.");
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
          htmlFor="register-name"
        >
          Full name
        </label>
        <input
          id="register-name"
          className="rounded-xl border border-[rgba(13,26,23,0.15)] bg-white/95 px-3.5 py-3 text-sm focus:border-[rgba(240,169,74,0.6)] focus:outline-none focus:ring-2 focus:ring-[rgba(240,169,74,0.35)]"
          type="text"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          placeholder="Optional"
          autoComplete="name"
        />
        <span className="text-xs text-[rgba(74,90,88,0.85)]">
          Use the same name you will see in future notifications.
        </span>
      </div>

      <div className="grid gap-2">
        <label
          className="text-[11px] uppercase tracking-[1.2px] text-[#4a5a58]"
          htmlFor="register-email"
        >
          Email address
        </label>
        <input
          id="register-email"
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
          htmlFor="register-password"
        >
          Password
        </label>
        <input
          id="register-password"
          className="rounded-xl border border-[rgba(13,26,23,0.15)] bg-white/95 px-3.5 py-3 text-sm focus:border-[rgba(240,169,74,0.6)] focus:outline-none focus:ring-2 focus:ring-[rgba(240,169,74,0.35)]"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Create a password"
          autoComplete="new-password"
          required
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          className="rounded-[14px] border border-[rgba(13,26,23,0.12)] bg-[#f0a94a] px-5 py-3 text-sm font-semibold text-[#2a1b0a] transition hover:-translate-y-0.5 hover:shadow-[0_12px_24px_rgba(240,169,74,0.2)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:shadow-none"
          type="submit"
          disabled={status === "loading"}
        >
          {status === "loading" ? "Creating account..." : "Create account"}
        </button>
        <Link
          className="text-sm text-[#0d1a17] underline decoration-[rgba(13,26,23,0.3)] underline-offset-4"
          href="/login"
        >
          I already have an account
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
