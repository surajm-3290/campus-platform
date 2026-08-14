import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const roleNames = ["STUDENT", "FACULTY", "COORDINATOR", "ADMIN"] as const;
  const roles: Record<string, string> = {};
  for (const name of roleNames) {
    const role = await prisma.role.upsert({
      where: { name },
      create: { name },
      update: {},
    });
    roles[name] = role.id;
  }

  const cse = await prisma.department.upsert({
    where: { code: "CSE" },
    create: { name: "Computer Science & Engineering", code: "CSE" },
    update: {},
  });
  await prisma.department.upsert({
    where: { code: "ECE" },
    create: { name: "Electronics & Communication", code: "ECE" },
    update: {},
  });

  await prisma.course.upsert({
    where: { code: "CS201" },
    create: { code: "CS201", name: "Data Structures", departmentId: cse.id },
    update: {},
  });
  await prisma.course.upsert({
    where: { code: "CS301" },
    create: { code: "CS301", name: "Operating Systems", departmentId: cse.id },
    update: {},
  });

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@campus.edu";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe123!";

  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });
  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        name: "Platform Admin",
        email: adminEmail,
        passwordHash: await bcrypt.hash(adminPassword, 12),
        roleId: roles.ADMIN,
        emailVerified: new Date(),
      },
    });
    console.log(`Seeded admin: ${adminEmail} / ${adminPassword}`);
  } else {
    console.log(`Admin ${adminEmail} already exists, skipping.`);
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
