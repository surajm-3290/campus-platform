import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, requireAuth } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

const CreateSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().min(1).max(5000),
  startAt: z.string().datetime(),
  endAt: z.string().datetime(),
  capacity: z.number().int().positive(),
});

// POST /api/events — coordinator creates an event.
export const POST = requireRole(
  ["COORDINATOR", "ADMIN"],
  async (req, user) => {
    const body = await req.json().catch(() => null);
    const parsed = CreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    if (new Date(parsed.data.endAt) <= new Date(parsed.data.startAt)) {
      return NextResponse.json(
        { error: "endAt must be after startAt" },
        { status: 400 }
      );
    }

    const event = await prisma.event.create({
      data: {
        title: parsed.data.title,
        description: parsed.data.description,
        startAt: new Date(parsed.data.startAt),
        endAt: new Date(parsed.data.endAt),
        capacity: parsed.data.capacity,
        coordinatorId: user.id,
      },
    });

    return NextResponse.json({ event }, { status: 201 });
  }
);

// GET /api/events — public list (any authenticated user) with registration counts.
export const GET = requireAuth(async () => {
  const events = await prisma.event.findMany({
    orderBy: { startAt: "asc" },
    include: { _count: { select: { registrations: true } } },
  });
  return NextResponse.json({ events });
});
