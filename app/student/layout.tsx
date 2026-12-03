import { requireRole } from "@/app/lib/auth";
import DashboardSidebar from "@/app/components/DashboardSidebar";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("STUDENT");
  return <div className="min-h-screen bg-slate-50 lg:flex"><DashboardSidebar role="STUDENT" email={user.email} /><div className="min-w-0 flex-1 animate-page-in">{children}</div></div>;
}
