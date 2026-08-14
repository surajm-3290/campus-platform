import { NextResponse } from "next/server";
import { requireRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

export const POST = requireRole(
  ["STUDENT"],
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
    if (placement.deadline < new Date()) {
      return NextResponse.json(
        { error: "Application deadline has passed" },
        { status: 400 }
      );
    }

    const existing = await prisma.application.findUnique({
      where: { placementId_studentId: { placementId, studentId: user.id } },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Already applied", application: existing },
        { status: 409 }
      );
    }

    const application = await prisma.application.create({
      data: { placementId, studentId: user.id },
    });

    return NextResponse.json({ application }, { status: 201 });
  }
);
