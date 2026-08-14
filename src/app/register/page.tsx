"use client";

import { useState } from "react";
import Link from "next/link";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">(
    "idle"
  );
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setError(null);

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Something went wrong. Try again.");
      setStatus("error");
      return;
    }

    setStatus("done");
  }

  if (status === "done") {
    return (
      <main className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-sm text-center">
          <span className="stamp mb-4 inline-flex">CAMPUS</span>
          <h1 className="font-display text-2xl mb-3">Check your inbox</h1>
          <p className="text-sm text-[var(--ink-soft)]">
            We sent a verification link to <strong>{email}</strong>. Click it
            to activate your account, then sign in.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="mb-8">
          <span className="stamp mb-4 inline-flex">CAMPUS</span>
          <h1 className="font-display text-3xl">Create your account</h1>
          <p className="text-sm text-[var(--ink-soft)] mt-1">
            Self-registration creates a student account. Faculty and staff
            accounts are provisioned by an administrator.
          </p>
        </div>

        {error && (
          <p className="text-sm text-[var(--danger)] bg-[var(--danger-soft)] rounded px-3 py-2 mb-4">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm">
            Full name
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="border border-[var(--line)] rounded px-3 py-2 bg-[var(--paper-raised)] focus:outline-none focus:ring-2 focus:ring-[var(--stamp)]"
            />
          </label>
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
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="border border-[var(--line)] rounded px-3 py-2 bg-[var(--paper-raised)] focus:outline-none focus:ring-2 focus:ring-[var(--stamp)]"
            />
            <span className="text-xs text-[var(--ink-soft)]">At least 8 characters.</span>
          </label>
          <button
            type="submit"
            disabled={status === "loading"}
            className="bg-[var(--stamp)] text-white rounded py-2.5 font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {status === "loading" ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="text-sm text-[var(--ink-soft)] mt-6">
          Already have an account?{" "}
          <Link href="/login" className="text-[var(--stamp)] font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
