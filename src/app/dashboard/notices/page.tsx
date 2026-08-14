"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { apiFetch } from "@/components/shared/api";

type Notice = { id: string; title: string; body: string; createdAt: string };

export default function NoticesPage() {
  const { data: session } = useSession();
  const role = session?.user?.role as string | undefined;
  const canPost = role === "FACULTY" || role === "COORDINATOR" || role === "ADMIN";

  const [notices, setNotices] = useState<Notice[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  function load() {
    apiFetch<{ notices: Notice[] }>("/api/notices").then(({ data }) =>
      setNotices(data.notices ?? [])
    );
  }
  useEffect(load, []);

  async function post() {
    const { ok } = await apiFetch("/api/notices", {
      method: "POST",
      body: JSON.stringify({ title, body }),
    });
    if (ok) {
      setTitle("");
      setBody("");
      load();
    }
  }

  return (
    <div className="max-w-2xl">
      <span className="stamp mb-3 inline-flex">NO</span>
      <h1 className="font-display text-3xl mb-6">Notices</h1>

      {canPost && (
        <div className="card p-5 mb-6 flex flex-col gap-2">
          <input
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="border border-[var(--line)] rounded px-3 py-2 text-sm bg-[var(--paper-raised)]"
          />
          <textarea
            placeholder="Body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="border border-[var(--line)] rounded px-3 py-2 text-sm bg-[var(--paper-raised)]"
            rows={3}
          />
          <button
            onClick={post}
            className="self-start bg-[var(--stamp)] text-white rounded px-4 py-2 text-sm font-medium"
          >
            Post notice
          </button>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {notices.map((n) => (
          <div key={n.id} className="card p-4">
            <p className="font-medium">{n.title}</p>
            <p className="text-sm text-[var(--ink-soft)] mt-1">{n.body}</p>
            <p className="text-xs text-[var(--ink-soft)] mt-2 font-mono-label">
              {new Date(n.createdAt).toLocaleDateString()}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
