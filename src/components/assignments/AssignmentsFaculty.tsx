"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/components/shared/api";

type Course = { id: string; code: string; name: string };
type Assignment = {
  id: string;
  title: string;
  dueDate: string;
  _count: { submissions: number };
};
type Submission = {
  id: string;
  student: { name: string; email: string };
  fileUrl: string | null;
  githubUrl: string | null;
  grade: number | null;
  feedback: string | null;
  submittedAt: string;
};

export default function AssignmentsFaculty() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState("");
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");

  const [activeId, setActiveId] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);

  useEffect(() => {
    apiFetch<{ courses: Course[] }>("/api/courses").then(({ data }) =>
      setCourses(data.courses ?? [])
    );
  }, []);

  useEffect(() => {
    if (!courseId) return;
    apiFetch<{ assignments: Assignment[] }>(
      `/api/assignments?courseId=${courseId}`
    ).then(({ data }) => setAssignments(data.assignments ?? []));
  }, [courseId]);

  async function createAssignment() {
    if (!courseId || !title || !dueDate) return;
    const { ok, data } = await apiFetch("/api/assignments", {
      method: "POST",
      body: JSON.stringify({
        courseId,
        title,
        description,
        dueDate: new Date(dueDate).toISOString(),
        allowedTypes: ["pdf", "zip", "github"],
      }),
    });
    if (ok) {
      setAssignments((a) => [...a, data.assignment]);
      setTitle("");
      setDescription("");
      setDueDate("");
    }
  }

  async function openQueue(id: string) {
    setActiveId(id);
    const { data } = await apiFetch<{ submissions: Submission[] }>(
      `/api/assignments/${id}/submissions`
    );
    setSubmissions(data.submissions ?? []);
  }

  async function grade(submissionId: string, grade: string, feedback: string) {
    if (!activeId) return;
    await apiFetch(`/api/assignments/${activeId}/submissions`, {
      method: "PATCH",
      body: JSON.stringify({
        submissionId,
        grade: grade === "" ? null : Number(grade),
        feedback: feedback || null,
      }),
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="card p-5 flex flex-col gap-3">
        <label className="text-sm font-medium">Course</label>
        <select
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
          className="border border-[var(--line)] rounded px-3 py-2 bg-[var(--paper-raised)]"
        >
          <option value="">Select a course…</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.name}
            </option>
          ))}
        </select>

        {courseId && (
          <div className="border-t border-[var(--line)] pt-3 flex flex-col gap-2">
            <p className="text-sm font-medium">New assignment</p>
            <input
              placeholder="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="border border-[var(--line)] rounded px-3 py-2 bg-[var(--paper-raised)] text-sm"
            />
            <textarea
              placeholder="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="border border-[var(--line)] rounded px-3 py-2 bg-[var(--paper-raised)] text-sm"
              rows={3}
            />
            <input
              type="datetime-local"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="border border-[var(--line)] rounded px-3 py-2 bg-[var(--paper-raised)] text-sm"
            />
            <button
              onClick={createAssignment}
              className="self-start bg-[var(--stamp)] text-white rounded px-4 py-2 text-sm font-medium"
            >
              Create assignment
            </button>
          </div>
        )}
      </div>

      {courseId && (
        <div className="card p-5">
          <h2 className="font-display text-lg mb-3">Assignments</h2>
          {assignments.length === 0 ? (
            <p className="text-sm text-[var(--ink-soft)]">None yet.</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {assignments.map((a) => (
                <li key={a.id}>
                  <button
                    onClick={() => openQueue(a.id)}
                    className={`w-full text-left px-3 py-2 rounded text-sm flex justify-between ${
                      activeId === a.id
                        ? "bg-[var(--stamp-soft)] text-[var(--stamp)]"
                        : "hover:bg-[var(--paper-raised)]"
                    }`}
                  >
                    <span>{a.title}</span>
                    <span className="text-xs">
                      due {new Date(a.dueDate).toLocaleDateString()} ·{" "}
                      {a._count.submissions} submitted
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {activeId && (
        <div className="card p-5">
          <h2 className="font-display text-lg mb-3">Review queue</h2>
          {submissions.length === 0 ? (
            <p className="text-sm text-[var(--ink-soft)]">No submissions yet.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {submissions.map((s) => (
                <SubmissionRow key={s.id} submission={s} onGrade={grade} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SubmissionRow({
  submission,
  onGrade,
}: {
  submission: Submission;
  onGrade: (id: string, grade: string, feedback: string) => void;
}) {
  const [grade, setGrade] = useState(submission.grade?.toString() ?? "");
  const [feedback, setFeedback] = useState(submission.feedback ?? "");

  return (
    <div className="border-b border-[var(--line)] pb-4">
      <div className="flex justify-between items-start mb-2">
        <div>
          <p className="text-sm font-medium">{submission.student.name}</p>
          <p className="text-xs text-[var(--ink-soft)]">{submission.student.email}</p>
        </div>
        <a
          href={submission.fileUrl ?? submission.githubUrl ?? "#"}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-[var(--stamp)] font-medium"
        >
          View submission →
        </a>
      </div>
      <div className="flex gap-2">
        <input
          type="number"
          min={0}
          max={100}
          placeholder="Grade"
          value={grade}
          onChange={(e) => setGrade(e.target.value)}
          className="border border-[var(--line)] rounded px-2 py-1 text-sm w-24 bg-[var(--paper-raised)]"
        />
        <input
          placeholder="Feedback"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          className="border border-[var(--line)] rounded px-2 py-1 text-sm flex-1 bg-[var(--paper-raised)]"
        />
        <button
          onClick={() => onGrade(submission.id, grade, feedback)}
          className="text-xs bg-[var(--stamp)] text-white rounded px-3 py-1 font-medium"
        >
          Save
        </button>
      </div>
    </div>
  );
}
