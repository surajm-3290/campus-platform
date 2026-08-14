import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

const MarkSchema = z.object({
  records: z
    .array(
      z.object({
        studentId: z.string().cuid(),
        status: z.enum(["PRESENT", "ABSENT", "LATE"]),
      })
    )
    .min(1)
    .max(500), // sanity cap; a lecture hall isn't 500+ students
});

// POST /api/attendance/sessions/:id/mark — bulk upsert. The faculty member
// who owns the session (or an Admin) can (re-)mark any student in one call
// instead of one row per request, since a lecture-hall roll call is one
// atomic action from the UI's perspective.
export const POST = requireRole(
  ["FACULTY", "ADMIN"],
  async (req, user, ctx: { params: Promise<{ id: string }> }) => {
    const { id: sessionId } = await ctx.params;

    const session = await prisma.attendanceSession.findUnique({
      where: { id: sessionId },
    });
    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }
    if (user.role !== "ADMIN" && session.facultyId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const parsed = MarkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    await prisma.$transaction(
      parsed.data.records.map((r) =>
        prisma.attendanceRecord.upsert({
          where: {
            sessionId_studentId: { sessionId, studentId: r.studentId },
          },
          create: { sessionId, studentId: r.studentId, status: r.status },
          update: { status: r.status },
        })
      )
    );

    return NextResponse.json({ message: "Attendance recorded" });
  }
);
