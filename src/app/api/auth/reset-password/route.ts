import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/mail";

const RequestSchema = z.object({ email: z.string().email() });
const CompleteSchema = z.object({
  token: z.string().uuid(),
  password: z.string().min(8).max(72),
});

// POST { email } -> sends reset link
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });

  // Always return 200 regardless of whether the user exists, to avoid
  // leaking account existence via response timing/shape.
  if (user) {
    const token = randomUUID();
    await prisma.verificationToken.create({
      data: {
        userId: user.id,
        email: user.email,
        token,
        type: "PASSWORD_RESET",
        expires: new Date(Date.now() + 1000 * 60 * 60), // 1h
      },
    });
    await sendPasswordResetEmail(user.email, token);
  }

  return NextResponse.json({
    message: "If that account exists, a reset link has been sent.",
  });
}

// PATCH { token, password } -> completes the reset
export async function PATCH(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = CompleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { token, password } = parsed.data;
  const record = await prisma.verificationToken.findUnique({ where: { token } });

  if (!record || record.type !== "PASSWORD_RESET" || record.expires < new Date()) {
    return NextResponse.json(
      { error: "Invalid or expired token" },
      { status: 400 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.$transaction([
    prisma.user.update({
      where: { email: record.email },
      data: { passwordHash },
    }),
    prisma.verificationToken.delete({ where: { token } }),
  ]);

  return NextResponse.json({ message: "Password updated." });
}
