"use client";

import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, UsersRound } from "lucide-react";

type DepartmentDuty = {
  id: number;
  startDate: string;
  endDate: string;
  subunit: { name: string };
  intern: { id: number; name: string; registrationNo: string | null };
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function calendarDateKey(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatDay(key: string) {
  return new Date(`${key}T00:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function dutiesOnDate(duties: DepartmentDuty[], key: string) {
  return duties.filter((duty) => duty.startDate.slice(0, 10) <= key && duty.endDate.slice(0, 10) >= key);
}

function DailyRoster({ label, date, duties, emphasized = false }: { label: string; date: string; duties: DepartmentDuty[]; emphasized?: boolean }) {
  const unitAssignments = new Map<string, { unit: string; duties: DepartmentDuty[] }>();
  for (const duty of duties) {
    const assignmentKey = `${duty.subunit.name}|${duty.startDate}|${duty.endDate}`;
    const assignment = unitAssignments.get(assignmentKey) ?? { unit: duty.subunit.name, duties: [] };
    assignment.duties.push(duty);
    unitAssignments.set(assignmentKey, assignment);
  }

  return <section className={`overflow-hidden rounded-3xl border bg-white/90 shadow-[0_16px_45px_-32px_rgba(15,23,42,0.5)] ${emphasized ? "border-blue-300 ring-4 ring-blue-100/60" : "border-slate-200/80"}`}>
    <div className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 ${emphasized ? "border-blue-100 bg-blue-50/80" : "border-slate-100 bg-slate-50/80"}`}><div><div className="flex items-center gap-2"><p className={`text-xs font-bold uppercase tracking-[0.14em] ${emphasized ? "text-blue-700" : "text-slate-500"}`}>{label}</p>{emphasized && <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">TODAY</span>}</div><h3 className="mt-1 text-lg font-semibold tracking-tight text-slate-950">{formatDay(date)}</h3></div><span className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-slate-600 shadow-sm ring-1 ring-slate-200">{duties.length} students</span></div>
    {duties.length ? <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">{[...unitAssignments.entries()].map(([assignmentKey, assignment]) => <article key={assignmentKey} className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white"><div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-4 py-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-blue-600">Unit</p><h4 className="mt-0.5 font-semibold text-slate-950">{assignment.unit}</h4></div><span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-700">{assignment.duties.length}</span></div><div className="divide-y divide-slate-100">{assignment.duties.map((duty) => <div key={duty.id} className="px-4 py-3 transition hover:bg-slate-50"><p className="font-medium text-slate-950">{duty.intern.name}</p><p className="mt-1 text-xs text-slate-500">{duty.intern.registrationNo ?? "No registration number"}</p></div>)}</div></article>)}</div> : <div className="px-5 py-8 text-center"><UsersRound className="mx-auto text-slate-300" size={28} /><p className="mt-2 text-sm font-medium text-slate-500">No students are posted on this date.</p></div>}
  </section>;
}

export default function DepartmentDailyRoster({ duties }: { duties: DepartmentDuty[] }) {
  const today = new Date();
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const todayKey = dateKey(today);
  const tomorrowKey = dateKey(tomorrow);
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const mondayOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const totalCells = Math.ceil((mondayOffset + daysInMonth) / 7) * 7;

  const todayDuties = useMemo(() => dutiesOnDate(duties, todayKey), [duties, todayKey]);
  const tomorrowDuties = useMemo(() => dutiesOnDate(duties, tomorrowKey), [duties, tomorrowKey]);
  const selectedDuties = useMemo(() => dutiesOnDate(duties, selectedDate), [duties, selectedDate]);

  function changeMonth(offset: number) {
    const next = new Date(year, month + offset, 1);
    setVisibleMonth(next);
    setSelectedDate(calendarDateKey(next.getFullYear(), next.getMonth(), 1));
  }

  return <div className="space-y-5">
    <div className="grid gap-5 xl:grid-cols-2"><DailyRoster label="Today" date={todayKey} duties={todayDuties} emphasized /><DailyRoster label="Tomorrow" date={tomorrowKey} duties={tomorrowDuties} /></div>

    <section className="overflow-hidden rounded-3xl border border-white/80 bg-white/90 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.35)]">
      <div className="flex flex-col gap-4 border-b border-slate-200/80 px-5 py-5 sm:flex-row sm:items-center sm:justify-between md:px-7"><div className="flex items-center gap-3"><span className="rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 p-3 text-blue-700 ring-1 ring-blue-100"><CalendarDays size={22} /></span><div><h2 className="text-xl font-semibold tracking-tight text-slate-950">Browse by date</h2><p className="text-sm text-slate-500">Select a date to see every student posted that day</p></div></div><div className="flex items-center justify-between gap-2"><button type="button" onClick={() => changeMonth(-1)} aria-label="Previous month" className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"><ChevronLeft size={18} /></button><p className="min-w-40 text-center font-semibold tracking-tight text-slate-900">{visibleMonth.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</p><button type="button" onClick={() => changeMonth(1)} aria-label="Next month" className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"><ChevronRight size={18} /></button></div></div>
      <div className="p-3 sm:p-5"><div className="grid grid-cols-7">{WEEKDAYS.map((weekday) => <div key={weekday} className="py-2 text-center text-[10px] font-bold uppercase tracking-wide text-slate-400 sm:text-xs">{weekday}</div>)}</div><div className="grid grid-cols-7 gap-1 sm:gap-2">{Array.from({ length: totalCells }, (_, cellIndex) => {
        const day = cellIndex - mondayOffset + 1;
        if (day < 1 || day > daysInMonth) return <div key={`empty-${cellIndex}`} className="aspect-square" />;
        const key = calendarDateKey(year, month, day);
        const count = dutiesOnDate(duties, key).length;
        const selected = key === selectedDate;
        const isToday = key === todayKey;
        return <button type="button" key={key} onClick={() => setSelectedDate(key)} className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border text-sm font-semibold transition sm:rounded-2xl ${selected ? "border-blue-600 bg-blue-600 text-white shadow-lg shadow-blue-600/20" : isToday ? "border-blue-200 bg-blue-50 text-blue-700" : "border-transparent text-slate-700 hover:border-slate-200 hover:bg-slate-50"}`}><span>{day}</span>{count > 0 && <span className={`mt-1 hidden rounded-full px-1.5 py-0.5 text-[9px] font-bold sm:block ${selected ? "bg-white/20 text-white" : "bg-blue-100 text-blue-700"}`}>{count}</span>}{count > 0 && <span className={`absolute bottom-1.5 h-1 w-1 rounded-full sm:hidden ${selected ? "bg-white" : "bg-blue-500"}`} />}</button>;
      })}</div></div>
      <div className="border-t border-slate-200/80 bg-slate-50/60 p-4 sm:p-5"><DailyRoster label="Selected date" date={selectedDate} duties={selectedDuties} emphasized={selectedDate === todayKey} /></div>
    </section>
  </div>;
}
