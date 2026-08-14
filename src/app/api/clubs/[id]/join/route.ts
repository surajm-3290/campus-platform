import { NextResponse } from "next/server";
import { requireRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

// POST /api/clubs/:id/join — student requests membership; starts PENDING
// until a coordinator approves it.
export const POST = requireRole(
  ["STUDENT"],
  async (_req, user, ctx: { params: Promise<{ id: string }> }) => {
    const { id: clubId } = await ctx.params;

    const club = await prisma.club.findUnique({ where: { id: clubId } });
    if (!club) {
      return NextResponse.json({ error: "Club not found" }, { status: 404 });
    }

    const existing = await prisma.clubMembership.findUnique({
      where: { studentId_clubId: { studentId: user.id, clubId } },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Already requested or a member", membership: existing },
        { status: 409 }
      );
    }

    const membership = await prisma.clubMembership.create({
      data: { studentId: user.id, clubId, status: "PENDING" },
    });

    return NextResponse.json({ membership }, { status: 201 });
  }
);
