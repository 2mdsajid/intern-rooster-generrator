"use client";

import { useEffect, useState } from "react";
import { DndContext, DragEndEvent, PointerSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";

export type GroupStudent = { id: number; name: string; registrationNo: string | null; rosterGroupTag: string | null };

function StudentCard({ student, groupIndex, selected, onSelect }: { student: GroupStudent; groupIndex: number; selected: boolean; onSelect: (studentId: number, selected: boolean) => void }) {
  const draggable = useDraggable({ id: `student-${student.id}`, data: { groupIndex, studentId: student.id } });
  const style = draggable.transform ? { transform: `translate3d(${draggable.transform.x}px, ${draggable.transform.y}px, 0)`, zIndex: 20 } : undefined;
  return <div ref={draggable.setNodeRef} style={style} {...draggable.listeners} {...draggable.attributes} className={`relative cursor-grab rounded-lg border p-3 active:cursor-grabbing ${selected ? "border-blue-500 bg-blue-50 ring-2 ring-blue-200" : "border-slate-200 bg-white"}`}>
    <label className="absolute right-2 top-2 flex cursor-pointer items-center" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()}>
      <input type="checkbox" checked={selected} onChange={(event) => onSelect(student.id, event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" aria-label={`Select ${student.name}`} />
    </label>
    <p className="pr-7 font-semibold text-slate-900">{student.name}</p><div className="mt-1 flex flex-wrap items-center gap-2"><p className="text-xs text-slate-500">{student.registrationNo ?? "No registration number"}</p>{student.rosterGroupTag && <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-700">{student.rosterGroupTag}</span>}</div>
  </div>;
}

function GroupColumn({ index, students, startingDepartment, selectedIds, onSelect }: { index: number; students: GroupStudent[]; startingDepartment: string; selectedIds: Set<number>; onSelect: (studentId: number, selected: boolean) => void }) {
  const droppable = useDroppable({ id: `group-${index}` });
  return <section ref={droppable.setNodeRef} className={`min-h-72 rounded-xl border p-4 ${droppable.isOver ? "border-blue-500 bg-blue-50" : "border-slate-200 bg-slate-50"}`}><div className="mb-4 flex items-start justify-between gap-2"><div><h3 className="font-bold text-slate-900">Group {String.fromCharCode(65 + index)}</h3><p className="text-xs text-slate-500">Starts in {startingDepartment}</p></div><span className="rounded-full bg-slate-200 px-2 py-1 text-xs font-bold text-slate-700">{students.length}</span></div><div className="space-y-2">{students.map((student) => <StudentCard key={student.id} student={student} groupIndex={index} selected={selectedIds.has(student.id)} onSelect={onSelect} />)}</div></section>;
}

function UnassignedColumn({ students, selectedIds, onSelect, onSelectAll }: { students: GroupStudent[]; selectedIds: Set<number>; onSelect: (studentId: number, selected: boolean) => void; onSelectAll: (students: GroupStudent[]) => void }) {
  const droppable = useDroppable({ id: "unassigned" });
  const allSelected = students.length > 0 && students.every((student) => selectedIds.has(student.id));
  return <section ref={droppable.setNodeRef} className={`rounded-xl border p-4 ${droppable.isOver ? "border-amber-500 bg-amber-100" : "border-amber-200 bg-amber-50"}`}><div className="mb-4 flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-bold text-slate-900">Unassigned students</h3><p className="text-xs text-slate-600">Select multiple students, then drag any selected card into a group</p></div><div className="flex items-center gap-3"><button type="button" onClick={() => onSelectAll(students)} className="text-xs font-semibold text-amber-900 underline-offset-2 hover:underline">{allSelected ? "Clear all" : "Select all"}</button><span className="rounded-full bg-amber-200 px-2 py-1 text-xs font-bold text-amber-900">{students.length}</span></div></div>{students.length ? <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{students.map((student) => <StudentCard key={student.id} student={student} groupIndex={-1} selected={selectedIds.has(student.id)} onSelect={onSelect} />)}</div> : <p className="rounded-lg border border-dashed border-amber-300 p-4 text-sm text-amber-900">All active students are assigned. You can also drag a student here to remove only their future postings.</p>}</section>;
}

export default function GroupAssignmentBoard({ groups, setGroups, unassignedStudents, setUnassignedStudents, departments }: { groups: GroupStudent[][]; setGroups: (groups: GroupStudent[][]) => void; unassignedStudents: GroupStudent[]; setUnassignedStudents: (students: GroupStudent[]) => void; departments: string[] }) {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }));

  useEffect(() => {
    const availableIds = new Set([...unassignedStudents, ...groups.flat()].map((student) => student.id));
    setSelectedIds((current) => new Set([...current].filter((id) => availableIds.has(id))));
  }, [groups, unassignedStudents]);

  function handleSelect(studentId: number, selected: boolean) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (selected) next.add(studentId);
      else next.delete(studentId);
      return next;
    });
  }

  function handleSelectAll(students: GroupStudent[]) {
    setSelectedIds((current) => {
      const next = new Set(current);
      const allSelected = students.every((student) => next.has(student.id));
      students.forEach((student) => allSelected ? next.delete(student.id) : next.add(student.id));
      return next;
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const from = event.active.data.current?.groupIndex as number | undefined;
    const targetId = event.over ? String(event.over.id) : "";
    const to = targetId === "unassigned" ? -1 : Number(targetId.replace("group-", ""));
    const studentId = event.active.data.current?.studentId as number | undefined;
    if (from === undefined || studentId === undefined || Number.isNaN(to)) return;
    const movingIds = selectedIds.has(studentId) ? selectedIds : new Set([studentId]);
    if (from === to && movingIds.size === 1) return;
    const next = groups.map((group) => [...group]);
    const nextUnassigned = [...unassignedStudents];
    const destination = to === -1 ? nextUnassigned : next[to];
    if (!destination) return;
    const movingStudents = [...nextUnassigned, ...next.flat()].filter((student) => movingIds.has(student.id));
    if (!movingStudents.length) return;
    const removeMovingStudents = (students: GroupStudent[]) => students.filter((student) => !movingIds.has(student.id));
    const filteredGroups = next.map(removeMovingStudents);
    const filteredUnassigned = removeMovingStudents(nextUnassigned);
    const finalDestination = to === -1 ? filteredUnassigned : filteredGroups[to];
    finalDestination.push(...movingStudents);
    setGroups(filteredGroups);
    setUnassignedStudents(filteredUnassigned);
    setSelectedIds(new Set());
  }
  return <DndContext sensors={sensors} onDragEnd={handleDragEnd}><div className="space-y-4"><UnassignedColumn students={unassignedStudents} selectedIds={selectedIds} onSelect={handleSelect} onSelectAll={handleSelectAll} /><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{groups.map((group, index) => <GroupColumn key={index} index={index} students={group} startingDepartment={departments[index % Math.max(departments.length, 1)] ?? "Department"} selectedIds={selectedIds} onSelect={handleSelect} />)}</div></div></DndContext>;
}
