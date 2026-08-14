import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

// GET /api/clubs/:id/approvals — pending membership requests, coordinator-only.
export const GET = requireRole(
  ["COORDINATOR", "ADMIN"],
  async (_req, user, ctx: { params: Promise<{ id: string }> }) => {
    const { id: clubId } = await ctx.params;
    const club = await prisma.club.findUnique({ where: { id: clubId } });
    if (!club) {
      return NextResponse.json({ error: "Club not found" }, { status: 404 });
    }
    if (user.role !== "ADMIN" && club.coordinatorId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const pending = await prisma.clubMembership.findMany({
      where: { clubId, status: "PENDING" },
      include: { student: { select: { id: true, name: true, email: true } } },
    });

    return NextResponse.json({ pending });
  }
);

const PatchSchema = z.object({
  membershipId: z.string().cuid(),
  status: z.enum(["APPROVED", "REJECTED"]),
});

// PATCH /api/clubs/:id/approvals — approve or reject one request.
export const PATCH = requireRole(
  ["COORDINATOR", "ADMIN"],
  async (req, user, ctx: { params: Promise<{ id: string }> }) => {
    const { id: clubId } = await ctx.params;
    const club = await prisma.club.findUnique({ where: { id: clubId } });
    if (!club) {
      return NextResponse.json({ error: "Club not found" }, { status: 404 });
    }
    if (user.role !== "ADMIN" && club.coordinatorId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const parsed = PatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const membership = await prisma.clubMembership.update({
      where: { id: parsed.data.membershipId },
      data: { status: parsed.data.status },
    });

    return NextResponse.json({ membership });
  }
);
