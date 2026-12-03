"use client";

import { useActionState } from "react";
import { requestLeave } from "@/app/actions/leaves";
import { initialActionState } from "@/app/lib/action-state";
import SubmitButton from "@/app/components/SubmitButton";

export default function LeaveRequestForm() {
  const [state, action] = useActionState(requestLeave, initialActionState);
  return <form action={action} className="rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-bold text-slate-900">Request leave</h2><div className="mt-5 grid gap-4 sm:grid-cols-2"><label><span className="mb-1 block text-sm font-medium text-slate-700">Start date</span><input type="date" name="startDate" required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900" /></label><label><span className="mb-1 block text-sm font-medium text-slate-700">End date</span><input type="date" name="endDate" required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900" /></label><label><span className="mb-1 block text-sm font-medium text-slate-700">Leave type</span><select name="type" required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"><option value="MEDICAL">Medical</option><option value="EMERGENCY">Emergency</option><option value="ACADEMIC">Academic</option><option value="OFFICIAL">Official</option><option value="PERSONAL">Personal</option></select></label><label className="sm:col-span-2"><span className="mb-1 block text-sm font-medium text-slate-700">Reason</span><textarea name="reason" rows={3} required minLength={5} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900" /></label></div>{state.error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}{state.success && <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">{state.success}</p>}<div className="mt-5 max-w-xs"><SubmitButton idle="Submit request" pending="Submitting..." /></div></form>;
}
