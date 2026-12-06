import Link from "next/link";
import { getCachedStudents } from "@/app/lib/cms-data";
import CreateStudentForm from "./CreateStudentForm";
import BulkStudentImport from "./BulkStudentImport";
import DeleteStudentsForm from "./DeleteStudentsForm";

export default async function StudentsPage() {
  const students = await getCachedStudents();

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Students</h1>
          <p className="mt-1 text-slate-600">Create login accounts and open individual student profiles.</p>
        </div>
        <CreateStudentForm />
        <BulkStudentImport />
        <DeleteStudentsForm />
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-4"><h2 className="text-xl font-bold text-slate-900">Student directory ({students.length})</h2></div>
          {students.length === 0 ? (
            <p className="p-6 text-slate-500">No student accounts have been created yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-slate-600"><tr><th className="px-6 py-3">Student</th><th className="px-6 py-3">Registration</th><th className="px-6 py-3">Region</th><th className="px-6 py-3">Roster tag</th><th className="px-6 py-3">Status</th><th className="px-6 py-3"></th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((student) => (
                    <tr key={student.id}>
                      <td className="px-6 py-4"><p className="font-semibold text-slate-900">{student.name}</p><p className="text-slate-500">{student.user?.email}</p></td>
                      <td className="px-6 py-4 text-slate-700">{student.registrationNo}</td>
                      <td className="px-6 py-4 text-slate-700">{student.region}</td>
                      <td className="px-6 py-4">{student.rosterGroupTag ? <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700">{student.rosterGroupTag}</span> : <span className="text-slate-400">—</span>}</td>
                      <td className="px-6 py-4"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${student.user?.isActive ? "bg-green-100 text-green-700" : "bg-slate-200 text-slate-600"}`}>{student.user?.isActive ? "Active" : "Inactive"}</span></td>
                      <td className="px-6 py-4 text-right"><Link href={`/admin/students/${student.id}`} className="font-semibold text-blue-700 hover:underline">View profile</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
