import Link from "next/link";
import { getCachedDepartments } from "@/app/lib/cms-data";
import { todayKey } from "@/app/lib/dates";

export default async function DepartmentsPage() {
  const departments = await getCachedDepartments();
  const today = todayKey();
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8"><div className="mx-auto max-w-6xl space-y-6">
      <div><h1 className="text-3xl font-bold text-slate-900">Departments</h1><p className="mt-1 text-slate-600">Open a department to see interns posted on any date and record attendance.</p></div>
      {departments.length === 0 ? <div className="rounded-xl border border-slate-200 bg-white p-6 text-slate-500">Departments appear after a generated schedule is saved.</div> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{departments.map((department) => (
        <Link key={department.id} href={`/admin/departments/${department.id}?date=${today}`} className="rounded-xl border border-slate-200 bg-white p-6 hover:border-blue-400"><h2 className="text-xl font-bold text-slate-900">{department.name}</h2><p className="mt-2 text-sm text-slate-600">{department.subunits.length} subunits</p><p className="mt-4 text-sm font-semibold text-blue-700">Open daily roster</p></Link>
      ))}</div>}
    </div></main>
  );
}
