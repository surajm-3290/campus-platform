import { NextResponse } from "next/server";
import type { Session } from "next-auth";
import { auth } from "@/lib/auth";

export type Role = "STUDENT" | "FACULTY" | "COORDINATOR" | "ADMIN";

export type SessionUser = Session["user"];
export function requireRole<Ctx = undefined>(
  allowed: Role[],
  handler: (req: Request, user: SessionUser, ctx: Ctx) => Promise<Response>
) {
  return async (req: Request, ctx: Ctx): Promise<Response> => {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user;

    if (!allowed.includes(user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return handler(req, user, ctx);
  };
}

export function requireAuth<Ctx = undefined>(
  handler: (req: Request, user: SessionUser, ctx: Ctx) => Promise<Response>
) {
  return async (req: Request, ctx: Ctx): Promise<Response> => {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return handler(req, session.user, ctx);
  };
}
