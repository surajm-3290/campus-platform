"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import QRCode from "qrcode";
import { apiFetch } from "@/components/shared/api";

type Event = {
  id: string;
  title: string;
  description: string;
  startAt: string;
  capacity: number;
  _count: { registrations: number };
};

export default function EventsPage() {
  const { data: session } = useSession();
  const role = session?.user?.role as string | undefined;

  const [events, setEvents] = useState<Event[]>([]);
  const [myQr, setMyQr] = useState<Record<string, string>>({});
  const [scanToken, setScanToken] = useState("");
  const [scanEventId, setScanEventId] = useState("");
  const [scanResult, setScanResult] = useState<string | null>(null);

  // create-event form (coordinator/admin)
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [capacity, setCapacity] = useState(50);

  function load() {
    apiFetch<{ events: Event[] }>("/api/events").then(({ data }) =>
      setEvents(data.events ?? [])
    );
  }

  useEffect(load, []);

  async function register(eventId: string) {
    const { ok, data } = await apiFetch(`/api/events/${eventId}/register`, {
      method: "POST",
    });
    if (ok) {
      const token = data.registration.qrCodeToken as string;
      const dataUrl = await QRCode.toDataURL(token, { margin: 1, width: 160 });
      setMyQr((m) => ({ ...m, [eventId]: dataUrl }));
    }
    load();
  }

  async function createEvent() {
    const { ok } = await apiFetch("/api/events", {
      method: "POST",
      body: JSON.stringify({
        title,
        description,
        startAt: new Date(startAt).toISOString(),
        endAt: new Date(endAt).toISOString(),
        capacity: Number(capacity),
      }),
    });
    if (ok) {
      setTitle("");
      setDescription("");
      load();
    }
  }

  async function checkin() {
    const { ok, data } = await apiFetch(`/api/events/${scanEventId}/checkin`, {
      method: "POST",
      body: JSON.stringify({ token: scanToken }),
    });
    setScanResult(
      ok ? `Checked in: ${data.student.name}` : data.error ?? "Check-in failed"
    );
  }

  return (
    <div className="max-w-4xl">
      <span className="stamp mb-3 inline-flex">EV</span>
      <h1 className="font-display text-3xl mb-6">Events</h1>

      {(role === "COORDINATOR" || role === "ADMIN") && (
        <div className="card p-5 mb-6">
          <h2 className="font-display text-lg mb-3">Create event</h2>
          <div className="grid grid-cols-2 gap-3">
            <input
              placeholder="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="border border-[var(--line)] rounded px-3 py-2 text-sm bg-[var(--paper-raised)] col-span-2"
            />
            <textarea
              placeholder="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="border border-[var(--line)] rounded px-3 py-2 text-sm bg-[var(--paper-raised)] col-span-2"
              rows={2}
            />
            <label className="text-xs text-[var(--ink-soft)] flex flex-col gap-1">
              Starts
              <input
                type="datetime-local"
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                className="border border-[var(--line)] rounded px-3 py-2 text-sm bg-[var(--paper-raised)]"
              />
            </label>
            <label className="text-xs text-[var(--ink-soft)] flex flex-col gap-1">
              Ends
              <input
                type="datetime-local"
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
                className="border border-[var(--line)] rounded px-3 py-2 text-sm bg-[var(--paper-raised)]"
              />
            </label>
            <label className="text-xs text-[var(--ink-soft)] flex flex-col gap-1">
              Capacity
              <input
                type="number"
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="border border-[var(--line)] rounded px-3 py-2 text-sm bg-[var(--paper-raised)]"
              />
            </label>
          </div>
          <button
            onClick={createEvent}
            className="mt-3 bg-[var(--stamp)] text-white rounded px-4 py-2 text-sm font-medium"
          >
            Publish event
          </button>

          <div className="border-t border-[var(--line)] mt-5 pt-4">
            <h3 className="text-sm font-medium mb-2">Scan a ticket</h3>
            <div className="flex gap-2">
              <select
                value={scanEventId}
                onChange={(e) => setScanEventId(e.target.value)}
                className="border border-[var(--line)] rounded px-2 py-1.5 text-sm bg-[var(--paper-raised)]"
              >
                <option value="">Event…</option>
                {events.map((e) => (
                  <option key={e.id} value={e.id}>{e.title}</option>
                ))}
              </select>
              <input
                placeholder="Paste QR token"
                value={scanToken}
                onChange={(e) => setScanToken(e.target.value)}
                className="border border-[var(--line)] rounded px-2 py-1.5 text-sm flex-1 bg-[var(--paper-raised)]"
              />
              <button
                onClick={checkin}
                className="text-xs bg-[var(--ink)] text-white rounded px-3 py-1.5 font-medium"
              >
                Check in
              </button>
            </div>
            {scanResult && <p className="text-xs text-[var(--ink-soft)] mt-2">{scanResult}</p>}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {events.map((e) => (
          <div key={e.id} className="card p-5">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-display text-lg">{e.title}</h3>
                <p className="text-sm text-[var(--ink-soft)] mt-1">{e.description}</p>
                <p className="text-xs text-[var(--ink-soft)] mt-2 font-mono-label">
                  {new Date(e.startAt).toLocaleString()} · {e._count.registrations}/{e.capacity}
                </p>
              </div>
              {role === "STUDENT" && (
                <button
                  onClick={() => register(e.id)}
                  className="text-xs bg-[var(--stamp)] text-white rounded px-3 py-1.5 font-medium shrink-0"
                >
                  Register
                </button>
              )}
            </div>
            {myQr[e.id] && (
              <div className="mt-3 flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={myQr[e.id]} alt="Event ticket QR code" className="w-24 h-24 border border-[var(--line)] rounded" />
                <p className="text-xs text-[var(--ink-soft)]">
                  Show this at check-in. Token is bound to this event and can&apos;t be reused for another.
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
