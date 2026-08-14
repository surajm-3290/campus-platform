import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, requireAuth } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

export const GET = requireAuth(async () => {
  const clubs = await prisma.club.findMany({
    include: {
      coordinator: { select: { name: true } },
      _count: { select: { memberships: true } },
    },
  });
  return NextResponse.json({ clubs });
});

const CreateSchema = z.object({ name: z.string().min(2).max(150) });

export const POST = requireRole(["COORDINATOR", "ADMIN"], async (req, user) => {
  const body = await req.json().catch(() => null);
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const club = await prisma.club.create({
    data: { name: parsed.data.name, coordinatorId: user.id },
  });

  return NextResponse.json({ club }, { status: 201 });
});
