import { NextResponse } from "next/server";
import { requireRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { signQrToken } from "@/lib/qr";

// POST /api/events/:id/register — student registers, capacity-checked
// inside a transaction so two concurrent registrations can't both squeak
// past a nearly-full event.
export const POST = requireRole(
  ["STUDENT"],
  async (_req, user, ctx: { params: Promise<{ id: string }> }) => {
    const { id: eventId } = await ctx.params;

    try {
      const registration = await prisma.$transaction(async (tx) => {
        const event = await tx.event.findUnique({ where: { id: eventId } });
        if (!event) throw new Error("NOT_FOUND");

        const count = await tx.registration.count({
          where: { eventId, status: { not: "CANCELLED" } },
        });
        if (count >= event.capacity) throw new Error("FULL");

        const existing = await tx.registration.findUnique({
          where: { eventId_studentId: { eventId, studentId: user.id } },
        });
        if (existing) throw new Error("ALREADY_REGISTERED");

        // Create first to get the row id, then set the signed token.
        const created = await tx.registration.create({
          data: {
            eventId,
            studentId: user.id,
            qrCodeToken: "", // placeholder, set below
          },
        });
        const token = signQrToken(eventId, created.id);
        return tx.registration.update({
          where: { id: created.id },
          data: { qrCodeToken: token },
        });
      });

      return NextResponse.json({ registration }, { status: 201 });
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      if (message === "NOT_FOUND")
        return NextResponse.json({ error: "Event not found" }, { status: 404 });
      if (message === "FULL")
        return NextResponse.json({ error: "Event is full" }, { status: 409 });
      if (message === "ALREADY_REGISTERED")
        return NextResponse.json(
          { error: "Already registered" },
          { status: 409 }
        );
      throw err;
    }
  }
);
