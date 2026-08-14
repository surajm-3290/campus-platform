import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

// GET /api/attendance/me?courseId=... (optional filter)
// Returns the student's own records plus a computed percentage. Any role
// can call this for themselves, but faculty/coordinator/admin querying
// *another* student's history should go through a dedicated
// /api/attendance/student/:id route (not built for v1) rather than this
// one, so "me" always means the caller.
export const GET = requireAuth(async (req, user) => {
  const { searchParams } = new URL(req.url);
  const courseId = searchParams.get("courseId") ?? undefined;

  const records = await prisma.attendanceRecord.findMany({
    where: {
      studentId: user.id,
      session: courseId ? { courseId } : undefined,
    },
    include: { session: { include: { course: true } } },
    orderBy: { session: { date: "desc" } },
  });

  const total = records.length;
  const present = records.filter(
    (r) => r.status === "PRESENT" || r.status === "LATE"
  ).length;
  const percentage = total === 0 ? null : Math.round((present / total) * 1000) / 10;

  return NextResponse.json({ records, total, present, percentage });
});
