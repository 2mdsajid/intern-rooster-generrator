import Link from "next/link";
import { getCachedAdminSummary } from "@/app/lib/cms-data";
import { todayKey } from "@/app/lib/dates";

export default async function AdminDashboardPage() {
  const today = todayKey();
  const summary = await getCachedAdminSummary(today);
  const present = (summary.attendance.PRESENT ?? 0) + (summary.attendance.LATE ?? 0) + (summary.attendance.MAKEUP ?? 0);
  const absent = summary.attendance.ABSENT ?? 0;
  const leave = (summary.attendance.APPROVED_LEAVE ?? 0) + (summary.attendance.SICK_LEAVE ?? 0);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div><p className="text-sm font-semibold uppercase tracking-wide text-blue-700">{today}</p><h1 className="mt-1 text-3xl font-bold text-slate-900">CMS overview</h1><p className="mt-1 text-slate-600">Today’s students, attendance, departments, and requests.</p></div>
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {[["Active students", summary.activeStudents], ["Scheduled today", summary.scheduledToday], ["Present today", present], ["Absent today", absent], ["On leave today", leave], ["Pending leave", summary.pendingLeaves]].map(([label, value]) => (
            <div key={String(label)} className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">{label}</p><p className="mt-1 text-3xl font-bold text-slate-900">{value}</p></div>
          ))}
        </section>
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white"><div className="border-b border-slate-200 px-6 py-4"><h2 className="text-xl font-bold text-slate-900">Students by region</h2></div>{summary.regions.length === 0 ? <p className="p-6 text-slate-500">No regional profile data yet.</p> : <div className="divide-y divide-slate-100">{summary.regions.map((region) => <div key={region.name} className="flex justify-between px-6 py-3"><span className="text-slate-700">{region.name}</span><span className="font-bold text-slate-900">{region.count}</span></div>)}</div>}</div>
          <div className="rounded-xl border border-slate-200 bg-white"><div className="border-b border-slate-200 px-6 py-4"><h2 className="text-xl font-bold text-slate-900">Attendance summary</h2><p className="mt-1 text-sm text-slate-500">Scheduled interns count as present unless another status is recorded.</p></div><dl className="grid grid-cols-2 gap-4 p-6"><div><dt className="text-sm text-slate-500">Present</dt><dd className="text-2xl font-bold text-green-700">{present}</dd></div><div><dt className="text-sm text-slate-500">Absent</dt><dd className="text-2xl font-bold text-red-700">{absent}</dd></div><div><dt className="text-sm text-slate-500">Leave</dt><dd className="text-2xl font-bold text-amber-700">{leave}</dd></div><div><dt className="text-sm text-slate-500">Half day</dt><dd className="text-2xl font-bold text-slate-900">{summary.attendance.HALF_DAY ?? 0}</dd></div></dl></div>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4"><h2 className="text-xl font-bold text-slate-900">Students posted today</h2><Link href="/admin/departments" className="text-sm font-semibold text-blue-700 hover:underline">All departments</Link></div>
          {summary.departments.length === 0 ? <p className="p-6 text-slate-500">No published duties cover today.</p> : (
            <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
              {summary.departments.map((department) => <Link key={department.id} href={`/admin/departments/${department.id}?date=${today}`} className="rounded-lg border border-slate-200 p-4 hover:border-blue-400"><p className="font-semibold text-slate-900">{department.name}</p><p className="mt-1 text-sm text-slate-600">{department.count} intern{department.count === 1 ? "" : "s"}</p></Link>)}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
