import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function DashboardHome() {
  const session = await auth();
  const user = session!.user;

  const notices = await prisma.notice.findMany({
    where: {
      OR: [
        { targetRole: null, targetDepartmentId: null },
        { targetRole: user.role, targetDepartmentId: null },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return (
    <div className="max-w-3xl">
      <p className="font-mono-label text-xs text-[var(--stamp)] mb-2">
        {new Date().toLocaleDateString(undefined, {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        })}
      </p>
      <h1 className="font-display text-3xl mb-1">Welcome, {user.name}</h1>
      <p className="text-sm text-[var(--ink-soft)] mb-8">
        Signed in as {user.role.toLowerCase()}.
      </p>

      <section>
        <h2 className="font-display text-xl mb-3">Recent notices</h2>
        {notices.length === 0 ? (
          <p className="text-sm text-[var(--ink-soft)]">
            No notices yet — nothing has been posted for your role.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {notices.map((n) => (
              <li key={n.id} className="card p-4">
                <p className="font-medium">{n.title}</p>
                <p className="text-sm text-[var(--ink-soft)] mt-1">{n.body}</p>
                <p className="text-xs text-[var(--ink-soft)] mt-2 font-mono-label">
                  {n.createdAt.toLocaleDateString()}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
