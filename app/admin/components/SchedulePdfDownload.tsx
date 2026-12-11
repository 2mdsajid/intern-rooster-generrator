"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { SCHEDULE_DATA } from "@/app/lib/data";
import { exportSchedulesToPdf, exportSubdepartmentScheduleToPdf } from "@/app/lib/pdfGenerator";
import type { AllSchedules, DepartmentData } from "@/app/lib/types";
import { splitScheduleIntoBlocks } from "@/app/lib/schedule-blocks";

type CountryKey = keyof typeof SCHEDULE_DATA;

export default function SchedulePdfDownload({
  schedules,
  departmentData,
  selectedDepartment,
  countryKey,
}: {
  schedules: AllSchedules;
  departmentData: DepartmentData;
  selectedDepartment: string;
  countryKey: CountryKey;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"composite" | "individual">("composite");
  const [selectedSubdepartment, setSelectedSubdepartment] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [periodMode, setPeriodMode] = useState<"year" | "three-month">("year");
  const [periodIndex, setPeriodIndex] = useState(0);
  const subdepartments = useMemo(
    () => SCHEDULE_DATA[countryKey].departments.find((department) => department.name === selectedDepartment)?.subdepartments ?? [],
    [countryKey, selectedDepartment],
  );
  const periods = useMemo(() => splitScheduleIntoBlocks(schedules[selectedDepartment] ?? {}), [schedules, selectedDepartment]);
  const selectedPeriod = periods[periodIndex];

  useEffect(() => { setPeriodIndex(0); }, [selectedDepartment]);

  function openDialog() {
    setMode("composite");
    setPeriodMode("year");
    setPeriodIndex(0);
    setSelectedSubdepartment(subdepartments[0]?.name ?? "");
    setOpen(true);
  }

  async function downloadPdf() {
    if (downloading) return;
    setDownloading(true);
    try {
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const periodSchedule = periodMode === "three-month" && selectedPeriod ? selectedPeriod.schedule : null;
      const periodKeys = new Set(Object.keys(periodSchedule ?? {}));
      const filteredSchedules = periodSchedule
        ? Object.fromEntries(Object.entries(schedules).map(([department, schedule]) => [department, Object.fromEntries(Object.entries(schedule).filter(([weekRange]) => periodKeys.has(weekRange)))]))
        : schedules;
      const periodLabel = periodMode === "three-month" && selectedPeriod ? selectedPeriod.label : undefined;
      if (mode === "composite") {
        exportSchedulesToPdf(filteredSchedules, departmentData, periodLabel ? `Internship_Schedule_Block_${periodIndex + 1}.pdf` : "Internship_Schedule.pdf", periodLabel);
      } else {
        const definition = subdepartments.find((item) => item.name === selectedSubdepartment);
        const schedule = filteredSchedules[selectedDepartment];
        if (!definition || !schedule) return;
        exportSubdepartmentScheduleToPdf({
          department: selectedDepartment,
          subdepartment: definition.name,
          divisions: definition.divisions,
          schedule,
          periodLabel,
        });
      }
      setOpen(false);
    } finally {
      setDownloading(false);
    }
  }

  return <>
    <button type="button" onClick={openDialog} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-700">Download PDF</button>
    {open && typeof document !== "undefined" && createPortal(
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" role="presentation" onMouseDown={() => { if (!downloading) setOpen(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="pdf-dialog-title" onMouseDown={(event) => event.stopPropagation()} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <div><h2 id="pdf-dialog-title" className="text-xl font-bold text-slate-950">Download roster PDF</h2><p className="mt-1 text-sm text-slate-500">Choose the complete schedule or one {selectedDepartment} subdepartment.</p></div>
            <button type="button" disabled={downloading} onClick={() => setOpen(false)} className="rounded-lg px-2 py-1 text-xl text-slate-500 hover:bg-slate-100 disabled:opacity-50" aria-label="Close PDF dialog">×</button>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button type="button" disabled={downloading} onClick={() => setMode("composite")} className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${mode === "composite" ? "bg-white text-blue-700 shadow-sm" : "text-slate-600"}`}>Composite</button>
            <button type="button" disabled={downloading} onClick={() => setMode("individual")} className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${mode === "individual" ? "bg-white text-blue-700 shadow-sm" : "text-slate-600"}`}>Individual</button>
          </div>
          <div className="mt-5 rounded-xl border border-slate-200 p-4"><p className="text-sm font-semibold text-slate-800">Date range</p><div className="mt-3 grid grid-cols-2 gap-2"><button type="button" disabled={downloading} onClick={() => setPeriodMode("year")} className={`rounded-lg px-3 py-2 text-sm font-semibold ${periodMode === "year" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"}`}>Whole year</button><button type="button" disabled={downloading} onClick={() => setPeriodMode("three-month")} className={`rounded-lg px-3 py-2 text-sm font-semibold ${periodMode === "three-month" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"}`}>Three months</button></div>{periodMode === "three-month" && <label className="mt-3 block"><span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Select period</span><select value={periodIndex} disabled={downloading} onChange={(event) => setPeriodIndex(Number(event.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900">{periods.map((period) => <option key={period.index} value={period.index}>{period.label}</option>)}</select></label>}</div>
          {mode === "composite" ? <p className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">Downloads the existing complete rotational schedule PDF for all departments.</p> : <div className="mt-5"><p className="mb-2 text-sm font-semibold text-slate-700">Select subdepartment</p><div className="space-y-2">{subdepartments.map((item) => <label key={item.name} className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 ${selectedSubdepartment === item.name ? "border-blue-500 bg-blue-50" : "border-slate-200"}`}><span><span className="block font-semibold text-slate-900">{item.name}</span><span className="text-xs text-slate-500">{item.divisions.join(", ")}</span></span><input type="radio" disabled={downloading} name="subdepartment" value={item.name} checked={selectedSubdepartment === item.name} onChange={() => setSelectedSubdepartment(item.name)} /></label>)}</div></div>}
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" disabled={downloading} onClick={() => setOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">Cancel</button>
            <button type="button" onClick={() => void downloadPdf()} disabled={downloading || (mode === "individual" && !selectedSubdepartment)} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-wait disabled:bg-slate-400">{downloading ? "Preparing PDF..." : "Download PDF"}</button>
          </div>
        </section>
      </div>,
      document.body,
    )}
  </>;
}
