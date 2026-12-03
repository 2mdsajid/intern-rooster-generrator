"use client";

import { useActionState } from "react";
import { updateStudent } from "@/app/actions/students";
import { initialActionState } from "@/app/lib/action-state";
import SubmitButton from "@/app/components/SubmitButton";

type StudentValues = {
  id: number; name: string; email: string; registrationNo: string; region: string; phone: string; batch: string; rosterGroupTag: string; curriculum: string; joiningDate: string; expectedEndDate: string;
};

export default function StudentEditForm({ student }: { student: StudentValues }) {
  const [state, action] = useActionState(updateStudent, initialActionState);
  const fields: Array<[keyof StudentValues, string, string, boolean]> = [
    ["name", "Full name", "text", true], ["email", "Email", "email", true], ["registrationNo", "Registration number", "text", true], ["phone", "Phone", "tel", false], ["batch", "Batch", "text", false], ["rosterGroupTag", "Initial roster group tag", "text", false], ["joiningDate", "Joining date", "date", false], ["expectedEndDate", "Expected completion", "date", false],
  ];
  return <form action={action} className="rounded-xl border border-slate-200 bg-white p-6"><input type="hidden" name="id" value={student.id} /><div className="grid gap-4 sm:grid-cols-2">{fields.map(([name, label, type, required]) => <label key={name} className="block"><span className="mb-1 block text-sm font-medium text-slate-700">{label}</span><input name={name} type={type} required={required} defaultValue={String(student[name])} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900" /></label>)}<label><span className="mb-1 block text-sm font-medium text-slate-700">Region</span><select name="region" required defaultValue={student.region} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"><option value="NEPALI">Nepali</option><option value="INDIAN">Indian</option><option value="SAARC">SAARC</option></select></label><label><span className="mb-1 block text-sm font-medium text-slate-700">Curriculum</span><select name="curriculum" defaultValue={student.curriculum} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"><option value="">Not set</option><option value="NEPALI">Nepali</option><option value="INDIAN">Indian</option><option value="SAARC">SAARC</option></select></label></div>{state.error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}{state.success && <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">{state.success}</p>}<div className="mt-5 max-w-xs"><SubmitButton idle="Save profile" pending="Saving..." /></div></form>;
}
