import { NextResponse } from "next/server";
import { requireRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { uploadSubmissionFile } from "@/lib/storage";
import { checkRateLimit } from "@/lib/ratelimit";

// POST /api/assignments/:id/submit — multipart/form-data with either a
// `file` field or a `githubUrl` field, depending on the assignment's
// allowedTypes. Rate-limited per user since this is an upload endpoint.
export const POST = requireRole(
  ["STUDENT"],
  async (req, user, ctx: { params: Promise<{ id: string }> }) => {
    const { id: assignmentId } = await ctx.params;

    const rl = await checkRateLimit(`submit:${user.id}`);
    if (!rl.success) {
      return NextResponse.json(
        { error: "Too many submission attempts, try again shortly" },
        { status: 429 }
      );
    }

    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
    });
    if (!assignment) {
      return NextResponse.json(
        { error: "Assignment not found" },
        { status: 404 }
      );
    }
    if (assignment.dueDate < new Date()) {
      return NextResponse.json(
        { error: "Due date has passed" },
        { status: 400 }
      );
    }

    const form = await req.formData().catch(() => null);
    if (!form) {
      return NextResponse.json(
        { error: "Expected multipart/form-data" },
        { status: 400 }
      );
    }

    const file = form.get("file");
    const githubUrl = form.get("githubUrl");

    let fileUrl: string | undefined;

    if (file instanceof File) {
      try {
        fileUrl = await uploadSubmissionFile(file, assignment.allowedTypes);
      } catch (err) {
        return NextResponse.json(
          { error: err instanceof Error ? err.message : "Upload failed" },
          { status: 400 }
        );
      }
    } else if (typeof githubUrl === "string" && githubUrl.length > 0) {
      if (!assignment.allowedTypes.includes("github")) {
        return NextResponse.json(
          { error: "This assignment does not accept GitHub links" },
          { status: 400 }
        );
      }
      if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(githubUrl)) {
        return NextResponse.json(
          { error: "Not a valid GitHub repository URL" },
          { status: 400 }
        );
      }
    } else {
      return NextResponse.json(
        { error: "Provide either a file or a githubUrl" },
        { status: 400 }
      );
    }

    const submission = await prisma.submission.upsert({
      where: {
        assignmentId_studentId: { assignmentId, studentId: user.id },
      },
      create: {
        assignmentId,
        studentId: user.id,
        fileUrl,
        githubUrl: typeof githubUrl === "string" ? githubUrl : undefined,
      },
      update: {
        fileUrl,
        githubUrl: typeof githubUrl === "string" ? githubUrl : undefined,
        submittedAt: new Date(),
        // Re-submission clears any prior grade/feedback — it's a new
        // artifact and shouldn't inherit a grade for the old one.
        grade: null,
        feedback: null,
      },
    });

    return NextResponse.json({ submission }, { status: 201 });
  }
);
