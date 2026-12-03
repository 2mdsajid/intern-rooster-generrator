"use client";

import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

export type RotationCalendarDuty = {
  id: number;
  startDate: string;
  endDate: string;
  department: string;
  subunit: string;
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
function dayKey(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function todayKey() {
  const now = new Date();
  return dayKey(now.getFullYear(), now.getMonth(), now.getDate());
}

const DEPARTMENT_COLORS = [
  "border-blue-300 bg-blue-100 text-blue-900",
  "border-emerald-300 bg-emerald-100 text-emerald-900",
  "border-violet-300 bg-violet-100 text-violet-900",
  "border-amber-300 bg-amber-100 text-amber-900",
  "border-rose-300 bg-rose-100 text-rose-900",
  "border-cyan-300 bg-cyan-100 text-cyan-900",
  "border-orange-300 bg-orange-100 text-orange-900",
  "border-fuchsia-300 bg-fuchsia-100 text-fuchsia-900",
  "border-lime-300 bg-lime-100 text-lime-900",
  "border-teal-300 bg-teal-100 text-teal-900",
];

function departmentColor(name: string) {
  const configuredColors: Record<string, string> = {
    MEDICINE: DEPARTMENT_COLORS[0],
    SURGERY: DEPARTMENT_COLORS[1],
    OBG: DEPARTMENT_COLORS[2],
    ALLIED: DEPARTMENT_COLORS[3],
  };
  if (configuredColors[name.toUpperCase()]) return configuredColors[name.toUpperCase()];
  let hash = 0;
  for (const character of name) hash = ((hash << 5) - hash + character.charCodeAt(0)) | 0;
  return DEPARTMENT_COLORS[Math.abs(hash) % DEPARTMENT_COLORS.length];
}

export default function RotationCalendar({ duties, initialDate, showNavigation = true, title = "Rotation calendar" }: { duties: RotationCalendarDuty[]; initialDate?: string; showNavigation?: boolean; title?: string }) {
  const startingDate = initialDate ? new Date(initialDate) : duties[0] ? new Date(duties[0].startDate) : new Date();
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(Date.UTC(startingDate.getUTCFullYear(), startingDate.getUTCMonth(), 1)));
  const [selectedDay, setSelectedDay] = useState(() => {
    const now = new Date();
    return now.getUTCFullYear() === startingDate.getUTCFullYear() && now.getUTCMonth() === startingDate.getUTCMonth() ? now.getUTCDate() : 1;
  });
  const year = visibleMonth.getUTCFullYear();
  const month = visibleMonth.getUTCMonth();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const mondayOffset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const totalCells = Math.ceil((mondayOffset + daysInMonth) / 7) * 7;
  const currentDay = todayKey();

  const dutiesByDay = useMemo(() => {
    const result = new Map<string, RotationCalendarDuty[]>();
    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = dayKey(year, month, day);
      result.set(key, duties.filter((duty) => duty.startDate.slice(0, 10) <= key && duty.endDate.slice(0, 10) >= key));
    }
    return result;
  }, [duties, daysInMonth, month, year]);

  function changeMonth(offset: number) {
    const next = new Date(Date.UTC(year, month + offset, 1));
    const now = new Date();
    setVisibleMonth(next);
    setSelectedDay(now.getUTCFullYear() === next.getUTCFullYear() && now.getUTCMonth() === next.getUTCMonth() ? now.getUTCDate() : 1);
  }

  return (
    <section className="overflow-hidden rounded-3xl border border-white/80 bg-white/90 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.35)] backdrop-blur-xl">
      <div className="flex flex-col gap-4 border-b border-slate-200/80 px-5 py-5 sm:flex-row sm:items-center sm:justify-between md:px-7">
        <div className="flex items-center gap-3">
          <span className="rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 p-3 text-blue-700 ring-1 ring-blue-100"><CalendarDays size={22} /></span>
          <div><h2 className="text-xl font-semibold tracking-tight text-slate-950">{title}</h2><p className="text-sm text-slate-500">Department and unit assignments by day</p></div>
        </div>
        <div className="flex items-center justify-between gap-2 sm:justify-end">
          {showNavigation && <button type="button" onClick={() => changeMonth(-1)} aria-label="Previous month" className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"><ChevronLeft size={18} /></button>}
          <p className="min-w-40 text-center font-semibold tracking-tight text-slate-900">{visibleMonth.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}</p>
          {showNavigation && <button type="button" onClick={() => changeMonth(1)} aria-label="Next month" className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"><ChevronRight size={18} /></button>}
        </div>
      </div>

      {duties.length === 0 ? (
        <p className="p-8 text-center text-slate-500">No schedule has been assigned yet.</p>
      ) : (
        <>
          <div className="p-3 md:hidden">
            <div className="grid grid-cols-7">{WEEKDAYS.map((weekday) => <div key={weekday} className="py-2 text-center text-[10px] font-bold uppercase text-slate-400">{weekday.slice(0, 1)}</div>)}</div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: totalCells }, (_, cellIndex) => {
                const day = cellIndex - mondayOffset + 1;
                const isInMonth = day >= 1 && day <= daysInMonth;
                if (!isInMonth) return <div key={`mobile-empty-${cellIndex}`} className="aspect-square" />;
                const key = dayKey(year, month, day);
                const hasDuty = (dutiesByDay.get(key)?.length ?? 0) > 0;
                const isToday = key === currentDay;
                const isSelected = day === selectedDay;
                return <button type="button" key={key} onClick={() => setSelectedDay(day)} className={`relative flex aspect-square items-center justify-center rounded-xl text-sm font-semibold transition ${isSelected ? "bg-blue-600 text-white shadow-md" : isToday ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200" : "text-slate-700 hover:bg-slate-100"}`}>{day}{hasDuty && <span className={`absolute bottom-1.5 h-1 w-1 rounded-full ${isSelected ? "bg-cyan-200" : "bg-blue-500"}`} />}</button>;
              })}
            </div>
            <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">{new Date(Date.UTC(year, month, selectedDay)).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}</p>
              {(dutiesByDay.get(dayKey(year, month, selectedDay)) ?? []).length ? <div className="space-y-2">{(dutiesByDay.get(dayKey(year, month, selectedDay)) ?? []).map((duty) => <div key={duty.id} className={`rounded-lg border px-3 py-2 ${departmentColor(duty.department)}`}><p className="text-xs font-bold uppercase tracking-wide">{duty.department}</p><p className="mt-0.5 text-sm">{duty.subunit}</p></div>)}</div> : <p className="text-sm text-slate-500">No rotation scheduled on this day.</p>}
            </div>
          </div>
          <div className="hidden overflow-x-auto md:block">
          <div className="min-w-[760px]">
            <div className="grid grid-cols-7 border-b border-slate-200/80 bg-slate-50/70">
              {WEEKDAYS.map((weekday) => <div key={weekday} className="px-3 py-2 text-center text-xs font-bold uppercase tracking-wide text-slate-500">{weekday}</div>)}
            </div>
            <div className="grid grid-cols-7">
              {Array.from({ length: totalCells }, (_, cellIndex) => {
                const day = cellIndex - mondayOffset + 1;
                const isInMonth = day >= 1 && day <= daysInMonth;
                if (!isInMonth) return <div key={`empty-${cellIndex}`} className="min-h-28 border-b border-r border-slate-100 bg-slate-50/60" />;
                const key = dayKey(year, month, day);
                const dayDuties = dutiesByDay.get(key) ?? [];
                const isToday = key === currentDay;
                return (
                  <div key={key} className={`min-h-28 border-b border-r border-slate-100 p-2.5 transition-colors hover:bg-slate-50/60 ${isToday ? "bg-blue-50/60" : "bg-white"}`}>
                    <div className={`mb-2 flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold ${isToday ? "bg-blue-600 text-white" : "text-slate-700"}`}>{day}</div>
                    <div className="space-y-1.5">
                      {dayDuties.map((duty) => (
                        <div key={duty.id} className={`rounded-lg border px-2 py-1.5 shadow-sm ${departmentColor(duty.department)}`} title={`${duty.department} / ${duty.subunit}`}>
                          <p className="truncate text-[11px] font-bold uppercase tracking-wide">{duty.department}</p>
                          <p className="truncate text-xs opacity-80">{duty.subunit}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        </>
      )}
    </section>
  );
}
