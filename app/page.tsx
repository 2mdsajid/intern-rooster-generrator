// app/page.tsx

import PublicScheduleSearch from "./components/PublicScheduleSearch";
import PublicHomeShell from "./components/PublicHomeShell";

export default function HomePage() {
  return (
    <PublicHomeShell><main className="min-h-[calc(100vh-3.5rem)] px-4 pb-16 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <section className="pb-5 pt-8 sm:pt-10">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Find an intern schedule</h1>
          <p className="mt-1 text-sm text-slate-500">Search by student or browse departments.</p>
        </section>
        <PublicScheduleSearch />
      </div>
    </main></PublicHomeShell>
  );
}
