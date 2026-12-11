// app/about/page.tsx
import PublicHomeShell from "../components/PublicHomeShell";

export default function AboutPage() {
    return (
      <PublicHomeShell><main className="min-h-[calc(100vh-3.5rem)] bg-slate-50 px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950">About Manipal Interns</h1>
          <div className="mt-6 space-y-4 border-t border-slate-200 pt-6 text-sm leading-7 text-slate-600">
            <p>This portal provides electronically generated internship schedules for convenient reference.</p>
            <p className="border-l-2 border-amber-500 pl-4 font-medium text-slate-800">This is an electronically generated schedule. Always refer to the official noticeboard of the respective department for the actual schedule.</p>
          </div>
        </div>
      </main></PublicHomeShell>
    );
  }
