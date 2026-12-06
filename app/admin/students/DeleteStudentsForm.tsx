"use client";

import { useActionState, useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteStudents } from "@/app/actions/students";
import { initialActionState } from "@/app/lib/action-state";
import SubmitButton from "@/app/components/SubmitButton";

type DeleteScope = "ALL" | "UNASSIGNED" | "ASSIGNED";

const options: Array<{ value: DeleteScope; label: string; description: string }> = [
  { value: "UNASSIGNED", label: "Delete unassigned students", description: "Students who do not have any duty/posting." },
  { value: "ASSIGNED", label: "Delete assigned students", description: "Students who have at least one duty/posting." },
  { value: "ALL", label: "Delete all students", description: "Every student account, whether assigned or unassigned." },
];

export default function DeleteStudentsForm() {
  const [state, action] = useActionState(deleteStudents, initialActionState);
  const [scope, setScope] = useState<DeleteScope>("UNASSIGNED");
  const [confirmation, setConfirmation] = useState("");

  return (
    <section className="rounded-xl border border-red-200 bg-white p-6">
      <div className="flex items-start gap-3">
        <span className="rounded-lg bg-red-100 p-2 text-red-700"><Trash2 size={20} /></span>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Delete students</h2>
          <p className="mt-1 text-sm text-slate-600">This permanently deletes matching profiles, login accounts, attendance, leave requests, and duties.</p>
        </div>
      </div>

      <form action={action} className="mt-5 space-y-4">
        <fieldset className="grid gap-3 lg:grid-cols-3">
          <legend className="sr-only">Students to delete</legend>
          {options.map((option) => (
            <label key={option.value} className={`cursor-pointer rounded-lg border p-4 ${scope === option.value ? "border-red-500 bg-red-50 ring-2 ring-red-100" : "border-slate-200"}`}>
              <span className="flex items-start gap-3">
                <input type="radio" name="scope" value={option.value} checked={scope === option.value} onChange={() => setScope(option.value)} className="mt-1 h-4 w-4 text-red-600 focus:ring-red-500" />
                <span><span className="block font-semibold text-slate-900">{option.label}</span><span className="mt-1 block text-xs text-slate-600">{option.description}</span></span>
              </span>
            </label>
          ))}
        </fieldset>

        <label className="block max-w-md">
          <span className="mb-1 block text-sm font-medium text-slate-700">Type <strong>DELETE</strong> to confirm</span>
          <input name="confirmation" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="off" className="w-full rounded-lg border border-red-300 px-3 py-2 text-slate-900 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100" />
        </label>
        {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
        {state.success && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{state.success}</p>}
        <div className="max-w-xs">
          <SubmitButton idle="Permanently delete students" pending="Deleting..." disabled={confirmation.trim().toUpperCase() !== "DELETE"} />
        </div>
      </form>
    </section>
  );
}
