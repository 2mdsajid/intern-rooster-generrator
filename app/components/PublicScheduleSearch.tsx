"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Building2, Clock3, LoaderCircle, MapPin, Search, UserRound } from "lucide-react";
import DepartmentDailyRoster from "./DepartmentDailyRoster";
import RotationCalendar from "./RotationCalendar";

type SearchType = "student" | "department";
type Suggestion = { id: number; name: string; subtitle: string };
type StudentDuty = {
  id: number;
  startDate: string;
  endDate: string;
  subunit: { name: string; department: { name: string } };
};
type StudentResult = {
  type: "student";
  student: { id: number; name: string; registrationNo: string | null; region: string | null; duties: StudentDuty[] };
};
type DepartmentDuty = {
  id: number;
  startDate: string;
  endDate: string;
  subunit: { name: string };
  intern: { id: number; name: string; registrationNo: string | null };
};
type DepartmentResult = {
  type: "department";
  department: { id: number; name: string };
  duties: DepartmentDuty[];
};
type SearchResult = StudentResult | DepartmentResult;

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}

function currentDayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function PostingCard({ label, duty, muted = false }: { label: string; duty?: StudentDuty; muted?: boolean }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl border p-5 ${muted ? "border-slate-200/80 bg-slate-50/80" : "border-blue-500 bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/15"}`}>
      {!muted && <span aria-hidden="true" className="absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/10" />}
      <div className="flex items-center gap-2">
        {muted ? <Clock3 size={17} className="text-slate-500" /> : <MapPin size={17} className="text-blue-100" />}
        <p className={`text-xs font-bold uppercase tracking-[0.12em] ${muted ? "text-slate-500" : "text-blue-100"}`}>{label}</p>
      </div>
      {duty ? (
        <div className="mt-4">
          <p className={`text-xl font-semibold tracking-tight ${muted ? "text-slate-900" : "text-white"}`}>{duty.subunit.department.name}</p>
          <p className={`mt-1 ${muted ? "text-slate-600" : "text-blue-100"}`}>{duty.subunit.name}</p>
          <p className={`mt-3 text-sm ${muted ? "text-slate-500" : "text-blue-100"}`}>{formatDate(duty.startDate)} – {formatDate(duty.endDate)}</p>
        </div>
      ) : <p className={`mt-4 font-medium ${muted ? "text-slate-500" : "text-blue-100"}`}>No posting scheduled.</p>}
    </div>
  );
}

function StudentSearchResult({ result }: { result: StudentResult }) {
  const today = currentDayKey();
  const duties = result.student.duties;
  const currentDuty = duties.find((duty) => duty.startDate.slice(0, 10) <= today && duty.endDate.slice(0, 10) >= today);
  const nextAfter = currentDuty?.endDate.slice(0, 10) ?? today;
  const nextDuty = duties.find((duty) => duty.startDate.slice(0, 10) > nextAfter);
  const calendarDuties = duties.map((duty) => ({ id: duty.id, startDate: duty.startDate, endDate: duty.endDate, department: duty.subunit.department.name, subunit: duty.subunit.name }));

  return (
    <div className="animate-page-in space-y-5">
      <section className="overflow-hidden rounded-3xl border border-white/80 bg-white/90 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.35)] backdrop-blur-xl">
        <div className="grid gap-6 p-5 md:grid-cols-[1fr_1.35fr] md:p-7">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 ring-1 ring-blue-100"><UserRound size={25} className="text-blue-600" /></div>
            <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Student schedule</p><h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">{result.student.name}</h2><p className="mt-2 text-sm text-slate-500">{[result.student.registrationNo, result.student.region].filter(Boolean).join(" · ")}</p></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2"><PostingCard label="Current posting" duty={currentDuty} /><PostingCard label="Next posting" duty={nextDuty} muted /></div>
        </div>
      </section>
      <RotationCalendar duties={calendarDuties} initialDate={(currentDuty ?? nextDuty ?? duties[0])?.startDate} showNavigation title="Monthly rotation calendar" />
    </div>
  );
}

function DepartmentSearchResult({ result }: { result: DepartmentResult }) {
  const uniqueStudents = new Set(result.duties.map((duty) => duty.intern.id)).size;

  return (
    <div className="animate-page-in space-y-5">
      <section className="flex flex-col gap-4 rounded-3xl border border-white/80 bg-white/90 p-5 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.35)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between md:p-7">
        <div className="flex items-start gap-4"><div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 ring-1 ring-blue-100"><Building2 size={25} className="text-blue-600" /></div><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Department roster</p><h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">{result.department.name}</h2><p className="mt-1 text-sm text-slate-500">Complete rotation schedule</p></div></div>
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50 px-5 py-3 sm:text-right"><p className="text-2xl font-semibold tracking-tight text-slate-950">{uniqueStudents}</p><p className="text-xs font-medium text-slate-500">students scheduled</p></div>
      </section>
      <DepartmentDailyRoster duties={result.duties} />
    </div>
  );
}

export default function PublicScheduleSearch() {
  const [searchType, setSearchType] = useState<SearchType>("student");
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [selected, setSelected] = useState<{ type: SearchType; id: number } | null>(null);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const searchAreaRef = useRef<HTMLDivElement>(null);

  const loadResult = useCallback(async (type: SearchType, id: number) => {
    setIsLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/v2/public-search/roster?type=${type}&id=${id}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "Could not load the roster.");
      setResult(data);
    } catch (caught) {
      setResult(null);
      setError(caught instanceof Error ? caught.message : "Could not load the roster.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (query.trim().length < 2 || selected) { setSuggestions([]); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/v2/public-search/suggestions?type=${searchType}&q=${encodeURIComponent(query.trim())}`, { signal: controller.signal });
        if (response.ok) setSuggestions(await response.json());
      } catch (caught) {
        if (!(caught instanceof DOMException && caught.name === "AbortError")) setSuggestions([]);
      }
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, searchType, selected]);

  useEffect(() => {
    function closeSuggestions(event: MouseEvent) {
      if (searchAreaRef.current && !searchAreaRef.current.contains(event.target as Node)) setSuggestions([]);
    }
    document.addEventListener("mousedown", closeSuggestions);
    return () => document.removeEventListener("mousedown", closeSuggestions);
  }, []);

  async function chooseSuggestion(suggestion: Suggestion) {
    const choice = { type: searchType, id: suggestion.id };
    setQuery(suggestion.name);
    setSelected(choice);
    setSuggestions([]);
    await loadResult(choice.type, choice.id);
  }

  async function submitSearch(event: FormEvent) {
    event.preventDefault();
    if (selected) { await loadResult(selected.type, selected.id); return; }
    if (query.trim().length < 2) { setError("Type at least two characters to search."); return; }
    setIsLoading(true);
    try {
      const response = await fetch(`/api/v2/public-search/suggestions?type=${searchType}&q=${encodeURIComponent(query.trim())}`);
      const matches: Suggestion[] = response.ok ? await response.json() : [];
      setSuggestions(matches);
      if (matches.length === 1) await chooseSuggestion(matches[0]);
      else if (!matches.length) setError("No matching students or departments were found.");
      else setError("Choose the correct result from the suggestions.");
    } finally {
      setIsLoading(false);
    }
  }

  function changeType(type: SearchType) {
    setSearchType(type);
    setQuery("");
    setSelected(null);
    setSuggestions([]);
    setResult(null);
    setError("");
  }

  return (
    <div className="space-y-8">
      <section ref={searchAreaRef} className="relative z-20 rounded-[28px] border border-white/80 bg-white/80 p-4 shadow-[0_24px_70px_-30px_rgba(15,23,42,0.4)] backdrop-blur-xl sm:p-6">
        <div className="mb-5 flex w-full gap-1 rounded-2xl bg-slate-100/90 p-1.5 sm:w-fit">
          {(["student", "department"] as const).map((type) => <button key={type} type="button" onClick={() => changeType(type)} className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold capitalize transition-all sm:flex-none ${searchType === type ? "bg-white text-blue-700 shadow-sm ring-1 ring-slate-200/60" : "text-slate-500 hover:text-slate-800"}`}>{type === "student" ? <UserRound size={17} /> : <Building2 size={17} />}{type}</button>)}
        </div>
        <form onSubmit={submitSearch} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setSelected(null); setResult(null); setError(""); }} placeholder={searchType === "student" ? "Type a student name or registration no." : "Type a department name"} autoComplete="off" aria-label={`Search by ${searchType}`} className="h-16 w-full rounded-2xl border border-slate-200/90 bg-white pl-12 pr-4 text-base text-slate-900 shadow-inner shadow-slate-100/50 outline-none transition-all placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100/80" />
            {suggestions.length > 0 && <div className="absolute left-0 right-0 top-[calc(100%+10px)] overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl"><p className="border-b border-slate-100 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-slate-400">Similar results</p>{suggestions.map((suggestion) => <button key={suggestion.id} type="button" onClick={() => void chooseSuggestion(suggestion)} className="flex w-full items-center justify-between gap-4 border-b border-slate-100 px-4 py-3.5 text-left transition last:border-0 hover:bg-blue-50/70"><span><span className="block font-semibold text-slate-900">{suggestion.name}</span><span className="mt-0.5 block text-xs text-slate-500">{suggestion.subtitle}</span></span><ArrowRight size={17} className="shrink-0 text-blue-500" /></button>)}</div>}
          </div>
          <button disabled={isLoading} className="inline-flex h-16 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-7 font-semibold text-white shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-600/25 disabled:cursor-wait disabled:from-slate-400 disabled:to-slate-400">{isLoading ? <LoaderCircle className="animate-spin" size={19} /> : <Search size={19} />}Search</button>
        </form>
        {error && <p role="alert" className="mt-3 rounded-lg bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">{error}</p>}
      </section>

      {isLoading && !result && <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500"><LoaderCircle className="mx-auto animate-spin text-blue-600" size={28} /><p className="mt-3">Loading roster…</p></div>}
      {result?.type === "student" && <StudentSearchResult result={result} />}
      {result?.type === "department" && <DepartmentSearchResult result={result} />}
    </div>
  );
}
