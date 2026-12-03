// app/admin/page.tsx
'use client';
import { useState } from 'react';
import ScheduleForm, { type GeneratorFormData } from './components/ScheduleForm';
import ScheduleResults from './components/ScheduleResults';
import { generateGroupedSchedules } from '../lib/scheduleGenerator';
import type { AllSchedules, DepartmentData } from '@/app/lib/types';
import type { GeneratorRegion } from '@/app/actions/generator';

export default function AdminPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [scheduleOutput, setScheduleOutput] = useState<AllSchedules>({});
  const [departmentData, setDepartmentData] = useState<DepartmentData | null>(null);
  const [masterInternList, setMasterInternList] = useState<string[]>([]);
  const [saveContext, setSaveContext] = useState<{ region: GeneratorRegion; countryKey: string; startingDate: string; groupStudentIds: number[][]; customPriorities: Record<string, string[]>; saveMode: "create" | "append" | "edit" } | null>(null);
  const [saveRevision, setSaveRevision] = useState(0);

  const handleFormSubmit = (formData: GeneratorFormData) => {
    setIsLoading(true);
    setScheduleOutput({});
    setDepartmentData(null);
    setMasterInternList(formData.internsList); // <-- Capture the intern list


    setTimeout(() => {
      try {
        const { finalSchedules, departmentData: newDeptData } = generateGroupedSchedules(formData);
        setScheduleOutput(finalSchedules);
        setDepartmentData(newDeptData);
        setSaveContext({ region: formData.region, countryKey: formData.countryKey, startingDate: formData.startingDate.toISOString(), groupStudentIds: formData.groupStudentIds, customPriorities: formData.customPriorities, saveMode: formData.saveMode });
      } catch (error) {
        console.error("Failed to generate schedule:", error);
      } finally {
        setIsLoading(false);
      }
    }, 50);
  };

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-600">Scheduling workspace</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Regional roster generator</h1>
          <p className="mt-2 max-w-2xl text-slate-600">Balance registered students into four groups, review their rotations, and safely update future postings when membership changes.</p>
        </header>

        <div className="mt-8">
          <ScheduleForm onSubmit={handleFormSubmit} isLoading={isLoading} refreshKey={saveRevision} />
          <ScheduleResults
            isLoading={isLoading}
            schedules={scheduleOutput}
            departmentData={departmentData}
            masterInternList={masterInternList} // <-- Pass it down
            saveContext={saveContext}
            onSaved={() => {
              setSaveRevision((revision) => revision + 1);
              if (saveContext?.saveMode === "append") {
                setSaveContext(null);
              } else {
                setSaveContext((current) => current ? { ...current, saveMode: current.saveMode === "create" ? "edit" : current.saveMode } : current);
              }
            }}
          />
        </div>
      </div>
    </main>
  );
}
