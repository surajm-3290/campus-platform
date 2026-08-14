"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { apiFetch } from "@/components/shared/api";

type Placement = {
  id: string;
  companyName: string;
  role: string;
  eligibilityCriteria: string;
  deadline: string;
  _count: { applications: number };
};
type Applicant = {
  id: string;
  status: string;
  student: { name: string; email: string };
};

const STATUSES = ["APPLIED", "SHORTLISTED", "REJECTED", "SELECTED"] as const;

export default function PlacementsPage() {
  const { data: session } = useSession();
  const role = session?.user?.role as string | undefined;

  const [placements, setPlacements] = useState<Placement[]>([]);
  const [companyName, setCompanyName] = useState("");
  const [roleField, setRoleField] = useState("");
  const [eligibilityCriteria, setEligibilityCriteria] = useState("");
  const [deadline, setDeadline] = useState("");

  const [activeId, setActiveId] = useState<string | null>(null);
  const [applicants, setApplicants] = useState<Applicant[]>([]);

  function load() {
    apiFetch<{ placements: Placement[] }>("/api/placements").then(({ data }) =>
      setPlacements(data.placements ?? [])
    );
  }
  useEffect(load, []);

  async function createPlacement() {
    const { ok } = await apiFetch("/api/placements", {
      method: "POST",
      body: JSON.stringify({
        companyName,
        role: roleField,
        eligibilityCriteria,
        deadline: new Date(deadline).toISOString(),
      }),
    });
    if (ok) {
      setCompanyName("");
      setRoleField("");
      setEligibilityCriteria("");
      load();
    }
  }

  async function apply(id: string) {
    await apiFetch(`/api/placements/${id}/apply`, { method: "POST" });
    load();
  }

  async function openApplicants(id: string) {
    setActiveId(id);
    const { data } = await apiFetch<{ applications: Applicant[] }>(
      `/api/placements/${id}/applicants`
    );
    setApplicants(data.applications ?? []);
  }

  async function setStatus(applicationId: string, status: string) {
    if (!activeId) return;
    await apiFetch(`/api/placements/${activeId}/applicants`, {
      method: "PATCH",
      body: JSON.stringify({ applicationId, status }),
    });
    setApplicants((a) =>
      a.map((x) => (x.id === applicationId ? { ...x, status } : x))
    );
  }

  return (
    <div className="max-w-3xl">
      <span className="stamp mb-3 inline-flex">PL</span>
      <h1 className="font-display text-3xl mb-6">Placements</h1>

      {(role === "COORDINATOR" || role === "ADMIN") && (
        <div className="card p-5 mb-6 grid grid-cols-2 gap-3">
          <input
            placeholder="Company"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="border border-[var(--line)] rounded px-3 py-2 text-sm bg-[var(--paper-raised)]"
          />
          <input
            placeholder="Role"
            value={roleField}
            onChange={(e) => setRoleField(e.target.value)}
            className="border border-[var(--line)] rounded px-3 py-2 text-sm bg-[var(--paper-raised)]"
          />
          <textarea
            placeholder="Eligibility criteria (free text)"
            value={eligibilityCriteria}
            onChange={(e) => setEligibilityCriteria(e.target.value)}
            className="border border-[var(--line)] rounded px-3 py-2 text-sm bg-[var(--paper-raised)] col-span-2"
            rows={2}
          />
          <input
            type="datetime-local"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="border border-[var(--line)] rounded px-3 py-2 text-sm bg-[var(--paper-raised)]"
          />
          <button
            onClick={createPlacement}
            className="bg-[var(--stamp)] text-white rounded px-4 py-2 text-sm font-medium self-start"
          >
            Post opening
          </button>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {placements.map((p) => (
          <div key={p.id} className="card p-5">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-display text-lg">
                  {p.companyName} — {p.role}
                </h3>
                <p className="text-sm text-[var(--ink-soft)] mt-1">{p.eligibilityCriteria}</p>
                <p className="text-xs text-[var(--ink-soft)] mt-2 font-mono-label">
                  DEADLINE {new Date(p.deadline).toLocaleDateString()} · {p._count.applications} applicants
                </p>
              </div>
              {role === "STUDENT" && (
                <button
                  onClick={() => apply(p.id)}
                  className="text-xs bg-[var(--stamp)] text-white rounded px-3 py-1.5 font-medium shrink-0"
                >
                  Apply
                </button>
              )}
              {(role === "COORDINATOR" || role === "ADMIN") && (
                <button
                  onClick={() => openApplicants(p.id)}
                  className="text-xs border border-[var(--line)] rounded px-3 py-1.5 font-medium shrink-0"
                >
                  View applicants
                </button>
              )}
            </div>

            {activeId === p.id && (
              <div className="border-t border-[var(--line)] mt-3 pt-3 flex flex-col gap-2">
                {applicants.map((a) => (
                  <div key={a.id} className="flex justify-between items-center">
                    <div>
                      <p className="text-sm">{a.student.name}</p>
                      <p className="text-xs text-[var(--ink-soft)]">{a.student.email}</p>
                    </div>
                    <select
                      value={a.status}
                      onChange={(e) => setStatus(a.id, e.target.value)}
                      className="text-xs border border-[var(--line)] rounded px-2 py-1 bg-[var(--paper-raised)]"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
