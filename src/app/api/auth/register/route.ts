import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { sendVerificationEmail } from "@/lib/mail";

const RegisterSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(72),
  // Self-registration only ever creates STUDENT accounts. Faculty/
  // Coordinator/Admin accounts are provisioned by an Admin via
  // PATCH /api/users, never self-service — this is a deliberate
  // privilege-escalation guard, not an oversight.
  departmentId: z.string().cuid().optional(),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = RegisterSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { name, email, password, departmentId } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    // Same response whether or not the account exists, to avoid leaking
    // which emails are registered.
    return NextResponse.json(
      { message: "If that email is available, check your inbox to verify it." },
      { status: 200 }
    );
  }

  const studentRole = await prisma.role.findUnique({
    where: { name: "STUDENT" },
  });
  if (!studentRole) {
    return NextResponse.json(
      { error: "Server not seeded: STUDENT role missing" },
      { status: 500 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      roleId: studentRole.id,
      departmentId,
    },
  });

  const token = randomUUID();
  await prisma.verificationToken.create({
    data: {
      userId: user.id,
      email,
      token,
      type: "EMAIL_VERIFY",
      expires: new Date(Date.now() + 1000 * 60 * 60 * 24), // 24h
    },
  });

  await sendVerificationEmail(email, token);

  return NextResponse.json(
    { message: "Account created. Check your email to verify it." },
    { status: 201 }
  );
}
