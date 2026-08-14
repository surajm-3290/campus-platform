"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/components/shared/api";

type AttendanceRecord = {
  id: string;
  status: "PRESENT" | "ABSENT" | "LATE";
  session: { date: string; course: { code: string; name: string } };
};

export default function AttendanceStudent() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [percentage, setPercentage] = useState<number | null>(null);

  useEffect(() => {
    apiFetch<{ records: AttendanceRecord[]; percentage: number | null }>(
      "/api/attendance/me"
    ).then(({ data }) => {
      setRecords(data.records ?? []);
      setPercentage(data.percentage ?? null);
    });
  }, []);

  const statusColor: Record<string, string> = {
    PRESENT: "text-[var(--stamp)]",
    LATE: "text-[var(--gold)]",
    ABSENT: "text-[var(--danger)]",
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="card p-6 flex items-center gap-6">
        <div>
          <p className="text-xs text-[var(--ink-soft)] font-mono-label">OVERALL</p>
          <p className="font-display text-4xl">
            {percentage === null ? "—" : `${percentage}%`}
          </p>
        </div>
        <p className="text-sm text-[var(--ink-soft)]">
          {records.length} session{records.length === 1 ? "" : "s"} recorded across all courses.
        </p>
      </div>

      <div className="card p-5">
        <h2 className="font-display text-lg mb-3">History</h2>
        {records.length === 0 ? (
          <p className="text-sm text-[var(--ink-soft)]">No attendance recorded yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[var(--ink-soft)] border-b border-[var(--line)]">
                <th className="py-2 font-normal">Date</th>
                <th className="py-2 font-normal">Course</th>
                <th className="py-2 font-normal">Status</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} className="border-b border-[var(--line)]">
                  <td className="py-2">
                    {new Date(r.session.date).toLocaleDateString()}
                  </td>
                  <td className="py-2">{r.session.course.code}</td>
                  <td className={`py-2 font-medium ${statusColor[r.status]}`}>
                    {r.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
