import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

export const GET = requireRole(
  ["COORDINATOR", "ADMIN"],
  async (_req, user, ctx: { params: Promise<{ id: string }> }) => {
    const { id: placementId } = await ctx.params;
    const placement = await prisma.placement.findUnique({
      where: { id: placementId },
    });
    if (!placement) {
      return NextResponse.json(
        { error: "Placement not found" },
        { status: 404 }
      );
    }
    if (user.role !== "ADMIN" && placement.postedById !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const applications = await prisma.application.findMany({
      where: { placementId },
      include: { student: { select: { id: true, name: true, email: true } } },
      orderBy: { appliedAt: "asc" },
    });

    return NextResponse.json({ applications });
  }
);

const PatchSchema = z.object({
  applicationId: z.string().cuid(),
  status: z.enum(["APPLIED", "SHORTLISTED", "REJECTED", "SELECTED"]),
});

export const PATCH = requireRole(
  ["COORDINATOR", "ADMIN"],
  async (req, user, ctx: { params: Promise<{ id: string }> }) => {
    const { id: placementId } = await ctx.params;
    const placement = await prisma.placement.findUnique({
      where: { id: placementId },
    });
    if (!placement) {
      return NextResponse.json(
        { error: "Placement not found" },
        { status: 404 }
      );
    }
    if (user.role !== "ADMIN" && placement.postedById !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const parsed = PatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const application = await prisma.application.update({
      where: { id: parsed.data.applicationId },
      data: { status: parsed.data.status },
    });

    return NextResponse.json({ application });
  }
);
