"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookOpen, Building2, CalendarDays, ClipboardCheck, Home, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, UserRound, Users, X } from "lucide-react";
import { logout } from "@/app/actions/auth";

type Role = "ADMIN" | "STUDENT";

const adminLinks = [
  { href: "/admin/dashboard", label: "Overview", icon: Home },
  { href: "/admin", label: "Roster generator", icon: CalendarDays, exact: true },
  { href: "/admin/students", label: "Students", icon: Users },
  { href: "/admin/departments", label: "Departments", icon: Building2 },
  { href: "/admin/leaves", label: "Leave requests", icon: ClipboardCheck },
  { href: "/admin/guide", label: "Admin guide", icon: BookOpen },
];

const studentLinks = [
  { href: "/student", label: "My dashboard", icon: Home, exact: true },
  { href: "/student/leave", label: "My leave", icon: ClipboardCheck },
  { href: "/", label: "Public roster", icon: Search },
];

export default function DashboardSidebar({ role, email }: { role: Role; email: string }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const links = role === "ADMIN" ? adminLinks : studentLinks;

  const SidebarContent = () => <>
    <div className={`flex h-20 items-center border-b border-slate-800 px-4 ${collapsed ? "justify-center" : "justify-between"}`}>
      {!collapsed && <Link href={role === "ADMIN" ? "/admin/dashboard" : "/student"} className="animate-fade-in"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-400">Manipal</p><p className="mt-1 font-bold text-white">Intern Roster</p></Link>}
      <button onClick={() => setCollapsed((value) => !value)} className="hidden rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white lg:block" aria-label="Toggle sidebar">{collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}</button>
      <button onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden" aria-label="Close menu"><X size={21} /></button>
    </div>
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
      {!collapsed && <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">{role === "ADMIN" ? "Administration" : "Student portal"}</p>}
      {links.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        const Icon = item.icon;
        return <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} title={collapsed ? item.label : undefined} className={`group flex items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${collapsed ? "justify-center" : "gap-3"} ${active ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white"}`}><Icon size={19} className="shrink-0 transition-transform duration-200 group-hover:scale-110" />{!collapsed && <span>{item.label}</span>}</Link>;
      })}
    </nav>
    <div className="border-t border-slate-800 p-3">
      <div className={`mb-2 flex items-center rounded-xl bg-slate-800/70 p-3 ${collapsed ? "justify-center" : "gap-3"}`}><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-500/20 text-blue-300"><UserRound size={18} /></div>{!collapsed && <div className="min-w-0"><p className="text-xs font-semibold text-white">{role === "ADMIN" ? "Administrator" : "Student"}</p><p className="truncate text-xs text-slate-400">{email}</p></div>}</div>
      <form action={logout}><button title={collapsed ? "Sign out" : undefined} className={`flex w-full items-center rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-red-500/10 hover:text-red-300 ${collapsed ? "justify-center" : "gap-3"}`}><LogOut size={18} />{!collapsed && "Sign out"}</button></form>
    </div>
  </>;

  return <>
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur lg:hidden"><div><p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Manipal</p><p className="font-bold text-slate-900">Intern Roster</p></div><button onClick={() => setMobileOpen(true)} className="rounded-lg border border-slate-200 p-2 text-slate-700" aria-label="Open menu"><Menu size={22} /></button></header>
    {mobileOpen && <button className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close menu overlay" />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-slate-950 transition-transform duration-300 lg:sticky lg:top-0 lg:z-30 lg:h-screen lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"} ${collapsed ? "lg:w-20" : "lg:w-72"}`}><SidebarContent /></aside>
  </>;
}
