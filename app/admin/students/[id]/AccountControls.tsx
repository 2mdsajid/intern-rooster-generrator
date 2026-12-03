"use client";

import { useActionState } from "react";
import { resetStudentPassword } from "@/app/actions/students";
import { initialActionState } from "@/app/lib/action-state";
import SubmitButton from "@/app/components/SubmitButton";

export default function AccountControls({ id }: { id: number }) {
  const [state, action] = useActionState(resetStudentPassword, initialActionState);
  return <form action={action} className="rounded-xl border border-slate-200 bg-white p-5"><input type="hidden" name="id" value={id} /><h3 className="font-bold text-slate-900">Reset student password</h3><p className="mb-4 mt-1 text-sm text-slate-600">This signs the student out and creates a new one-time password.</p>{state.error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}{state.success && <div className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800"><p>{state.success}</p><p className="mt-2 font-mono text-lg font-bold tracking-wider">{state.temporaryPassword}</p></div>}<SubmitButton idle="Generate temporary password" pending="Resetting..." /></form>;
}
