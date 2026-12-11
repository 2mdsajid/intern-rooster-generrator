'use client';
import { useState, useEffect } from 'react';
import { DndContext, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import ScheduleTable from "./ScheduleTable";
import { exportSchedulesToExcel } from "../../lib/excelGenerator";
import { exportSchedulesToPdf, exportSubdepartmentScheduleToPdf } from "../../lib/pdfGenerator";
import { SCHEDULE_DATA } from '@/app/lib/data';
import type { AllSchedules, DepartmentData, CompleteSchedule } from '@/app/lib/types';
import type { GeneratorRegion } from '@/app/actions/generator';
import { parseScheduleCellId } from '@/app/lib/schedule-cell';
import { splitScheduleIntoBlocks } from '@/app/lib/schedule-blocks';

interface ScheduleResultsProps {
  isLoading: boolean;
  schedules: AllSchedules;
  departmentData: DepartmentData | null;
  masterInternList: string[];
  saveContext: { region: GeneratorRegion; countryKey: string; startingDate: string; groupStudentIds: number[][]; customPriorities: Record<string, string[]>; saveMode: "create" | "append" | "edit" } | null;
  onSaved: () => void;
}

export default function ScheduleResults({ isLoading, schedules, departmentData, masterInternList, saveContext, onSaved }: ScheduleResultsProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [editableSchedules, setEditableSchedules] = useState<AllSchedules>({});
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [pdfDialogOpen, setPdfDialogOpen] = useState(false);
  const [pdfMode, setPdfMode] = useState<'composite' | 'individual'>('composite');
  const [selectedSubdepartment, setSelectedSubdepartment] = useState('');

  useEffect(() => {
    // Deep copy to prevent state mutation issues
    setEditableSchedules(JSON.parse(JSON.stringify(schedules)));
    const departmentNames = Object.keys(schedules);
    setSelectedDepartment((current) => departmentNames.includes(current) ? current : (departmentNames[0] ?? ''));
    setSaveMessage('');
  }, [schedules]);

  const sensors = useSensors(useSensor(PointerSensor));

  // Main handler for when a drag operation ends
  const handleDragEnd = (event: DragEndEvent, deptName: string) => {
    const { active, over } = event;

    // Ensure we are dropping over a valid droppable area and it's not the same place
    if (over && active.data.current) {
      const fromCellId = active.data.current.cellId as string;
      const toCellId = over.id as string;
      const internName = active.data.current.internName as string;
      const internIndex = active.data.current.internIndex as number;

      if (fromCellId !== toCellId) {
        handleInternMove(deptName, internName, internIndex, fromCellId, toCellId);
      }
    }
  };

  // Helper function to update a specific department's schedule
  const updateScheduleForDept = (deptName: string, updateFn: (schedule: CompleteSchedule) => CompleteSchedule) => {
    setEditableSchedules(prev => ({
      ...prev,
      [deptName]: updateFn(prev[deptName]),
    }));
  };

  // Logic to move an intern from one cell to another
  const handleInternMove = (deptName: string, internName: string, internIndex: number, fromCellId: string, toCellId: string) => {
    updateScheduleForDept(deptName, currentSchedule => {
      const newSchedule = JSON.parse(JSON.stringify(currentSchedule));
      const [fromWeek, fromSubunit] = parseScheduleCellId(fromCellId);
      const [toWeek, toSubunit] = parseScheduleCellId(toCellId);

      // Add to destination
      if (!newSchedule[toWeek][toSubunit]) newSchedule[toWeek][toSubunit] = [];
      newSchedule[toWeek][toSubunit].push(internName);

      // Remove from source
      newSchedule[fromWeek][fromSubunit].splice(internIndex, 1);

      return newSchedule;
    });
  };

  // Logic to remove an intern from a cell
  const handleInternRemove = (deptName: string, _internName: string, internIndex: number, fromCellId: string) => {
    updateScheduleForDept(deptName, currentSchedule => {
      const newSchedule = JSON.parse(JSON.stringify(currentSchedule));
      const [fromWeek, fromSubunit] = parseScheduleCellId(fromCellId);

      newSchedule[fromWeek][fromSubunit].splice(internIndex, 1);
      return newSchedule;
    });
  };

  // Logic to add an intern to a cell from the dropdown
  const handleInternAdd = (deptName: string, internName: string, toCellId: string) => {
    updateScheduleForDept(deptName, currentSchedule => {
      const newSchedule = JSON.parse(JSON.stringify(currentSchedule));
      const [toWeek, toSubunit] = parseScheduleCellId(toCellId);

      if (!newSchedule[toWeek][toSubunit]) newSchedule[toWeek][toSubunit] = [];
      newSchedule[toWeek][toSubunit].push(internName);
      return newSchedule;
    });
  };

  // Handler for the Download button
  const handleDownload = () => {
    if (hasData) {
      exportSchedulesToExcel(editableSchedules, departmentData!);
    }
  };

  const selectedDepartmentDefinition = saveContext
    ? SCHEDULE_DATA[saveContext.countryKey as keyof typeof SCHEDULE_DATA].departments.find((department) => department.name === selectedDepartment)
    : undefined;
  const availableSubdepartments = selectedDepartmentDefinition?.subdepartments ?? [];

  const openPdfDialog = () => {
    setPdfMode('composite');
    setSelectedSubdepartment(availableSubdepartments[0]?.name ?? '');
    setPdfDialogOpen(true);
  };

  const handlePdfDownload = () => {
    if (!hasData) return;
    if (pdfMode === 'composite') {
      exportSchedulesToPdf(editableSchedules, departmentData!);
    } else {
      const definition = availableSubdepartments.find((item) => item.name === selectedSubdepartment);
      const schedule = editableSchedules[selectedDepartment];
      if (!definition || !schedule) return;
      exportSubdepartmentScheduleToPdf({ department: selectedDepartment, subdepartment: definition.name, divisions: definition.divisions, schedule });
    }
    setPdfDialogOpen(false);
  };

  // Handler for the Save button
  const handleSaveToDb = async () => {
    if (!hasData || !saveContext) return;
    setIsSaving(true);
    setSaveMessage('');
    try {
      const response = await fetch('/api/v2/schedule', {
        method: saveContext.saveMode === 'edit' ? 'PUT' : saveContext.saveMode === 'append' ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schedules: editableSchedules, departmentData, ...saveContext }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      setSaveMessage(result.message);
      onSaved();
    } catch (error: any) {
      setSaveMessage(error.message || 'An error occurred.');
    } finally {
      setIsSaving(false);
    }
  };

  const hasData = departmentData && Object.keys(editableSchedules).length > 0;
  const departmentOrder = hasData ? Object.keys(editableSchedules) : [];

  if (isLoading) {
    return (
      <div className="text-center p-10">
        <p className="text-lg text-gray-600">Generating schedules, please wait...</p>
      </div>
    );
  }

  if (!hasData) {
    return (
      <div className="text-center p-10 mt-8 bg-gray-50 rounded-lg">
        <p className="text-gray-500">Your generated schedules will appear here.</p>
      </div>
    );
  }

  return (
    <div className="mt-10">
      <div className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Generated roster</p><h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">Complete rotational schedule</h1></div>

        {/* --- ACTION BUTTONS ARE HERE --- */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleSaveToDb}
            disabled={isSaving || !saveContext}
            className="bg-purple-600 text-white font-bold py-2 px-4 rounded-md hover:bg-purple-700 disabled:bg-gray-400 transition-colors flex items-center gap-2"
          >
            {isSaving ? 'Saving...' : saveContext?.saveMode === 'edit' ? 'Save Future Changes' : saveContext?.saveMode === 'append' ? 'Add New Students' : 'Save Schedule'}
          </button>

          <button
            onClick={handleDownload}
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 font-bold text-white transition-colors hover:bg-emerald-700"
          >
            Download Excel
          </button>
        </div>
      </div>

      {saveMessage && <p className="text-center my-2 font-semibold text-purple-700">{saveMessage}</p>}
      <p className="mb-5 rounded-lg border border-blue-300 bg-blue-50 p-3 text-sm text-blue-950"><strong>{saveContext?.saveMode === 'edit' ? 'Safe edit:' : saveContext?.saveMode === 'append' ? 'New cohort:' : 'Review before saving:'}</strong> {saveContext?.saveMode === 'edit' ? 'Only duties from tomorrow onward will change. Completed duty days and attendance exceptions remain in history.' : saveContext?.saveMode === 'append' ? 'This preview and its Excel export contain only the new students. Saving appends their duties without changing the existing roster.' : 'After the first save, group membership and future postings can still be updated safely.'}</p>

      <section className="mb-7 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"><p className="px-2 pb-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Filter by department</p><div className="flex flex-wrap gap-2">{departmentOrder.map((department) => <button key={department} type="button" onClick={() => setSelectedDepartment(department)} className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${selectedDepartment === department ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'}`}>{department}</button>)}</div><div className="mt-3 border-t border-slate-100 px-2 pt-3"><button type="button" onClick={openPdfDialog} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-700">Download PDF</button></div></section>

      {pdfDialogOpen && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" role="presentation" onMouseDown={() => setPdfDialogOpen(false)}><section role="dialog" aria-modal="true" aria-labelledby="pdf-dialog-title" onMouseDown={(event) => event.stopPropagation()} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><h2 id="pdf-dialog-title" className="text-xl font-bold text-slate-950">Download roster PDF</h2><p className="mt-1 text-sm text-slate-500">Choose the complete schedule or one {selectedDepartment} subdepartment.</p></div><button type="button" onClick={() => setPdfDialogOpen(false)} className="rounded-lg px-2 py-1 text-xl text-slate-500 hover:bg-slate-100" aria-label="Close PDF dialog">×</button></div><div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1"><button type="button" onClick={() => setPdfMode('composite')} className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${pdfMode === 'composite' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'}`}>Composite</button><button type="button" onClick={() => setPdfMode('individual')} className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${pdfMode === 'individual' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'}`}>Individual</button></div>{pdfMode === 'composite' ? <p className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">Downloads the existing complete rotational schedule PDF for all departments.</p> : <div className="mt-5"><p className="mb-2 text-sm font-semibold text-slate-700">Select subdepartment</p><div className="space-y-2">{availableSubdepartments.map((item) => <label key={item.name} className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 ${selectedSubdepartment === item.name ? 'border-blue-500 bg-blue-50' : 'border-slate-200'}`}><span><span className="block font-semibold text-slate-900">{item.name}</span><span className="text-xs text-slate-500">{item.divisions.join(', ')}</span></span><input type="radio" name="subdepartment" value={item.name} checked={selectedSubdepartment === item.name} onChange={() => setSelectedSubdepartment(item.name)} /></label>)}</div></div>}<div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setPdfDialogOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button><button type="button" onClick={handlePdfDownload} disabled={pdfMode === 'individual' && !selectedSubdepartment} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-slate-400">Download PDF</button></div></section></div>}

      {departmentData && selectedDepartment && editableSchedules[selectedDepartment] && <div className="mb-12">
        <div className="mb-5"><h2 className="text-2xl font-semibold tracking-tight text-slate-950">{selectedDepartment}</h2><p className="mt-1 text-sm text-slate-500">The full year is divided into consecutive three-month blocks.</p></div>
        <DndContext sensors={sensors} onDragEnd={(event) => handleDragEnd(event, selectedDepartment)}>
          <div className="space-y-8">{splitScheduleIntoBlocks(editableSchedules[selectedDepartment]).map((block) => <section key={block.index} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-200 bg-gradient-to-r from-blue-50 to-indigo-50 px-5 py-4"><p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">Block {block.index + 1}</p><h3 className="mt-1 font-semibold text-slate-950">{block.label}</h3></div><div className="overflow-x-auto"><ScheduleTable
            subunits={departmentData[selectedDepartment]}
            scheduleData={block.schedule}
            masterInternList={masterInternList}
            onInternRemove={(internName, internIndex, from) => handleInternRemove(selectedDepartment, internName, internIndex, from)}
            onInternAdd={(name, to) => handleInternAdd(selectedDepartment, name, to)}
            readOnly={false}
          /></div></section>)}</div>
        </DndContext>
      </div>}
    </div>
  );
}
