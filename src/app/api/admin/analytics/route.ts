import { NextResponse } from "next/server";
import { requireRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

// GET /api/admin/analytics — headline counts + attendance rate for the
// admin dashboard. Kept as a handful of indexed aggregate queries rather
// than one giant join, since each number is independently useful and this
// keeps query plans simple on tables that will get large (ActivityLog,
// AttendanceRecord).
export const GET = requireRole(["ADMIN"], async () => {
  const [
    userCount,
    studentCount,
    facultyCount,
    totalSessions,
    totalRecords,
    presentRecords,
    openPlacements,
    upcomingEvents,
    pendingClubApprovals,
  ] = await prisma.$transaction([
    prisma.user.count(),
    prisma.user.count({ where: { role: { name: "STUDENT" } } }),
    prisma.user.count({ where: { role: { name: "FACULTY" } } }),
    prisma.attendanceSession.count(),
    prisma.attendanceRecord.count(),
    prisma.attendanceRecord.count({
      where: { status: { in: ["PRESENT", "LATE"] } },
    }),
    prisma.placement.count({ where: { deadline: { gt: new Date() } } }),
    prisma.event.count({ where: { startAt: { gt: new Date() } } }),
    prisma.clubMembership.count({ where: { status: "PENDING" } }),
  ]);

  const attendanceRate =
    totalRecords === 0 ? null : Math.round((presentRecords / totalRecords) * 1000) / 10;

  return NextResponse.json({
    userCount,
    studentCount,
    facultyCount,
    totalSessions,
    attendanceRate,
    openPlacements,
    upcomingEvents,
    pendingClubApprovals,
  });
});
