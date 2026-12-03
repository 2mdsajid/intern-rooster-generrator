import Link from "next/link";
import { redirect } from "next/navigation";
import AuthForm from "@/app/components/AuthForm";
import { getCurrentUser } from "@/app/lib/auth";
import prisma from "@/app/lib/prisma";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.mustChangePassword ? "/change-password" : user.role === "ADMIN" ? "/admin" : "/student");
  const hasAdmin = (await prisma.user.count({ where: { role: "ADMIN" } })) > 0;

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-slate-50 px-4 py-16">
      <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-8">
        <h1 className="text-3xl font-bold text-slate-900">Sign in</h1>
        <p className="mb-7 mt-2 text-slate-600">Use the email and password provided by your administrator.</p>
        <AuthForm mode="login" />
        {!hasAdmin && (
          <p className="mt-6 text-center text-sm text-slate-600">
            New installation? <Link href="/setup" className="font-medium text-blue-700 hover:underline">Create the first administrator</Link>
          </p>
        )}
      </div>
    </main>
  );
}
