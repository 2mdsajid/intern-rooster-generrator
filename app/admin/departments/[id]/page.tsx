import Link from "next/link";
import { notFound } from "next/navigation";
import { markDailyAttendance } from "@/app/actions/attendance";
import { getCachedDailyRoster, getCachedDepartments } from "@/app/lib/cms-data";
import { todayKey } from "@/app/lib/dates";

const statuses = [
  ["PRESENT", "Present"], ["ABSENT", "Absent"], ["APPROVED_LEAVE", "Approved leave"], ["SICK_LEAVE", "Sick leave"], ["LATE", "Late"], ["HALF_DAY", "Half day"], ["MAKEUP", "Makeup duty"],
] as const;

export default async function DepartmentRosterPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ date?: string }> }) {
  const { id } = await params;
  const { date: rawDate } = await searchParams;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate ?? "") ? rawDate! : todayKey();
  const departmentId = Number(id);
  const departments = await getCachedDepartments();
  const department = departments.find((item) => item.id === departmentId);
  if (!department) notFound();
  const duties = await getCachedDailyRoster(departmentId, date);
  const uniqueDuties = [...new Map(duties.map((duty) => [duty.internId, duty])).values()];

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8"><div className="mx-auto max-w-7xl space-y-6">
      <Link href="/admin/departments" className="text-sm font-semibold text-blue-700 hover:underline">Back to departments</Link>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><h1 className="text-3xl font-bold text-slate-900">{department.name}</h1><p className="mt-1 text-slate-600">{uniqueDuties.length} interns scheduled on {date}</p></div>
        <form method="get" className="flex items-end gap-2"><label><span className="mb-1 block text-xs font-medium text-slate-600">Roster date</span><input type="date" name="date" defaultValue={date} className="rounded-lg border border-slate-300 px-3 py-2 text-slate-900" /></label><button className="rounded-lg bg-slate-800 px-4 py-2 text-white">View</button></form>
      </div>
      {uniqueDuties.length === 0 ? <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">No interns are posted to this department on this date.</div> : (
        <form action={markDailyAttendance} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <input type="hidden" name="date" value={date} /><input type="hidden" name="departmentId" value={departmentId} />
          <div className="overflow-x-auto"><table className="min-w-full divide-y divide-slate-200 text-sm"><thead className="bg-slate-50 text-left text-slate-600"><tr><th className="px-5 py-3">Intern</th><th className="px-5 py-3">Subunit</th><th className="px-5 py-3">Attendance</th><th className="px-5 py-3">Note</th></tr></thead><tbody className="divide-y divide-slate-100">
            {uniqueDuties.map((duty) => { const record = duty.intern.attendance[0]; return <tr key={duty.internId}><td className="px-5 py-4"><Link href={`/admin/students/${duty.internId}`} className="font-semibold text-blue-700 hover:underline">{duty.intern.name}</Link><p className="text-xs text-slate-500">{duty.intern.registrationNo}</p></td><td className="px-5 py-4 text-slate-700">{duty.subunit.name}</td><td className="px-5 py-4"><select name={`status_${duty.internId}`} defaultValue={record?.status ?? "PRESENT"} className="rounded-lg border border-slate-300 px-3 py-2 text-slate-900">{statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></td><td className="px-5 py-4"><input name={`note_${duty.internId}`} defaultValue={record?.note ?? ""} placeholder="Optional" className="w-full min-w-40 rounded-lg border border-slate-300 px-3 py-2 text-slate-900" /></td></tr>; })}
          </tbody></table></div><div className="flex justify-end border-t border-slate-200 p-4"><button className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700">Save attendance</button></div>
        </form>
      )}
    </div></main>
  );
}
