import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

const MODULES = [
  { code: "AT", name: "Attendance", desc: "Session roll-call and history, per course." },
  { code: "AS", name: "Assignments", desc: "Upload, review, and grade coursework." },
  { code: "EV", name: "Events", desc: "QR-ticketed registration and check-in." },
  { code: "CL", name: "Clubs", desc: "Membership requests and approvals." },
  { code: "PL", name: "Placements", desc: "Postings, applications, and pipeline status." },
  { code: "NO", name: "Notices", desc: "Role- and department-targeted announcements." },
];

export default async function Home() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <main className="flex-1 flex flex-col">
      <header className="border-b border-[var(--line)] px-8 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="stamp">CAMPUS</span>
          <span className="font-mono-label text-xs text-[var(--ink-soft)]">
            RECORD SYSTEM
          </span>
        </div>
        <Link
          href="/login"
          className="text-sm font-medium border border-[var(--ink)] px-4 py-1.5 rounded hover:bg-[var(--ink)] hover:text-[var(--paper)] transition-colors"
        >
          Sign in
        </Link>
      </header>

      <section className="px-8 py-20 max-w-3xl">
        <p className="font-mono-label text-xs text-[var(--stamp)] mb-4">
          VOL. I — REGISTRAR&apos;S EDITION
        </p>
        <h1 className="font-display text-5xl leading-tight mb-6">
          One ledger for the whole campus.
        </h1>
        <p className="text-lg text-[var(--ink-soft)] leading-relaxed mb-8">
          Attendance, assignments, events, clubs, and placements, kept in a
          single record book instead of six disconnected tools. Every entry
          is stamped, timestamped, and attributed.
        </p>
        <div className="flex gap-3">
          <Link
            href="/register"
            className="bg-[var(--stamp)] text-white px-5 py-2.5 rounded font-medium hover:opacity-90 transition-opacity"
          >
            Create an account
          </Link>
          <Link
            href="/login"
            className="border border-[var(--line)] px-5 py-2.5 rounded font-medium hover:border-[var(--ink)] transition-colors"
          >
            Sign in
          </Link>
        </div>
      </section>

      <section className="px-8 pb-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl">
        {MODULES.map((m) => (
          <div key={m.code} className="card p-5">
            <span className="stamp mb-3">{m.code}</span>
            <h2 className="font-display text-xl mb-1">{m.name}</h2>
            <p className="text-sm text-[var(--ink-soft)]">{m.desc}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
