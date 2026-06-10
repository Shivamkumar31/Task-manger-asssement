"use client";
import { useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import api from "@/lib/api";
export const dynamic = "force-dynamic";

export default function AuthCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const called = useRef(false);

  useEffect(() => {
    const code = searchParams.get("code");
    if (!code || called.current) return;
    called.current = true;

    const redirectUri = `${window.location.origin}/auth/callback`;

    api.post("/api/auth/google", { code, redirect_uri: redirectUri })
      .then(({ data }) => {
        login(data.token, data.user);
        router.replace("/dashboard");
      })
      .catch((err) => {
        console.error("OAuth error:", err);
        router.replace("/login?error=oauth_failed");
      });
  }, [searchParams, login, router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">
      <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      <p className="text-gray-500 text-sm font-medium">Signing you in…</p>
    </div>
  );
}
