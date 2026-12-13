"use client";

import Link from "next/link";
import { Home, Info, Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import BrandMark from "./BrandMark";

const links = [
  { href: "/", label: "Home", icon: Home },
  { href: "/about", label: "About", icon: Info },
];

export default function PublicHomeShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const navigation = (layout: "horizontal" | "vertical") => (
    <nav
      aria-label="Main navigation"
      className={layout === "horizontal" ? "flex items-center gap-1" : "space-y-1"}
    >
      {links.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              active
                ? "bg-slate-100 text-slate-950"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
            }`}
          >
            <Icon size={17} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-slate-950">
            <BrandMark size={26} />
            Manipal Interns
          </Link>

          <div className="hidden sm:block xl:hidden">{navigation("horizontal")}</div>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="rounded-md p-2 text-slate-600 hover:bg-slate-100 sm:hidden"
            aria-label="Toggle navigation"
            aria-expanded={open}
            aria-controls="mobile-navigation"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {open && (
          <div id="mobile-navigation" className="border-t border-slate-200 px-4 py-3 sm:hidden">
            {navigation("vertical")}
          </div>
        )}
      </header>

      <div className="mx-auto flex max-w-7xl">
        <aside className="hidden min-h-[calc(100vh-3.5rem)] w-52 shrink-0 border-r border-slate-200 bg-white p-3 xl:block">
          {navigation("vertical")}
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
