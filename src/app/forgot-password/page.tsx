"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setSent(true);
  }

  return (
    <main className="flex-1 flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <span className="stamp mb-4 inline-flex">CAMPUS</span>
        <h1 className="font-display text-3xl mb-6">Reset your password</h1>

        {sent ? (
          <p className="text-sm text-[var(--ink-soft)]">
            If that account exists, a reset link is on its way to{" "}
            <strong>{email}</strong>.
          </p>
        ) : (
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
            <button
              type="submit"
              className="bg-[var(--stamp)] text-white rounded py-2.5 font-medium hover:opacity-90 transition-opacity"
            >
              Send reset link
            </button>
          </form>
        )}

        <p className="text-sm text-[var(--ink-soft)] mt-6">
          <Link href="/login" className="text-[var(--stamp)] font-medium">
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
