import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

const CreateSchema = z.object({
  courseId: z.string().cuid(),
  date: z.string().datetime(), // ISO string
});

// POST /api/attendance/sessions — faculty opens a new attendance session
// for a course they teach. Coordinator/Admin can also create sessions on
// a faculty member's behalf via the same body plus an explicit facultyId
// override, kept out of v1 to keep the trust boundary simple.
export const POST = requireRole(["FACULTY", "ADMIN"], async (req, user) => {
  const body = await req.json().catch(() => null);
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const session = await prisma.attendanceSession.create({
    data: {
      courseId: parsed.data.courseId,
      facultyId: user.id,
      date: new Date(parsed.data.date),
    },
  });

  return NextResponse.json({ session }, { status: 201 });
});

// GET /api/attendance/sessions?courseId=... — any authenticated staff can
// view sessions for a course; used to populate the marking UI.
export const GET = requireRole(
  ["FACULTY", "COORDINATOR", "ADMIN"],
  async (req) => {
    const { searchParams } = new URL(req.url);
    const courseId = searchParams.get("courseId");
    if (!courseId) {
      return NextResponse.json(
        { error: "courseId is required" },
        { status: 400 }
      );
    }

    const sessions = await prisma.attendanceSession.findMany({
      where: { courseId },
      orderBy: { date: "desc" },
      include: { _count: { select: { records: true } } },
    });

    return NextResponse.json({ sessions });
  }
);
