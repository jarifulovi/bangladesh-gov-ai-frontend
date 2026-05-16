"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";
import { getSessionId } from "@/lib/auth/session";

export default function LoginPage() {
  const router = useRouter();

  useEffect(() => {
    const sessionId = getSessionId();
    if (sessionId) {
      router.replace("/");
    }
  }, [router]);

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to access your saved guidance and ongoing requests."
      footer="Need access? Use the registration form to set up your account."
    >
      <LoginForm />
    </AuthShell>
  );
}
