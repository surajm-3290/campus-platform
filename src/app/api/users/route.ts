import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/audit";

// GET /api/users — admin-only paginated user list
export const GET = requireRole(["ADMIN"], async (req) => {
  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const pageSize = Math.min(100, Number(searchParams.get("pageSize") ?? 25));
  const q = searchParams.get("q")?.trim();

  const where = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" as const } },
          { email: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      include: { role: true, department: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.user.count({ where }),
  ]);

  return NextResponse.json({ users, total, page, pageSize });
});

const PatchSchema = z.object({
  userId: z.string().cuid(),
  roleName: z.enum(["STUDENT", "FACULTY", "COORDINATOR", "ADMIN"]).optional(),
  departmentId: z.string().cuid().nullable().optional(),
});

// PATCH /api/users — admin reassigns role and/or department.
// Writes an ActivityLog row in the same transaction: a role change that
// isn't audited is treated as a failed request, not a partial success.
export const PATCH = requireRole(["ADMIN"], async (req, admin) => {
  const body = await req.json().catch(() => null);
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { userId, roleName, departmentId } = parsed.data;

  const data: { roleId?: string; departmentId?: string | null } = {};
  if (roleName) {
    const role = await prisma.role.findUnique({ where: { name: roleName } });
    if (!role) {
      return NextResponse.json({ error: "Unknown role" }, { status: 400 });
    }
    data.roleId = role.id;
  }
  if (departmentId !== undefined) data.departmentId = departmentId;

  const updated = await prisma.$transaction(async (tx) => {
    const u = await tx.user.update({
      where: { id: userId },
      data,
      include: { role: true, department: true },
    });
    await logActivity(
      {
        userId: admin.id,
        action: "USER_UPDATE",
        entityType: "User",
        entityId: userId,
        metadata: { roleName, departmentId },
      },
      tx
    );
    return u;
  });

  return NextResponse.json({ user: updated });
});

const DeleteSchema = z.object({ userId: z.string().cuid() });

export const DELETE = requireRole(["ADMIN"], async (req, admin) => {
  const body = await req.json().catch(() => null);
  const parsed = DeleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  if (parsed.data.userId === admin.id) {
    return NextResponse.json(
      { error: "Cannot delete your own account" },
      { status: 400 }
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.delete({ where: { id: parsed.data.userId } });
    await logActivity(
      {
        userId: admin.id,
        action: "USER_DELETE",
        entityType: "User",
        entityId: parsed.data.userId,
      },
      tx
    );
  });

  return NextResponse.json({ message: "User deleted" });
});
