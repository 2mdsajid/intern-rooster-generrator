// app/page.tsx

import PublicScheduleSearch from "./components/PublicScheduleSearch";

export default function HomePage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f7f9fc] px-4 pb-20 text-slate-900 sm:px-6 lg:px-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_5%,rgba(59,130,246,0.15),transparent_32%),radial-gradient(circle_at_85%_18%,rgba(99,102,241,0.13),transparent_30%),radial-gradient(circle_at_50%_85%,rgba(14,165,233,0.08),transparent_35%),linear-gradient(180deg,#f8faff_0%,#f5f8fc_48%,#f7f9fc_100%)]" />
      <div className="relative mx-auto max-w-6xl">
        <section className="pb-8 pt-12 sm:pb-10 sm:pt-20">
          <h1 className="max-w-3xl text-4xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-6xl">Find a student or department</h1>
        </section>
        <PublicScheduleSearch />
      </div>
    </main>
  );
}
