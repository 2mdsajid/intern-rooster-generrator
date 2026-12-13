"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Building2, Clock3, Download, LoaderCircle, MapPin, Search, UserRound } from "lucide-react";
import DepartmentDailyRoster from "./DepartmentDailyRoster";
import RotationCalendar from "./RotationCalendar";
import { exportPublicStudentScheduleToPdf, exportPublicSubdepartmentRosterToPdf } from "@/app/lib/pdfGenerator";

type SearchType = "student" | "department";
type Suggestion = { id: number; name: string; subtitle: string };
type DepartmentCatalogItem = { id: number; name: string; subdepartments: Array<{ name: string; divisions: string[] }> };
type FeaturedContent = { students: Array<{ id: number; name: string }>; departments: Array<{ id: number; name: string }> };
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
    <div className={`relative overflow-hidden rounded-lg border p-5 ${muted ? "border-slate-200 bg-slate-50" : "border-blue-600 bg-blue-600 text-white"}`}>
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
  const [downloading, setDownloading] = useState(false);
  const today = currentDayKey();
  const duties = result.student.duties;
  const currentDuty = duties.find((duty) => duty.startDate.slice(0, 10) <= today && duty.endDate.slice(0, 10) >= today);
  const nextAfter = currentDuty?.endDate.slice(0, 10) ?? today;
  const nextDuty = duties.find((duty) => duty.startDate.slice(0, 10) > nextAfter);
  const calendarDuties = duties.map((duty) => ({ id: duty.id, startDate: duty.startDate, endDate: duty.endDate, department: duty.subunit.department.name, subunit: duty.subunit.name }));

  async function downloadPdf() {
    setDownloading(true);
    try {
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      exportPublicStudentScheduleToPdf(result.student);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="animate-page-in space-y-5">
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="grid gap-6 p-5 md:grid-cols-[1fr_1.35fr] md:p-7">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-blue-50"><UserRound size={22} className="text-blue-600" /></div>
            <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Student schedule</p><h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">{result.student.name}</h2><p className="mt-2 text-sm text-slate-500">{[result.student.registrationNo, result.student.region].filter(Boolean).join(" · ")}</p><button type="button" disabled={downloading} onClick={() => void downloadPdf()} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-700 disabled:cursor-wait disabled:bg-slate-400">{downloading ? <LoaderCircle className="animate-spin" size={16} /> : <Download size={16} />}{downloading ? "Preparing PDF…" : "Download PDF"}</button></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2"><PostingCard label="Current posting" duty={currentDuty} /><PostingCard label="Next posting" duty={nextDuty} muted /></div>
        </div>
      </section>
      <RotationCalendar duties={calendarDuties} initialDate={(currentDuty ?? nextDuty ?? duties[0])?.startDate} showNavigation title="Monthly rotation calendar" />
    </div>
  );
}

function DepartmentSearchResult({ result, initialSubdepartment }: { result: DepartmentResult; initialSubdepartment: string }) {
  const [subdepartments, setSubdepartments] = useState<Array<{ name: string; divisions: string[] }>>([]);
  const [selectedSubdepartment, setSelectedSubdepartment] = useState("");
  const [loadingSubdepartments, setLoadingSubdepartments] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const uniqueStudents = new Set(result.duties.map((duty) => duty.intern.id)).size;
  const selectedDefinition = subdepartments.find((item) => item.name === selectedSubdepartment);
  const filteredDuties = useMemo(() => selectedDefinition
    ? result.duties.filter((duty) => selectedDefinition.divisions.includes(duty.subunit.name))
    : [], [result.duties, selectedDefinition]);

  useEffect(() => {
    let active = true;
    setLoadingSubdepartments(true);
    setCatalogError("");
    setSelectedSubdepartment("");
    fetch(`/api/v2/public-search/subdepartments?curriculum=nepali&department=${encodeURIComponent(result.department.name)}`, { cache: "force-cache" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load subdepartments.");
        const items = await response.json() as Array<{ name: string; divisions: string[] }>;
        if (active) {
          setSubdepartments(items);
          setSelectedSubdepartment(items.some((item) => item.name === initialSubdepartment) ? initialSubdepartment : "");
        }
      })
      .catch(() => { if (active) setCatalogError("Could not load subdepartments."); })
      .finally(() => { if (active) setLoadingSubdepartments(false); });
    return () => { active = false; };
  }, [initialSubdepartment, result.department.name]);

  async function downloadPdf() {
    if (!selectedDefinition || !filteredDuties.length) return;
    setDownloading(true);
    try {
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      exportPublicSubdepartmentRosterToPdf({ department: result.department.name, subdepartment: selectedDefinition.name, duties: filteredDuties });
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="animate-page-in space-y-5">
      <section className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-blue-50"><Building2 size={22} className="text-blue-600" /></div><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Department roster</p><h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950">{result.department.name}</h2><p className="mt-1 text-sm text-slate-500">Complete rotation schedule</p></div></div>
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50 px-5 py-3 sm:text-right"><p className="text-2xl font-semibold tracking-tight text-slate-950">{uniqueStudents}</p><p className="text-xs font-medium text-slate-500">students scheduled</p></div>
      </section>
      <section className="rounded-lg border border-slate-200 bg-white p-5"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">Subdepartments</p><h3 className="mt-1 text-lg font-semibold text-slate-950">Choose a subdepartment</h3><p className="mt-1 text-sm text-slate-500">Select one to browse its roster and download its PDF.</p></div>{loadingSubdepartments ? <p className="mt-5 flex items-center gap-2 text-sm text-slate-500"><LoaderCircle className="animate-spin" size={17} />Loading subdepartments…</p> : catalogError ? <p className="mt-5 rounded-md bg-amber-50 p-3 text-sm font-medium text-amber-800">{catalogError}</p> : <div className="mt-4 flex flex-wrap gap-2">{subdepartments.map((item) => { const count = new Set(result.duties.filter((duty) => item.divisions.includes(duty.subunit.name)).map((duty) => duty.intern.id)).size; return <button key={item.name} type="button" onClick={() => setSelectedSubdepartment(item.name)} className={`rounded-md px-3 py-2 text-left transition ${selectedSubdepartment === item.name ? "bg-blue-600 text-white" : "border border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50"}`}><span className="block text-sm font-semibold">{item.name}</span><span className={`block text-[11px] ${selectedSubdepartment === item.name ? "text-blue-100" : "text-slate-500"}`}>{count} student{count === 1 ? "" : "s"}</span></button>; })}</div>}</section>
      {selectedDefinition ? <><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-2xl font-semibold text-slate-950">{selectedDefinition.name}</h3><p className="text-sm text-slate-500">{filteredDuties.length} scheduled posting{filteredDuties.length === 1 ? "" : "s"}</p></div><button type="button" disabled={downloading || !filteredDuties.length} onClick={() => void downloadPdf()} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-700 disabled:cursor-wait disabled:bg-slate-400">{downloading ? <LoaderCircle className="animate-spin" size={16} /> : <Download size={16} />}{downloading ? "Preparing PDF…" : "Download PDF"}</button></div><DepartmentDailyRoster duties={filteredDuties} unitLabel={selectedDefinition.name} /></> : <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-8 text-center text-sm font-medium text-slate-500">Select a subdepartment to view its roster.</div>}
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
  const [departmentCatalog, setDepartmentCatalog] = useState<DepartmentCatalogItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [initialSubdepartment, setInitialSubdepartment] = useState("");
  const [openingCatalogItem, setOpeningCatalogItem] = useState("");
  const [featured, setFeatured] = useState<FeaturedContent>({ students: [], departments: [] });
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const searchAreaRef = useRef<HTMLDivElement>(null);
  const shouldScrollToResultRef = useRef(false);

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
        const response = await fetch(`/api/v3/public-search/suggestions?type=${searchType}&q=${encodeURIComponent(query.trim())}`, { signal: controller.signal });
        if (response.ok) setSuggestions(await response.json());
      } catch (caught) {
        if (!(caught instanceof DOMException && caught.name === "AbortError")) setSuggestions([]);
      }
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, searchType, selected]);

  useEffect(() => {
    let active = true;
    fetch("/api/v2/public-search/featured", { cache: "force-cache" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load featured schedules.");
        const content = await response.json() as FeaturedContent;
        if (active) setFeatured(content);
      })
      .catch(() => { if (active) setFeatured({ students: [], departments: [] }); })
      .finally(() => { if (active) setFeaturedLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (searchType !== "department" || departmentCatalog.length) return;
    let active = true;
    setCatalogLoading(true);
    fetch("/api/v2/public-search/catalog?curriculum=nepali", { cache: "force-cache" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load departments.");
        const items = await response.json() as DepartmentCatalogItem[];
        if (active) setDepartmentCatalog(items);
      })
      .catch(() => { if (active) setError("Could not load the department catalog."); })
      .finally(() => { if (active) setCatalogLoading(false); });
    return () => { active = false; };
  }, [departmentCatalog.length, searchType]);

  useEffect(() => {
    if (!result || !shouldScrollToResultRef.current) return;
    shouldScrollToResultRef.current = false;
    const frame = requestAnimationFrame(() => {
      document.getElementById("public-search-result")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [result]);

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

  async function chooseCatalogSubdepartment(department: DepartmentCatalogItem, subdepartmentName: string) {
    const itemKey = `${department.id}:${subdepartmentName}`;
    setOpeningCatalogItem(itemKey);
    setQuery(department.name);
    setSelected({ type: "department", id: department.id });
    setInitialSubdepartment(subdepartmentName);
    shouldScrollToResultRef.current = true;
    setError("");
    try {
      await loadResult("department", department.id);
    } finally {
      setOpeningCatalogItem("");
    }
  }

  async function chooseFeaturedStudent(student: { id: number; name: string }) {
    setQuery(student.name);
    setSelected({ type: "student", id: student.id });
    shouldScrollToResultRef.current = true;
    await loadResult("student", student.id);
  }

  async function chooseFeaturedDepartment(department: { id: number; name: string }) {
    setSearchType("department");
    setQuery(department.name);
    setSelected({ type: "department", id: department.id });
    setInitialSubdepartment("");
    shouldScrollToResultRef.current = true;
    await loadResult("department", department.id);
  }

  async function submitSearch(event: FormEvent) {
    event.preventDefault();
    if (selected) { await loadResult(selected.type, selected.id); return; }
    if (query.trim().length < 2) { setError("Type at least two characters to search."); return; }
    setIsLoading(true);
    try {
      const response = await fetch(`/api/v3/public-search/suggestions?type=${searchType}&q=${encodeURIComponent(query.trim())}`);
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
    setInitialSubdepartment("");
    setError("");
  }

  return (
    <div className="space-y-8">
      <section ref={searchAreaRef} className="relative z-20 rounded-lg border border-slate-200 bg-white p-3 sm:p-4">
        <div className="mb-3 inline-flex gap-0.5 rounded-md bg-slate-100 p-0.5">
          {(["student", "department"] as const).map((type) => <button key={type} type="button" onClick={() => changeType(type)} className={`flex items-center justify-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium capitalize ${searchType === type ? "bg-white text-blue-700 ring-1 ring-slate-200" : "text-slate-500 hover:text-slate-800"}`}>{type === "student" ? <UserRound size={14} /> : <Building2 size={14} />}{type}</button>)}
        </div>
        {searchType === "student" ? <form onSubmit={submitSearch} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setSelected(null); setResult(null); setError(""); }} placeholder="Student name" autoComplete="off" aria-label="Search by student name" className="h-10 w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            {suggestions.length > 0 && <div className="absolute left-0 right-0 top-[calc(100%+10px)] overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl"><p className="border-b border-slate-100 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-slate-400">Similar results</p>{suggestions.map((suggestion) => <button key={suggestion.id} type="button" onClick={() => void chooseSuggestion(suggestion)} className="flex w-full items-center justify-between gap-4 border-b border-slate-100 px-4 py-3.5 text-left transition last:border-0 hover:bg-blue-50/70"><span><span className="block font-semibold text-slate-900">{suggestion.name}</span><span className="mt-0.5 block text-xs text-slate-500">{suggestion.subtitle}</span></span><ArrowRight size={17} className="shrink-0 text-blue-500" /></button>)}</div>}
          </div>
          <button disabled={isLoading} aria-label="Search" className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-blue-600 px-3 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-wait disabled:bg-slate-400 sm:px-4">{isLoading ? <LoaderCircle className="animate-spin" size={16} /> : <Search size={16} />}<span className="hidden sm:inline">Search</span></button>
        </form> : <div className="grid gap-3 sm:grid-cols-2">{catalogLoading ? <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-5 text-sm font-medium text-slate-500 sm:col-span-2"><LoaderCircle className="animate-spin text-blue-600" size={18} />Loading all departments…</div> : departmentCatalog.map((department) => { const itemKey = `${department.id}:`; const opening = openingCatalogItem === itemKey; return <button key={department.id} type="button" disabled={Boolean(openingCatalogItem)} onClick={() => void chooseCatalogSubdepartment(department, "")} className="group flex w-full items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-left transition hover:border-blue-300 hover:bg-blue-50 disabled:cursor-wait disabled:opacity-60"><span className="min-w-0"><span className="flex items-center gap-2 font-bold text-slate-950 group-hover:text-blue-700"><Building2 size={17} className="shrink-0 text-blue-600" />{department.name}</span><span className="mt-1 block pl-6 text-[10px] font-medium leading-4 text-slate-400">{department.subdepartments.map((subdepartment) => subdepartment.name).join(" · ")}</span></span>{opening ? <LoaderCircle className="shrink-0 animate-spin text-blue-600" size={18} /> : <ArrowRight className="shrink-0 text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-blue-600" size={18} />}</button>; })}</div>}
        {error && <p role="alert" className="mt-3 rounded-lg bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">{error}</p>}
      </section>

      {searchType === "student" && !result && <section className="space-y-7 px-1 py-2"><div><p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Students</p>{featuredLoading ? <p className="mt-3 text-sm text-slate-400">Loading names…</p> : <div className="mt-3 flex flex-wrap gap-2">{featured.students.map((student) => <button key={student.id} type="button" onClick={() => void chooseFeaturedStudent(student)} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 hover:border-blue-300 hover:text-blue-700">{student.name}</button>)}</div>}</div><div><p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Browse by department</p><div className="mt-3 grid gap-3 sm:grid-cols-2">{featured.departments.map((department) => <button key={department.id} type="button" onClick={() => void chooseFeaturedDepartment(department)} className="group flex items-center justify-between rounded-lg border border-slate-200 bg-white p-4 text-left hover:border-blue-300"><span><span className="block font-semibold text-slate-900">{department.name}</span><span className="mt-0.5 block text-xs text-slate-500">Browse schedules</span></span><ArrowRight size={17} className="text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-blue-600" /></button>)}</div></div></section>}

      {isLoading && !result && <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500"><LoaderCircle className="mx-auto animate-spin text-blue-600" size={28} /><p className="mt-3">Loading roster…</p></div>}
      {result && <div id="public-search-result" className="scroll-mt-6">{result.type === "student" ? <StudentSearchResult result={result} /> : <DepartmentSearchResult result={result} initialSubdepartment={initialSubdepartment} />}</div>}
    </div>
  );
}
