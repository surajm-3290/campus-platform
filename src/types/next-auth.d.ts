import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "STUDENT" | "FACULTY" | "COORDINATOR" | "ADMIN";
      departmentId: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    role?: "STUDENT" | "FACULTY" | "COORDINATOR" | "ADMIN";
    departmentId?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: "STUDENT" | "FACULTY" | "COORDINATOR" | "ADMIN";
    departmentId?: string | null;
  }
}
