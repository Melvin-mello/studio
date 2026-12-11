"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "apple" | null>(null);

  async function handleEmailSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      setLoading(false);
      setMessage(error.message);
      return;
    }

    if (data.session && data.user) {
      await supabase.from("auth_activity_logs").insert({
        user_id: data.user.id,
        email: data.user.email ?? email,
        event_type: "signup",
      });

      setLoading(false);
      router.replace("/dashboard");
      router.refresh();
      return;
    }

    setLoading(false);
    setMessage(
      "Account created. Check your email to confirm your account, then log in to open your dashboard."
    );
  }

  async function handleOAuth(provider: "google" | "apple") {
    setOauthLoading(provider);
    setMessage("");

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
      },
    });

    if (error) {
      setOauthLoading(null);
      setMessage(error.message);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col justify-between bg-neutral-50/70 px-4 py-6 text-neutral-900 sm:px-6">
      <header className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link
          href="/"
          className="text-xl font-extrabold tracking-tight text-neutral-950"
        >
          studio
        </Link>
        <Link
          href="/login"
          className="text-xs font-medium text-neutral-600 transition hover:text-neutral-950"
        >
          Already have an account? Log in
        </Link>
      </header>

      <main className="mx-auto my-auto w-full max-w-md rounded-3xl border border-neutral-200/90 bg-white p-6 shadow-[0_2px_16px_rgba(0,0,0,0.04)] sm:p-8">
        <h1 className="text-xl font-bold tracking-tight text-neutral-950">
          Create your studio account
        </h1>
        <p className="mt-1 text-xs text-neutral-500">
          Sign up to get started and go straight to your dashboard.
        </p>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            disabled={oauthLoading !== null || loading}
            onClick={() => handleOAuth("google")}
            className="flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-xs font-medium text-neutral-800 transition hover:bg-neutral-50 disabled:opacity-50"
          >
            <span>{oauthLoading === "google" ? "Connecting..." : "Sign up with Google"}</span>
          </button>

          <button
            type="button"
            disabled={oauthLoading !== null || loading}
            onClick={() => handleOAuth("apple")}
            className="flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-xs font-medium text-neutral-800 transition hover:bg-neutral-50 disabled:opacity-50"
          >
            <span>{oauthLoading === "apple" ? "Connecting..." : "Sign up with Apple"}</span>
          </button>
        </div>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-neutral-200" />
          <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
            or with email
          </span>
          <div className="h-px flex-1 bg-neutral-200" />
        </div>

        <form onSubmit={handleEmailSignup} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="signup-email"
              className="block text-xs font-medium text-neutral-700"
            >
              Email
            </label>
            <input
              id="signup-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50/60 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="signup-password"
              className="block text-xs font-medium text-neutral-700"
            >
              Password
            </label>
            <input
              id="signup-password"
              type="password"
              placeholder="Create a password (min. 6 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50/60 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading || oauthLoading !== null}
            className="mt-2 w-full rounded-full bg-neutral-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        {message && (
          <p className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-xs text-neutral-700">
            {message}
          </p>
        )}

        <p className="mt-6 text-center text-xs text-neutral-500">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-neutral-950 underline-offset-4 hover:underline"
          >
            Log in
          </Link>
        </p>
      </main>

      <div className="h-4" />
    </div>
  );
}
