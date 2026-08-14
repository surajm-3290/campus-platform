import { NextResponse } from "next/server";
import { requireRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

// GET /api/students?departmentId=... — faculty/coordinator roster lookup.
// Deliberately separate from the admin GET /api/users route: this returns
// only id/name/email (no role, no full admin fields) and any staff role
// can call it, since marking attendance or reviewing club/event sign-ups
// needs "who is this student", not full account management.
//
// Note: the schema has no CourseEnrollment model (out of scope for the
// SRS as given), so this filters by department as a stand-in for "who's
// in my class." Swap for a real enrollment join once that model exists.
export const GET = requireRole(
  ["FACULTY", "COORDINATOR", "ADMIN"],
  async (req) => {
    const { searchParams } = new URL(req.url);
    const departmentId = searchParams.get("departmentId") ?? undefined;

    const students = await prisma.user.findMany({
      where: { role: { name: "STUDENT" }, departmentId },
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
      take: 500,
    });

    return NextResponse.json({ students });
  }
);
