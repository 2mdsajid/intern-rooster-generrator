"use client";

import Link from "next/link";
import { Home, Info, Menu, X } from "lucide-react";
import { useState } from "react";
import BrandMark from "./BrandMark";

const links = [
  { href: "/", label: "Home", icon: Home },
  { href: "/about", label: "About", icon: Info },
];

export default function PublicHomeShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const navigation = <nav className="space-y-1">{links.map((item) => { const Icon = item.icon; return <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-950"><Icon size={17} />{item.label}</Link>; })}</nav>;

  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
      <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-slate-950"><BrandMark size={26} />Manipal Interns</Link>
      <button type="button" onClick={() => setOpen((value) => !value)} className="rounded-md p-2 text-slate-600 hover:bg-slate-100 md:hidden" aria-label="Toggle navigation">{open ? <X size={20} /> : <Menu size={20} />}</button>
    </header>
    {open && <button type="button" aria-label="Close navigation" onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-slate-950/25 md:hidden" />}
    <aside className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-slate-200 bg-white p-4 transition-transform md:hidden ${open ? "translate-x-0" : "-translate-x-full"}`}><div className="mb-6 flex items-center justify-between"><Link href="/" onClick={() => setOpen(false)} className="flex items-center gap-2 font-semibold text-slate-950"><BrandMark size={26} />Manipal Interns</Link><button type="button" onClick={() => setOpen(false)} className="rounded-md p-2 text-slate-600 hover:bg-slate-100" aria-label="Close navigation"><X size={20} /></button></div>{navigation}</aside>
    <div className="mx-auto flex max-w-7xl">
      <aside className="hidden min-h-[calc(100vh-3.5rem)] w-52 shrink-0 border-r border-slate-200 bg-white p-3 md:block">{navigation}</aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  </div>;
}
