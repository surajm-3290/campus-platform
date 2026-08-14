"use client";

import { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const verified = params.get("verified") === "1";
  const callbackUrl = params.get("callbackUrl") ?? "/dashboard";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setLoading(false);

    if (res?.error) {
      setError(
        res.error === "EMAIL_NOT_VERIFIED"
          ? "Verify your email before signing in — check your inbox."
          : "Incorrect email or password."
      );
      return;
    }

    router.push(callbackUrl);
  }

  return (
    <main className="flex-1 flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="mb-8">
          <span className="stamp mb-4 inline-flex">CAMPUS</span>
          <h1 className="font-display text-3xl">Sign in</h1>
        </div>

        {verified && (
          <p className="text-sm text-[var(--stamp)] bg-[var(--stamp-soft)] rounded px-3 py-2 mb-4">
            Email verified — sign in below.
          </p>
        )}
        {error && (
          <p className="text-sm text-[var(--danger)] bg-[var(--danger-soft)] rounded px-3 py-2 mb-4">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm">
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="border border-[var(--line)] rounded px-3 py-2 bg-[var(--paper-raised)] focus:outline-none focus:ring-2 focus:ring-[var(--stamp)]"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="border border-[var(--line)] rounded px-3 py-2 bg-[var(--paper-raised)] focus:outline-none focus:ring-2 focus:ring-[var(--stamp)]"
            />
          </label>
          <div className="text-right -mt-2">
            <Link href="/forgot-password" className="text-xs text-[var(--ink-soft)] hover:text-[var(--stamp)]">
              Forgot password?
            </Link>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="bg-[var(--stamp)] text-white rounded py-2.5 font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="flex items-center gap-3 my-6">
          <div className="h-px flex-1 bg-[var(--line)]" />
          <span className="text-xs text-[var(--ink-soft)]">or</span>
          <div className="h-px flex-1 bg-[var(--line)]" />
        </div>

        <button
          onClick={() => signIn("google", { callbackUrl })}
          className="w-full border border-[var(--line)] rounded py-2.5 font-medium hover:border-[var(--ink)] transition-colors"
        >
          Continue with Google
        </button>

        <p className="text-sm text-[var(--ink-soft)] mt-6">
          No account?{" "}
          <Link href="/register" className="text-[var(--stamp)] font-medium">
            Register
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
