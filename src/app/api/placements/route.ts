import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, requireAuth } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

export const GET = requireAuth(async () => {
  const placements = await prisma.placement.findMany({
    orderBy: { deadline: "asc" },
    include: { _count: { select: { applications: true } } },
  });
  return NextResponse.json({ placements });
});

const CreateSchema = z.object({
  companyName: z.string().min(1).max(200),
  role: z.string().min(1).max(200),
  // Free text for v1 — see plan's open question #4. A structured-rule
  // engine (CGPA >=, department in [...], backlog = 0) is a v2 candidate;
  // free text keeps coordinators unblocked in the meantime.
  eligibilityCriteria: z.string().min(1).max(3000),
  deadline: z.string().datetime(),
});

export const POST = requireRole(
  ["COORDINATOR", "ADMIN"],
  async (req, user) => {
    const body = await req.json().catch(() => null);
    const parsed = CreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const placement = await prisma.placement.create({
      data: {
        companyName: parsed.data.companyName,
        role: parsed.data.role,
        eligibilityCriteria: parsed.data.eligibilityCriteria,
        deadline: new Date(parsed.data.deadline),
        postedById: user.id,
      },
    });

    return NextResponse.json({ placement }, { status: 201 });
  }
);
