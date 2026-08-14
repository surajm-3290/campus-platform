import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, requireAuth } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

// GET /api/notices — returns notices targeted at the caller: untargeted
// (global) notices, plus any matching their role and/or department.
export const GET = requireAuth(async (_req, user) => {
  const notices = await prisma.notice.findMany({
    where: {
      OR: [
        { targetRole: null, targetDepartmentId: null },
        { targetRole: user.role, targetDepartmentId: null },
        user.departmentId
          ? { targetDepartmentId: user.departmentId, targetRole: null }
          : {},
        user.departmentId
          ? { targetDepartmentId: user.departmentId, targetRole: user.role }
          : {},
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ notices });
});

const CreateSchema = z.object({
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(5000),
  targetRole: z.enum(["STUDENT", "FACULTY", "COORDINATOR", "ADMIN"]).nullable().optional(),
  targetDepartmentId: z.string().cuid().nullable().optional(),
});

// POST /api/notices — faculty/coordinator/admin can post; students cannot.
export const POST = requireRole(
  ["FACULTY", "COORDINATOR", "ADMIN"],
  async (req, user) => {
    const body = await req.json().catch(() => null);
    const parsed = CreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const notice = await prisma.notice.create({
      data: {
        title: parsed.data.title,
        body: parsed.data.body,
        targetRole: parsed.data.targetRole ?? undefined,
        targetDepartmentId: parsed.data.targetDepartmentId ?? undefined,
        postedById: user.id,
      },
    });

    return NextResponse.json({ notice }, { status: 201 });
  }
);
