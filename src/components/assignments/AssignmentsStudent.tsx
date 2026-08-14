"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/components/shared/api";

type Assignment = {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  allowedTypes: string[];
  submissions: { id: string; grade: number | null; feedback: string | null }[];
};

export default function AssignmentsStudent() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  async function load() {
    const { data } = await apiFetch<{ assignments: Assignment[] }>(
      "/api/assignments"
    );
    setAssignments(data.assignments ?? []);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- standard fetch-on-mount pattern
    void load();
  }, []);

  return (
    <div className="flex flex-col gap-4">
      {assignments.length === 0 ? (
        <p className="text-sm text-[var(--ink-soft)]">
          No assignments posted yet.
        </p>
      ) : (
        assignments.map((a) => (
          <AssignmentCard key={a.id} assignment={a} onSubmitted={load} />
        ))
      )}
    </div>
  );
}

function AssignmentCard({
  assignment,
  onSubmitted,
}: {
  assignment: Assignment;
  onSubmitted: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [githubUrl, setGithubUrl] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  const mySubmission = assignment.submissions?.[0];
  const overdue = new Date(assignment.dueDate) < new Date();

  async function submit() {
    const form = new FormData();
    if (file) form.set("file", file);
    if (githubUrl) form.set("githubUrl", githubUrl);

    const res = await fetch(`/api/assignments/${assignment.id}/submit`, {
      method: "POST",
      body: form,
    });
    const data = await res.json().catch(() => ({}));
    setStatus(res.ok ? "Submitted." : data.error ?? "Submission failed.");
    if (res.ok) onSubmitted();
  }

  return (
    <div className="card p-5">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-display text-lg">{assignment.title}</h3>
          <p className="text-sm text-[var(--ink-soft)] mt-1">{assignment.description}</p>
        </div>
        {mySubmission?.grade != null && (
          <span className="stamp">{mySubmission.grade}/100</span>
        )}
      </div>

      <p className="text-xs text-[var(--ink-soft)] mt-3 font-mono-label">
        DUE {new Date(assignment.dueDate).toLocaleString()}
        {overdue && " — CLOSED"}
      </p>

      {mySubmission?.feedback && (
        <p className="text-sm bg-[var(--stamp-soft)] rounded px-3 py-2 mt-3">
          {mySubmission.feedback}
        </p>
      )}

      {!overdue && (
        <div className="flex flex-wrap gap-2 mt-4 items-center">
          {assignment.allowedTypes.includes("pdf") ||
          assignment.allowedTypes.includes("zip") ? (
            <input
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="text-sm"
            />
          ) : null}
          {assignment.allowedTypes.includes("github") && (
            <input
              placeholder="https://github.com/you/repo"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              className="border border-[var(--line)] rounded px-2 py-1 text-sm bg-[var(--paper-raised)]"
            />
          )}
          <button
            onClick={submit}
            className="text-xs bg-[var(--stamp)] text-white rounded px-3 py-1.5 font-medium"
          >
            {mySubmission ? "Resubmit" : "Submit"}
          </button>
        </div>
      )}
      {status && <p className="text-xs text-[var(--ink-soft)] mt-2">{status}</p>}
    </div>
  );
}
