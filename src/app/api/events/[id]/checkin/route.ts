import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { verifyQrToken } from "@/lib/qr";
import { logActivity } from "@/lib/audit";

const ScanSchema = z.object({ token: z.string().min(1) });

// POST /api/events/:id/checkin — coordinator scans a student's QR ticket.
export const POST = requireRole(
  ["COORDINATOR", "ADMIN"],
  async (req, user, ctx: { params: Promise<{ id: string }> }) => {
    const { id: eventId } = await ctx.params;
    const body = await req.json().catch(() => null);
    const parsed = ScanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const verified = verifyQrToken(parsed.data.token);
    if (!verified || verified.eventId !== eventId) {
      return NextResponse.json(
        { error: "Invalid or forged ticket" },
        { status: 400 }
      );
    }

    const registration = await prisma.registration.findUnique({
      where: { id: verified.registrationId },
      include: { student: { select: { name: true, email: true } } },
    });

    if (!registration || registration.eventId !== eventId) {
      return NextResponse.json(
        { error: "Registration not found" },
        { status: 404 }
      );
    }
    if (registration.status === "CHECKED_IN") {
      return NextResponse.json(
        { error: "Already checked in", checkedInAt: registration.checkedInAt },
        { status: 409 }
      );
    }
    if (registration.status === "CANCELLED") {
      return NextResponse.json(
        { error: "Registration was cancelled" },
        { status: 409 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const r = await tx.registration.update({
        where: { id: registration.id },
        data: { status: "CHECKED_IN", checkedInAt: new Date() },
      });
      await logActivity(
        {
          userId: user.id,
          action: "EVENT_CHECKIN",
          entityType: "Registration",
          entityId: r.id,
          metadata: { eventId, studentId: registration.studentId },
        },
        tx
      );
      return r;
    });

    return NextResponse.json({
      registration: updated,
      student: registration.student,
    });
  }
);
