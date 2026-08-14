"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { apiFetch } from "@/components/shared/api";

type Club = {
  id: string;
  name: string;
  coordinator: { name: string };
  _count: { memberships: number };
};
type Pending = { id: string; student: { name: string; email: string } };

export default function ClubsPage() {
  const { data: session } = useSession();
  const role = session?.user?.role as string | undefined;

  const [clubs, setClubs] = useState<Club[]>([]);
  const [name, setName] = useState("");
  const [openApprovalsFor, setOpenApprovalsFor] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending[]>([]);

  function load() {
    apiFetch<{ clubs: Club[] }>("/api/clubs").then(({ data }) =>
      setClubs(data.clubs ?? [])
    );
  }
  useEffect(load, []);

  async function createClub() {
    const { ok } = await apiFetch("/api/clubs", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
    if (ok) {
      setName("");
      load();
    }
  }

  async function join(clubId: string) {
    await apiFetch(`/api/clubs/${clubId}/join`, { method: "POST" });
    load();
  }

  async function openApprovals(clubId: string) {
    setOpenApprovalsFor(clubId);
    const { data } = await apiFetch<{ pending: Pending[] }>(
      `/api/clubs/${clubId}/approvals`
    );
    setPending(data.pending ?? []);
  }

  async function decide(membershipId: string, status: "APPROVED" | "REJECTED") {
    if (!openApprovalsFor) return;
    await apiFetch(`/api/clubs/${openApprovalsFor}/approvals`, {
      method: "PATCH",
      body: JSON.stringify({ membershipId, status }),
    });
    setPending((p) => p.filter((m) => m.id !== membershipId));
  }

  return (
    <div className="max-w-3xl">
      <span className="stamp mb-3 inline-flex">CL</span>
      <h1 className="font-display text-3xl mb-6">Clubs</h1>

      {(role === "COORDINATOR" || role === "ADMIN") && (
        <div className="card p-5 mb-6 flex gap-2">
          <input
            placeholder="New club name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="border border-[var(--line)] rounded px-3 py-2 text-sm bg-[var(--paper-raised)] flex-1"
          />
          <button
            onClick={createClub}
            className="bg-[var(--stamp)] text-white rounded px-4 py-2 text-sm font-medium"
          >
            Create
          </button>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {clubs.map((c) => (
          <div key={c.id} className="card p-5">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-display text-lg">{c.name}</h3>
                <p className="text-xs text-[var(--ink-soft)]">
                  Coordinated by {c.coordinator.name} · {c._count.memberships} members
                </p>
              </div>
              {role === "STUDENT" && (
                <button
                  onClick={() => join(c.id)}
                  className="text-xs bg-[var(--stamp)] text-white rounded px-3 py-1.5 font-medium"
                >
                  Request to join
                </button>
              )}
              {(role === "COORDINATOR" || role === "ADMIN") && (
                <button
                  onClick={() => openApprovals(c.id)}
                  className="text-xs border border-[var(--line)] rounded px-3 py-1.5 font-medium"
                >
                  Pending requests
                </button>
              )}
            </div>

            {openApprovalsFor === c.id && (
              <div className="border-t border-[var(--line)] mt-3 pt-3">
                {pending.length === 0 ? (
                  <p className="text-xs text-[var(--ink-soft)]">Nothing pending.</p>
                ) : (
                  pending.map((m) => (
                    <div key={m.id} className="flex justify-between items-center py-1">
                      <p className="text-sm">{m.student.name}</p>
                      <div className="flex gap-1">
                        <button
                          onClick={() => decide(m.id, "APPROVED")}
                          className="text-xs bg-[var(--stamp)] text-white rounded px-2 py-1"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => decide(m.id, "REJECTED")}
                          className="text-xs border border-[var(--line)] rounded px-2 py-1"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
