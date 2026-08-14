import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

// GET /api/notifications?since=<ISO timestamp> — the client polls this on
// an interval (e.g. every 15-30s) instead of holding a WebSocket open.
// This is the v1 real-time approach per the plan's open question #1:
// Postgres has nothing extra to run, and it's a straightforward upgrade
// path to a push channel (Pusher/Socket.io) later without changing the
// data model, since the client just switches from polling to subscribing.
export const GET = requireAuth(async (req, user) => {
  const { searchParams } = new URL(req.url);
  const since = searchParams.get("since");

  const notifications = await prisma.notification.findMany({
    where: {
      userId: user.id,
      ...(since ? { createdAt: { gt: new Date(since) } } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const unreadCount = await prisma.notification.count({
    where: { userId: user.id, readAt: null },
  });

  return NextResponse.json({ notifications, unreadCount });
});

const PatchSchema = z.object({
  notificationIds: z.array(z.string().cuid()).min(1).max(200),
});

// PATCH /api/notifications — mark a batch as read. Only the owner can
// mark their own notifications (userId filter, not just the id list).
export const PATCH = requireAuth(async (req, user) => {
  const body = await req.json().catch(() => null);
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  await prisma.notification.updateMany({
    where: { id: { in: parsed.data.notificationIds }, userId: user.id },
    data: { readAt: new Date() },
  });

  return NextResponse.json({ message: "Marked read" });
});
