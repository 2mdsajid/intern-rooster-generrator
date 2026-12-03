"use client";

import { useActionState } from "react";
import { changePassword, login, setupAdmin } from "@/app/actions/auth";
import { initialActionState } from "@/app/lib/action-state";
import SubmitButton from "./SubmitButton";

type Mode = "login" | "setup" | "change-password";

export default function AuthForm({ mode }: { mode: Mode }) {
  const action = mode === "login" ? login : mode === "setup" ? setupAdmin : changePassword;
  const [state, formAction] = useActionState(action, initialActionState);

  return (
    <form action={formAction} className="space-y-5">
      {(mode === "login" || mode === "setup") && (
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Email</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </label>
      )}

      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-700">
          {mode === "change-password" ? "New password" : "Password"}
        </span>
        <input
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          minLength={8}
          required
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
      </label>

      {mode !== "login" && (
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Confirm password</span>
          <input
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </label>
      )}

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}

      <SubmitButton
        idle={mode === "login" ? "Sign in" : mode === "setup" ? "Create administrator" : "Save new password"}
        pending={mode === "login" ? "Signing in..." : "Saving..."}
      />
    </form>
  );
}
