import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, requireAuth } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

const CreateSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().min(1).max(5000),
  courseId: z.string().cuid(),
  dueDate: z.string().datetime(),
  allowedTypes: z
    .array(z.enum(["pdf", "zip", "github"]))
    .min(1),
});

// POST /api/assignments — faculty creates an assignment for a course.
export const POST = requireRole(["FACULTY", "ADMIN"], async (req, user) => {
  const body = await req.json().catch(() => null);
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const assignment = await prisma.assignment.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      courseId: parsed.data.courseId,
      dueDate: new Date(parsed.data.dueDate),
      allowedTypes: parsed.data.allowedTypes,
      facultyId: user.id,
    },
  });

  return NextResponse.json({ assignment }, { status: 201 });
});

// GET /api/assignments?courseId=...&studentId=... — either filter works;
// a student calling without studentId implicitly gets their own submission
// status merged in, so the UI can show "submitted / not submitted" per row.
export const GET = requireAuth(async (req, user) => {
  const { searchParams } = new URL(req.url);
  const courseId = searchParams.get("courseId") ?? undefined;

  const assignments = await prisma.assignment.findMany({
    where: { courseId },
    orderBy: { dueDate: "asc" },
    include: {
      _count: { select: { submissions: true } },
      submissions:
        user.role === "STUDENT"
          ? { where: { studentId: user.id } }
          : false,
    },
  });

  return NextResponse.json({ assignments });
});
