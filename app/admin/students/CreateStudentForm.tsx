"use client";

import { useActionState } from "react";
import { createStudent } from "@/app/actions/students";
import { initialActionState } from "@/app/lib/action-state";
import SubmitButton from "@/app/components/SubmitButton";

export default function CreateStudentForm() {
  const [state, action] = useActionState(createStudent, initialActionState);

  return (
    <form action={action} className="rounded-xl border border-slate-200 bg-white p-6">
      <h2 className="text-xl font-bold text-slate-900">Add student</h2>
      <p className="mb-5 mt-1 text-sm text-slate-600">A temporary password will be generated automatically.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          ["name", "Full name", "text", true],
          ["email", "Email", "email", true],
          ["registrationNo", "Registration number", "text", true],
          ["phone", "Phone (optional)", "tel", false],
          ["batch", "Batch (optional)", "text", false],
          ["rosterGroupTag", "Initial roster group tag (optional)", "text", false],
        ].map(([name, label, type, required]) => (
          <label className="block" key={String(name)}>
            <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
            <input name={String(name)} type={String(type)} required={Boolean(required)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          </label>
        ))}
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Region</span>
          <select name="region" required className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900">
            <option value="">Select region</option><option value="NEPALI">Nepali</option><option value="INDIAN">Indian</option><option value="SAARC">SAARC</option>
          </select>
        </label>
        <p className="self-end pb-2 text-xs text-slate-500 sm:col-span-2">Students with the same roster tag stay together during the initial automatic Group A–D assignment. You can still drag them individually afterward.</p>
      </div>
      {state.error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      {state.success && (
        <div className="mt-4 rounded-lg bg-green-50 p-4 text-sm text-green-800">
          <p>{state.success}</p>
          <p className="mt-2 font-mono text-lg font-bold tracking-wider">{state.temporaryPassword}</p>
        </div>
      )}
      <div className="mt-5 max-w-xs"><SubmitButton idle="Create student account" pending="Creating..." /></div>
    </form>
  );
}
