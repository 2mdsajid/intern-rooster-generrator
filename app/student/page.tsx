import { requireRole } from "@/app/lib/auth";
import { getCachedStudent } from "@/app/lib/cms-data";
import { dateISOString, dateKey, formatDisplayDate, todayKey } from "@/app/lib/dates";
import { calculateStudentMetrics, isCurrentDuty } from "@/app/lib/student-metrics";
import RotationCalendar from "@/app/components/RotationCalendar";

export default async function StudentDashboard() {
  const user = await requireRole("STUDENT");
  const student = user.intern ? await getCachedStudent(user.intern.id) : null;
  if (!student) return <main className="p-8 text-center text-slate-600">Your student profile has not been linked. Contact an administrator.</main>;

  const currentDuty = student.duties.find((duty) => isCurrentDuty(duty));
  const nextDuty = student.duties.find((duty) => dateKey(duty.endDate) >= todayKey());
  const metrics = calculateStudentMetrics(student.duties, student.attendance);
  const calendarDuties = student.duties.map((duty) => ({ id: duty.id, startDate: dateISOString(duty.startDate), endDate: dateISOString(duty.endDate), department: duty.subunit.department.name, subunit: duty.subunit.name }));

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div><p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Student dashboard</p><h1 className="mt-1 text-3xl font-bold text-slate-900">Welcome, {student.name}</h1><p className="mt-1 text-slate-600">{student.registrationNo} · {student.region}</p></div>

        <section className="rounded-xl bg-blue-700 p-6 text-white">
          <p className="text-sm font-medium text-blue-100">Current posting</p>
          {currentDuty ? <><h2 className="mt-1 text-2xl font-bold">{currentDuty.subunit.department.name}</h2><p className="mt-1 text-blue-100">{currentDuty.subunit.name} · {formatDisplayDate(currentDuty.startDate)} – {formatDisplayDate(currentDuty.endDate)}</p></> : <p className="mt-2 text-lg">No active posting today.</p>}
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Present days</p><p className="mt-1 text-3xl font-bold text-slate-900">{metrics.presentDays}</p></div>
          <div className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Missed days</p><p className="mt-1 text-3xl font-bold text-red-700">{metrics.missedDays}</p></div>
          <div className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Approved leave</p><p className="mt-1 text-3xl font-bold text-amber-700">{metrics.approvedLeaveDays}</p></div>
          <div className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Scheduled days left</p><p className="mt-1 text-3xl font-bold text-blue-700">{metrics.remainingDays}</p></div>
        </section>

        <RotationCalendar duties={calendarDuties} initialDate={(currentDuty ?? nextDuty) ? dateISOString((currentDuty ?? nextDuty)!.startDate) : undefined} />
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="border-b border-slate-200 px-6 py-4"><h2 className="text-xl font-bold text-slate-900">Recent attendance</h2></div>{student.attendance.length === 0 ? <p className="p-6 text-slate-500">Attendance has not been marked yet.</p> : student.attendance.slice(0, 15).map((item) => <div key={item.id} className="flex items-center justify-between border-b border-slate-100 px-6 py-3 last:border-0"><span className="text-slate-700">{formatDisplayDate(item.date)}</span><span className="text-sm font-semibold text-slate-900">{item.status.replaceAll("_", " ")}</span></div>)}</section>
      </div>
    </main>
  );
}
