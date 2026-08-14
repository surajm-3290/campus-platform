"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/components/shared/api";

type Course = { id: string; code: string; name: string };
type Session = { id: string; date: string; _count: { records: number } };
type Student = { id: string; name: string; email: string };

export default function AttendanceFaculty() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState("");
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [marks, setMarks] = useState<Record<string, "PRESENT" | "ABSENT" | "LATE">>({});
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ courses: Course[] }>("/api/courses").then(({ data }) =>
      setCourses(data.courses ?? [])
    );
  }, []);

  useEffect(() => {
    if (!courseId) return;
    apiFetch<{ sessions: Session[] }>(
      `/api/attendance/sessions?courseId=${courseId}`
    ).then(({ data }) => setSessions(data.sessions ?? []));
    apiFetch<{ students: Student[] }>("/api/students").then(({ data }) =>
      setStudents(data.students ?? [])
    );
  }, [courseId]);

  async function createSession() {
    if (!courseId) return;
    const { ok, data } = await apiFetch("/api/attendance/sessions", {
      method: "POST",
      body: JSON.stringify({ courseId, date: new Date().toISOString() }),
    });
    if (ok) {
      setSessions((s) => [data.session, ...s]);
      setActiveSessionId(data.session.id);
    }
  }

  async function submitMarks() {
    if (!activeSessionId) return;
    const records = students.map((s) => ({
      studentId: s.id,
      status: marks[s.id] ?? "ABSENT",
    }));
    const { ok } = await apiFetch(
      `/api/attendance/sessions/${activeSessionId}/mark`,
      { method: "POST", body: JSON.stringify({ records }) }
    );
    setStatus(ok ? "Attendance saved." : "Failed to save — try again.");
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="card p-5">
        <label className="text-sm font-medium block mb-2">Course</label>
        <div className="flex gap-3">
          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="border border-[var(--line)] rounded px-3 py-2 bg-[var(--paper-raised)] flex-1"
          >
            <option value="">Select a course…</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>
          <button
            onClick={createSession}
            disabled={!courseId}
            className="bg-[var(--stamp)] text-white rounded px-4 py-2 text-sm font-medium disabled:opacity-40"
          >
            New session (today)
          </button>
        </div>
      </div>

      {courseId && (
        <div className="card p-5">
          <h2 className="font-display text-lg mb-3">Sessions</h2>
          {sessions.length === 0 ? (
            <p className="text-sm text-[var(--ink-soft)]">
              No sessions yet for this course.
            </p>
          ) : (
            <ul className="flex flex-col gap-1">
              {sessions.map((s) => (
                <li key={s.id}>
                  <button
                    onClick={() => setActiveSessionId(s.id)}
                    className={`w-full text-left px-3 py-2 rounded text-sm flex justify-between ${
                      activeSessionId === s.id
                        ? "bg-[var(--stamp-soft)] text-[var(--stamp)]"
                        : "hover:bg-[var(--paper-raised)]"
                    }`}
                  >
                    <span>{new Date(s.date).toLocaleDateString()}</span>
                    <span className="text-xs">{s._count.records} marked</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {activeSessionId && (
        <div className="card p-5">
          <h2 className="font-display text-lg mb-3">Mark roster</h2>
          {students.length === 0 ? (
            <p className="text-sm text-[var(--ink-soft)]">
              No students found. (Roster is department-based — see README.)
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {students.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between border-b border-[var(--line)] py-2"
                >
                  <div>
                    <p className="text-sm font-medium">{s.name}</p>
                    <p className="text-xs text-[var(--ink-soft)]">{s.email}</p>
                  </div>
                  <div className="flex gap-1">
                    {(["PRESENT", "LATE", "ABSENT"] as const).map((status) => (
                      <button
                        key={status}
                        onClick={() =>
                          setMarks((m) => ({ ...m, [s.id]: status }))
                        }
                        className={`text-xs px-2.5 py-1 rounded border ${
                          (marks[s.id] ?? "ABSENT") === status
                            ? "bg-[var(--stamp)] text-white border-[var(--stamp)]"
                            : "border-[var(--line)] text-[var(--ink-soft)]"
                        }`}
                      >
                        {status[0] + status.slice(1).toLowerCase()}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <button
                onClick={submitMarks}
                className="self-start mt-3 bg-[var(--stamp)] text-white rounded px-4 py-2 text-sm font-medium"
              >
                Save attendance
              </button>
              {status && <p className="text-sm text-[var(--ink-soft)]">{status}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
