import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, requireRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

export const GET = requireAuth(async () => {
  const courses = await prisma.course.findMany({
    include: { department: { select: { name: true, code: true } } },
    orderBy: { code: "asc" },
  });
  return NextResponse.json({ courses });
});

const CreateSchema = z.object({
  code: z.string().min(2).max(20),
  name: z.string().min(2).max(200),
  departmentId: z.string().cuid(),
});

export const POST = requireRole(["ADMIN"], async (req) => {
  const body = await req.json().catch(() => null);
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const course = await prisma.course.create({ data: parsed.data });
  return NextResponse.json({ course }, { status: 201 });
});
