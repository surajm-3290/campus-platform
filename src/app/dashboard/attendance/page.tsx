import { auth } from "@/lib/auth";
import AttendanceFaculty from "@/components/attendance/AttendanceFaculty";
import AttendanceStudent from "@/components/attendance/AttendanceStudent";

export default async function AttendancePage() {
  const session = await auth();
  const role = session!.user.role as string;

  return (
    <div className="max-w-4xl">
      <span className="stamp mb-3 inline-flex">AT</span>
      <h1 className="font-display text-3xl mb-6">Attendance</h1>
      {role === "STUDENT" ? <AttendanceStudent /> : <AttendanceFaculty />}
    </div>
  );
}
