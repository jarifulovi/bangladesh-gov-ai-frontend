"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/auth/AuthShell";
import RegisterForm from "@/components/auth/RegisterForm";
import { getSessionId } from "@/lib/auth/session";

export default function RegisterPage() {
  const router = useRouter();

  useEffect(() => {
    const sessionId = getSessionId();
    if (sessionId) {
      router.replace("/");
    }
  }, [router]);

  return (
    <AuthShell
      title="Create your account"
      subtitle="Register to keep your policy requests and chat history in one place."
      footer="Already registered? Sign in to continue your session."
    >
      <RegisterForm />
    </AuthShell>
  );
}
