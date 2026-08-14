"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/components/shared/api";

type Analytics = {
  userCount: number;
  studentCount: number;
  facultyCount: number;
  totalSessions: number;
  attendanceRate: number | null;
  openPlacements: number;
  upcomingEvents: number;
  pendingClubApprovals: number;
};

type User = {
  id: string;
  name: string;
  email: string;
  role: { name: string };
  department: { name: string } | null;
};

const ROLES = ["STUDENT", "FACULTY", "COORDINATOR", "ADMIN"] as const;

export default function AdminPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    apiFetch<Analytics>("/api/admin/analytics").then(({ data }) => setAnalytics(data));
  }, []);

  function loadUsers() {
    apiFetch<{ users: User[] }>(`/api/users?q=${encodeURIComponent(q)}`).then(
      ({ data }) => setUsers(data.users ?? [])
    );
  }
  useEffect(loadUsers, [q]);

  async function changeRole(userId: string, roleName: string) {
    await apiFetch("/api/users", {
      method: "PATCH",
      body: JSON.stringify({ userId, roleName }),
    });
    loadUsers();
  }

  return (
    <div className="max-w-5xl">
      <span className="stamp mb-3 inline-flex">AD</span>
      <h1 className="font-display text-3xl mb-6">Admin</h1>

      {analytics && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          <Stat label="Users" value={analytics.userCount} />
          <Stat label="Students" value={analytics.studentCount} />
          <Stat label="Faculty" value={analytics.facultyCount} />
          <Stat
            label="Attendance rate"
            value={analytics.attendanceRate === null ? "—" : `${analytics.attendanceRate}%`}
          />
          <Stat label="Sessions logged" value={analytics.totalSessions} />
          <Stat label="Open placements" value={analytics.openPlacements} />
          <Stat label="Upcoming events" value={analytics.upcomingEvents} />
          <Stat label="Pending club requests" value={analytics.pendingClubApprovals} />
        </div>
      )}

      <div className="card p-5">
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-display text-lg">Users</h2>
          <input
            placeholder="Search name or email…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="border border-[var(--line)] rounded px-3 py-1.5 text-sm bg-[var(--paper-raised)]"
          />
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[var(--ink-soft)] border-b border-[var(--line)]">
              <th className="py-2 font-normal">Name</th>
              <th className="py-2 font-normal">Email</th>
              <th className="py-2 font-normal">Role</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-[var(--line)]">
                <td className="py-2">{u.name}</td>
                <td className="py-2 text-[var(--ink-soft)]">{u.email}</td>
                <td className="py-2">
                  <select
                    value={u.role.name}
                    onChange={(e) => changeRole(u.id, e.target.value)}
                    className="border border-[var(--line)] rounded px-2 py-1 text-xs bg-[var(--paper-raised)]"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card p-4">
      <p className="text-xs text-[var(--ink-soft)] font-mono-label">{label.toUpperCase()}</p>
      <p className="font-display text-2xl mt-1">{value}</p>
    </div>
  );
}
