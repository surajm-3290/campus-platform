import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

export const GET = requireAuth(async (_req, user) => {
  const me = await prisma.user.findUnique({
    where: { id: user.id },
    include: { role: true, department: true },
  });
  return NextResponse.json({ user: me });
});

const PatchSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  image: z.string().url().optional(),
  // Deliberately no `role` or `departmentId` here — self-service profile
  // edits can never change access level. That only happens via the admin
  // PATCH /api/users route.
});

export const PATCH = requireAuth(async (req, user) => {
  const body = await req.json().catch(() => null);
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: parsed.data,
  });

  return NextResponse.json({ user: updated });
});
