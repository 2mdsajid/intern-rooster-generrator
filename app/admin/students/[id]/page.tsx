import Link from "next/link";
import { notFound } from "next/navigation";
import { getCachedStudent } from "@/app/lib/cms-data";
import { dateISOString, dateKey, formatDisplayDate, todayKey } from "@/app/lib/dates";
import { calculateStudentMetrics, isCurrentDuty } from "@/app/lib/student-metrics";
import { toggleStudentActive } from "@/app/actions/students";
import AccountControls from "./AccountControls";
import RotationCalendar from "@/app/components/RotationCalendar";

export default async function AdminStudentProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const student = await getCachedStudent(Number(id));
  if (!student) notFound();

  const currentDuty = student.duties.find((duty) => isCurrentDuty(duty));
  const nextDuty = student.duties.find((duty) => dateKey(duty.endDate) >= todayKey());
  const metrics = calculateStudentMetrics(student.duties, student.attendance);
  const calendarDuties = student.duties.map((duty) => ({
    id: duty.id,
    startDate: dateISOString(duty.startDate),
    endDate: dateISOString(duty.endDate),
    department: duty.subunit.department.name,
    subunit: duty.subunit.name,
  }));

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <Link href="/admin/students" className="text-sm font-semibold text-blue-700 hover:underline">Back to students</Link>
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div><h1 className="text-3xl font-bold text-slate-900">{student.name}</h1><p className="mt-1 text-slate-600">{student.user?.email}</p></div>
            <div className="flex flex-wrap gap-2"><Link href={`/admin/students/${student.id}/edit`} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Edit profile</Link><form action={toggleStudentActive}><input type="hidden" name="id" value={student.id} /><button className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">{student.user?.isActive ? "Deactivate" : "Activate"}</button></form></div>
          </div>
          <dl className="mt-6 grid gap-4 border-t border-slate-200 pt-6 sm:grid-cols-3 lg:grid-cols-5">
            <div><dt className="text-sm text-slate-500">Registration number</dt><dd className="mt-1 font-semibold text-slate-900">{student.registrationNo ?? "Not set"}</dd></div>
            <div><dt className="text-sm text-slate-500">Region</dt><dd className="mt-1 font-semibold text-slate-900">{student.region ?? "Not set"}</dd></div>
            <div><dt className="text-sm text-slate-500">Batch</dt><dd className="mt-1 font-semibold text-slate-900">{student.batch ?? "Not set"}</dd></div>
            <div><dt className="text-sm text-slate-500">Roster group tag</dt><dd className="mt-1 font-semibold text-slate-900">{student.rosterGroupTag ?? "Not set"}</dd></div>
            <div><dt className="text-sm text-slate-500">Curriculum</dt><dd className="mt-1 font-semibold text-slate-900">{student.curriculum ?? "Not set"}</dd></div>
            <div><dt className="text-sm text-slate-500">Phone</dt><dd className="mt-1 font-semibold text-slate-900">{student.phone ?? "Not set"}</dd></div>
          </dl>
        </section>

        <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-blue-700 via-blue-700 to-indigo-800 p-6 text-white shadow-lg shadow-blue-900/10">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-100">Currently posted</p>
          {currentDuty ? (
            <div className="mt-3 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div><h2 className="text-3xl font-bold">{currentDuty.subunit.department.name}</h2><p className="mt-2 text-lg text-blue-100">{currentDuty.subunit.name}</p></div>
              <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-medium text-blue-50 backdrop-blur"><p>{formatDisplayDate(currentDuty.startDate)} – {formatDisplayDate(currentDuty.endDate)}</p><p className="mt-1 text-xs text-blue-200">Active rotation</p></div>
            </div>
          ) : (
            <div className="mt-3"><h2 className="text-2xl font-bold">No active posting today</h2>{nextDuty && <p className="mt-2 text-blue-100">Next: {nextDuty.subunit.department.name} / {nextDuty.subunit.name}, starting {formatDisplayDate(nextDuty.startDate)}</p>}</div>
          )}
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Present days</p><p className="mt-1 text-3xl font-bold text-slate-900">{metrics.presentDays}</p></div>
          <div className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Missed days</p><p className="mt-1 text-3xl font-bold text-red-700">{metrics.missedDays}</p></div>
          <div className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Approved leave</p><p className="mt-1 text-3xl font-bold text-amber-700">{metrics.approvedLeaveDays}</p></div>
          <div className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Scheduled days left</p><p className="mt-1 text-3xl font-bold text-blue-700">{metrics.remainingDays}</p></div>
        </section>

        <RotationCalendar duties={calendarDuties} initialDate={(currentDuty ?? nextDuty) ? dateISOString((currentDuty ?? nextDuty)!.startDate) : undefined} />
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="border-b border-slate-200 px-6 py-4"><h2 className="text-xl font-bold text-slate-900">Recent attendance</h2></div>{student.attendance.length === 0 ? <p className="p-6 text-slate-500">No attendance has been marked.</p> : <div className="divide-y divide-slate-100">{student.attendance.slice(0, 12).map((item) => <div key={item.id} className="flex items-center justify-between px-6 py-3"><span className="text-slate-700">{formatDisplayDate(item.date)}</span><span className="text-sm font-semibold text-slate-900">{item.status.replaceAll("_", " ")}</span></div>)}</div>}</section>
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="border-b border-slate-200 px-6 py-4"><h2 className="text-xl font-bold text-slate-900">Leave history</h2></div>{student.leaveRequests.length === 0 ? <p className="p-6 text-slate-500">No leave requests.</p> : <div className="divide-y divide-slate-100">{student.leaveRequests.slice(0, 12).map((leave) => <div key={leave.id} className="px-6 py-3"><div className="flex justify-between gap-3"><span className="font-medium text-slate-800">{leave.type}</span><span className="text-xs font-bold text-slate-600">{leave.status}</span></div><p className="mt-1 text-sm text-slate-500">{formatDisplayDate(leave.startDate)} – {formatDisplayDate(leave.endDate)}</p></div>)}</div>}</section>
        </div>
        <AccountControls id={student.id} />
      </div>
    </main>
  );
}
