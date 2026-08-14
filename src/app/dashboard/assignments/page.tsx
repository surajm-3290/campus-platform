import { auth } from "@/lib/auth";
import AssignmentsFaculty from "@/components/assignments/AssignmentsFaculty";
import AssignmentsStudent from "@/components/assignments/AssignmentsStudent";

export default async function AssignmentsPage() {
  const session = await auth();
  const role = session!.user.role as string;

  return (
    <div className="max-w-4xl">
      <span className="stamp mb-3 inline-flex">AS</span>
      <h1 className="font-display text-3xl mb-6">Assignments</h1>
      {role === "STUDENT" ? <AssignmentsStudent /> : <AssignmentsFaculty />}
    </div>
  );
}
