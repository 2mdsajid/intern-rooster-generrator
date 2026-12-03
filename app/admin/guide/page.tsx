import { Building2, CalendarCheck, CheckCircle2, ClipboardCheck, LockKeyhole, Users } from "lucide-react";

const steps = [
  { title: "Add every student", icon: Users, text: "Create student accounts first. Assign each student exactly one region: Nepali, Indian, or SAARC. Only active students appear in the generator." },
  { title: "Choose the region", icon: Building2, text: "Open the roster generator and select a region. The CMS loads the registered students for that region automatically." },
  { title: "Balance four groups", icon: ClipboardCheck, text: "Students are distributed evenly into Groups A, B, C, and D. Drag a student card between columns to make the final grouping." },
  { title: "Generate rotations", icon: CalendarCheck, text: "Choose the first rotation date. The established weekly subunit allocation and rotation algorithm generates every group together." },
  { title: "Review carefully", icon: CheckCircle2, text: "Review department tables and make any final cell adjustments. You can still export the preview to Excel before saving." },
  { title: "Save and lock", icon: LockKeyhole, text: "Permanent save can be used once per region. The database locks the batch and prevents regeneration, editing, or overwriting." },
];

export default function AdminGuidePage() {
  return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8"><div className="mx-auto max-w-6xl">
    <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-600">Workflow guide</p>
    <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">From student accounts to a safe, editable roster</h1>
    <p className="mt-3 max-w-2xl text-slate-600">Complete these steps in order. Saved rosters can be updated when students join or groups change, while completed duty history remains protected.</p>
    <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{steps.map((step, index) => { const Icon = step.icon; return <section key={step.title} className="group rounded-2xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-300"><div className="flex items-center justify-between"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 transition group-hover:bg-blue-600 group-hover:text-white"><Icon size={21} /></div><span className="text-sm font-bold text-slate-300">0{index + 1}</span></div><h2 className="mt-5 text-lg font-bold text-slate-900">{step.title}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{step.text}</p></section>; })}</div>
    <div className="mt-8 rounded-2xl border border-blue-200 bg-blue-50 p-6"><div className="flex gap-4"><LockKeyhole className="mt-0.5 shrink-0 text-blue-700" /><div><h2 className="font-bold text-blue-950">History stays protected</h2><p className="mt-1 text-sm leading-6 text-blue-900">After saving, you can add newly registered students or move students between groups. Updates start tomorrow, so completed duty days and attendance records are never regenerated.</p></div></div></div>
  </div></main>;
}
