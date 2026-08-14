import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/audit";

export const GET = requireRole(["ADMIN"], async () => {
  const settings = await prisma.setting.findMany({ orderBy: { key: "asc" } });
  return NextResponse.json({ settings });
});

const PatchSchema = z.object({
  key: z.string().min(1).max(100),
  value: z.string().max(2000),
});

export const PATCH = requireRole(["ADMIN"], async (req, admin) => {
  const body = await req.json().catch(() => null);
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const setting = await prisma.$transaction(async (tx) => {
    const s = await tx.setting.upsert({
      where: { key: parsed.data.key },
      create: {
        key: parsed.data.key,
        value: parsed.data.value,
        updatedById: admin.id,
      },
      update: { value: parsed.data.value, updatedById: admin.id },
    });
    await logActivity(
      {
        userId: admin.id,
        action: "SETTING_UPDATE",
        entityType: "Setting",
        entityId: s.id,
        metadata: { key: parsed.data.key, value: parsed.data.value },
      },
      tx
    );
    return s;
  });

  return NextResponse.json({ setting });
});
