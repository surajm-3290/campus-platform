import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

// GET /api/assignments/:id/submissions — faculty review queue for one assignment.
export const GET = requireRole(
  ["FACULTY", "ADMIN"],
  async (_req, user, ctx: { params: Promise<{ id: string }> }) => {
    const { id: assignmentId } = await ctx.params;

    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
    });
    if (!assignment) {
      return NextResponse.json(
        { error: "Assignment not found" },
        { status: 404 }
      );
    }
    if (user.role !== "ADMIN" && assignment.facultyId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const submissions = await prisma.submission.findMany({
      where: { assignmentId },
      include: { student: { select: { id: true, name: true, email: true } } },
      orderBy: { submittedAt: "desc" },
    });

    return NextResponse.json({ submissions });
  }
);

const GradeSchema = z.object({
  submissionId: z.string().cuid(),
  grade: z.number().min(0).max(100).nullable().optional(),
  feedback: z.string().max(3000).nullable().optional(),
});

// PATCH /api/assignments/:id/submissions — grade/give feedback on one submission.
export const PATCH = requireRole(
  ["FACULTY", "ADMIN"],
  async (req, user, ctx: { params: Promise<{ id: string }> }) => {
    const { id: assignmentId } = await ctx.params;
    const body = await req.json().catch(() => null);
    const parsed = GradeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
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
    if (user.role !== "ADMIN" && assignment.facultyId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const submission = await prisma.submission.update({
      where: { id: parsed.data.submissionId },
      data: { grade: parsed.data.grade, feedback: parsed.data.feedback },
    });

    return NextResponse.json({ submission });
  }
);
