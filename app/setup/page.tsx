import { redirect } from "next/navigation";
import AuthForm from "@/app/components/AuthForm";
import prisma from "@/app/lib/prisma";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  if ((await prisma.user.count({ where: { role: "ADMIN" } })) > 0) redirect("/login");

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-slate-50 px-4 py-16">
      <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-8">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-blue-700">One-time setup</p>
        <h1 className="text-3xl font-bold text-slate-900">Create the administrator</h1>
        <p className="mb-7 mt-2 text-slate-600">This page closes automatically after the first administrator is created.</p>
        <AuthForm mode="setup" />
      </div>
    </main>
  );
}
