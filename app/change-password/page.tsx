import { redirect } from "next/navigation";
import AuthForm from "@/app/components/AuthForm";
import { getCurrentUser } from "@/app/lib/auth";

export default async function ChangePasswordPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-slate-50 px-4 py-16">
      <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-8">
        <h1 className="text-3xl font-bold text-slate-900">Choose a new password</h1>
        <p className="mb-7 mt-2 text-slate-600">For security, replace your temporary password before continuing.</p>
        <AuthForm mode="change-password" />
      </div>
    </main>
  );
}
