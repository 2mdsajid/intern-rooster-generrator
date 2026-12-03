import { requireRole } from "@/app/lib/auth";
import { getCachedStudent } from "@/app/lib/cms-data";
import { formatDisplayDate } from "@/app/lib/dates";
import LeaveRequestForm from "./LeaveRequestForm";

export default async function StudentLeavePage() {
  const user = await requireRole("STUDENT");
  const student = user.intern ? await getCachedStudent(user.intern.id) : null;
  return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8"><div className="mx-auto max-w-5xl space-y-6"><div><h1 className="text-3xl font-bold text-slate-900">My leave</h1><p className="mt-1 text-slate-600">Submit a request and follow its approval status.</p></div><LeaveRequestForm /><section className="overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="border-b border-slate-200 px-6 py-4"><h2 className="text-xl font-bold text-slate-900">Request history</h2></div>{!student?.leaveRequests.length ? <p className="p-6 text-slate-500">No leave requests submitted.</p> : <div className="divide-y divide-slate-100">{student.leaveRequests.map((leave) => <div key={leave.id} className="grid gap-2 px-6 py-4 sm:grid-cols-[1fr_1fr_auto]"><div><p className="font-semibold text-slate-900">{leave.type.replaceAll("_", " ")}</p><p className="text-sm text-slate-600">{leave.reason}</p></div><p className="text-sm text-slate-700">{formatDisplayDate(leave.startDate)} – {formatDisplayDate(leave.endDate)}</p><span className={`h-fit rounded-full px-3 py-1 text-xs font-bold ${leave.status === "APPROVED" ? "bg-green-100 text-green-700" : leave.status === "REJECTED" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>{leave.status}</span></div>)}</div>}</section></div></main>;
}
