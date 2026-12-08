"use client";

import { useEffect, useMemo, useState } from "react";
import {
  loadRegionalStudents,
  type GeneratorRegion,
} from "@/app/actions/generator";

import { ALL_PRIORITIES, SCHEDULE_DATA } from "@/app/lib/data";
import { exportGroupsToPdf } from "@/app/lib/pdfGenerator";
import { createRosterMember } from "@/app/lib/roster-member";

import EditablePriorityList from "./EditablePriorityList";
import GroupAssignmentBoard, {
  type GroupStudent,
} from "./GroupAssignmentBoard";

export type GeneratorFormData = {
  countryKey: "nepali" | "indian" | "saarc";
  region: GeneratorRegion;
  studentGroups: string[][];
  groupStudentIds: number[][];
  internsList: string[];
  startingDate: Date;
  extraDays: 0 | 1 | 2 | 3;
  customPriorities: Record<string, string[]>;
  saveMode: "create" | "append" | "edit";
};

// ==========================================
// COPY DEFAULT PRIORITIES
// ==========================================

function copyPriorities(
  countryKey: GeneratorFormData["countryKey"]
): Record<string, string[]> {
  return JSON.parse(JSON.stringify(ALL_PRIORITIES[countryKey]));
}

// ==========================================
// SORT BY REGISTRATION NUMBER
// ==========================================

function sortStudents(
  students: GroupStudent[]
): GroupStudent[] {
  return [...students].sort((a, b) => {
    if (!a.registrationNo && !b.registrationNo) {
      return a.id - b.id;
    }

    if (!a.registrationNo) return 1;
    if (!b.registrationNo) return -1;

    return (
      a.registrationNo.localeCompare(
        b.registrationNo,
        undefined,
        {
          numeric: true,
          sensitivity: "base",
        }
      ) || a.id - b.id
    );
  });
}

// ==========================================
// FIXED GROUP ASSIGNMENT
// ==========================================

function createInitialGroups(students: GroupStudent[]): GroupStudent[][] {
  const groups: GroupStudent[][] = [[], [], [], []];
  const taggedStudents = new Map<string, GroupStudent[]>();
  const untaggedStudents: GroupStudent[] = [];

  const groupTagMap = new Map<string, number>([
    ["COHORT-A", 0],
    ["COHORT-B", 1],
    ["COHORT-C", 2],
    ["COHORT-D", 3],
  ]);

  const sortedStudents = [...students].sort((a, b) => {
    if (!a.registrationNo && !b.registrationNo) return a.id - b.id;
    if (!a.registrationNo) return 1;
    if (!b.registrationNo) return -1;

    return (
      a.registrationNo.localeCompare(
        b.registrationNo,
        undefined,
        { numeric: true, sensitivity: "base" }
      ) || a.id - b.id
    );
  });

  for (const student of sortedStudents) {
    const tag = student.rosterGroupTag?.trim().toUpperCase();

    if (!tag) {
      untaggedStudents.push(student);
      continue;
    }

    const groupIndex = groupTagMap.get(tag);

    if (groupIndex !== undefined) {
      groups[groupIndex].push(student);
      continue;
    }

    taggedStudents.set(tag, [
      ...(taggedStudents.get(tag) ?? []),
      student,
    ]);
  }

  const addToSmallestGroup = (cluster: GroupStudent[]) => {
    const smallestIndex = groups.reduce(
      (best, group, index) =>
        group.length < groups[best].length ? index : best,
      0
    );

    groups[smallestIndex].push(...cluster);
  };

  [...taggedStudents.values()]
    .sort((left, right) => right.length - left.length)
    .forEach(addToSmallestGroup);

  untaggedStudents.forEach((student) =>
    addToSmallestGroup([student])
  );

  return groups;
}


// ==========================================
// STATIC GROUP BOARD
// ==========================================

function StaticGroupBoard({
  groups,
  departments,
  unassignedStudents,
}: {
  groups: GroupStudent[][];
  departments: string[];
  unassignedStudents: GroupStudent[];
}) {
  return (
    <div className="space-y-4">

      {unassignedStudents.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <h3 className="font-bold text-amber-900">
            Unassigned students ({unassignedStudents.length})
          </h3>

          <p className="mt-1 text-xs text-amber-800">
            Unlock group editing to assign these students.
          </p>

          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {unassignedStudents.map((student) => (
              <div
                key={student.id}
                className="rounded-lg border border-amber-200 bg-white p-3"
              >
                <p className="font-semibold text-slate-900">
                  {student.name}
                </p>

                <p className="text-xs text-slate-500">
                  {student.registrationNo ??
                    "No registration number"}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {groups.map((group, groupIndex) => (
          <section
            key={groupIndex}
            className="min-h-72 rounded-xl border border-slate-200 bg-slate-50 p-4"
          >
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <h3 className="font-bold text-slate-900">
                  Group {String.fromCharCode(65 + groupIndex)}
                </h3>

                <p className="text-xs text-slate-500">
                  Starts in{" "}
                  {departments[
                    groupIndex % Math.max(departments.length, 1)
                  ] ?? "Department"}
                </p>
              </div>

              <span className="rounded-full bg-slate-200 px-2 py-1 text-xs font-bold text-slate-700">
                {group.length}
              </span>
            </div>

            <div className="space-y-2">
              {group.map((student, studentIndex) => (
                <div
                  key={student.id}
                  className="rounded-lg border border-slate-200 bg-white p-3"
                >
                  <div className="flex items-start gap-2.5">

                    <span className="mt-0.5 flex h-5 min-w-5 shrink-0 items-center justify-center rounded bg-slate-100 px-1 text-xs font-bold tabular-nums text-slate-600">
                      {studentIndex + 1}
                    </span>

                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">
                        {student.name}
                      </p>

                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <p className="text-xs text-slate-500">
                          {student.registrationNo ??
                            "No registration number"}
                        </p>

                        {student.rosterGroupTag && (
                          <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                            {student.rosterGroupTag}
                          </span>
                        )}
                      </div>
                    </div>

                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

// ==========================================
// MAIN SCHEDULE FORM
// ==========================================

export default function ScheduleForm({
  onSubmit,
  isLoading,
  refreshKey,
}: {
  onSubmit: (data: GeneratorFormData) => void;
  isLoading: boolean;
  refreshKey: number;
}) {
  const [region, setRegion] =
    useState<GeneratorRegion>("NEPALI");

  const [groups, setGroups] =
    useState<GroupStudent[][]>([[], [], [], []]);

  const [savedGroups, setSavedGroups] =
    useState<GroupStudent[][]>([[], [], [], []]);

  const [newStudentGroups, setNewStudentGroups] =
    useState<GroupStudent[][]>([[], [], [], []]);

  const [unassignedStudents, setUnassignedStudents] =
    useState<GroupStudent[]>([]);

  const [newUnassignedStudents, setNewUnassignedStudents] =
    useState<GroupStudent[]>([]);

  const [savedUnassignedStudents, setSavedUnassignedStudents] =
    useState<GroupStudent[]>([]);

  const [loadingStudents, setLoadingStudents] =
    useState(true);

  const [hasSchedule, setHasSchedule] =
    useState(false);

  const [editingAssigned, setEditingAssigned] =
    useState(false);

  // Student group editing is locked by default.
  const [groupsLocked, setGroupsLocked] =
    useState(true);

  const [lastSavedAt, setLastSavedAt] =
    useState<string | null>(null);

  const [error, setError] = useState("");

  const [startDate, setStartDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const [extraDays, setExtraDays] =
    useState<GeneratorFormData["extraDays"]>(0);

  const [newCohortStartDate, setNewCohortStartDate] =
    useState(new Date().toISOString().slice(0, 10));

  const [savedScheduleStartDate, setSavedScheduleStartDate] =
    useState<string | null>(null);

  const [editablePriorities, setEditablePriorities] =
    useState<Record<string, string[]>>(
      () => copyPriorities("nepali")
    );

  const [newCohortPriorities, setNewCohortPriorities] =
    useState<Record<string, string[]>>(
      () => copyPriorities("nepali")
    );

  const [savedSchedulePriorities, setSavedSchedulePriorities] =
    useState<Record<string, string[]>>(
      () => copyPriorities("nepali")
    );

  const countryKey =
    region.toLowerCase() as GeneratorFormData["countryKey"];

  const departments = useMemo(
    () =>
      SCHEDULE_DATA[countryKey].departments.map(
        (department) => department.name
      ),
    [countryKey]
  );

  // ==========================================
  // RESET PRIORITIES ON REGION CHANGE
  // ==========================================

  useEffect(() => {
    setEditablePriorities(copyPriorities(countryKey));
  }, [countryKey]);

  // ==========================================
  // LOAD STUDENTS
  // ==========================================

  useEffect(() => {
    let active = true;

    setLoadingStudents(true);
    setGroupsLocked(true);
    setError("");

    loadRegionalStudents(region)
      .then((result) => {
        if (!active) return;

        let balanced: GroupStudent[][] = [[], [], [], []];

        // Preserve previously saved groups and their order.
        if (
          result.hasSchedule &&
          result.savedGroupIds?.length === 4
        ) {
          const byId = new Map(
            result.students.map((student) => [
              student.id,
              student,
            ])
          );

          result.savedGroupIds.forEach(
            (ids, groupIndex) =>
              ids.forEach((id) => {
                const student = byId.get(id);

                if (student) {
                  balanced[groupIndex].push(student);
                }
              })
          );
        } else {
          // Use fixed cohort assignment for new groups.
          balanced = createInitialGroups(result.students);
        }

        if (result.hasSchedule) {
          const initialNewGroups = createInitialGroups(
            result.unassignedStudents
          );

          const defaultPriorities =
            copyPriorities(countryKey);

          const storedPriorities =
            result.savedPriorities ?? defaultPriorities;

          setSavedGroups(balanced);
          setSavedUnassignedStudents([]);

          setNewStudentGroups(initialNewGroups);
          setNewUnassignedStudents([]);

          setSavedSchedulePriorities(storedPriorities);
          setNewCohortPriorities(defaultPriorities);
          setEditablePriorities(defaultPriorities);

          setGroups(initialNewGroups);
          setUnassignedStudents([]);

          const freshStartDate = new Date()
            .toISOString()
            .slice(0, 10);

          setNewCohortStartDate(freshStartDate);
          setStartDate(freshStartDate);
        } else {
          setGroups(balanced);
          setUnassignedStudents([]);
        }

        setHasSchedule(result.hasSchedule);
        setEditingAssigned(false);
        setLastSavedAt(result.lastSavedAt);
        setSavedScheduleStartDate(result.startDate);

        if (!result.hasSchedule && result.startDate) {
          setStartDate(result.startDate);
        }

        if (
          !result.hasSchedule &&
          result.savedPriorities
        ) {
          setEditablePriorities(result.savedPriorities);
        }

        setLoadingStudents(false);
      })
      .catch(() => {
        if (active) {
          setError(
            "Could not load students for this region."
          );

          setLoadingStudents(false);
        }
      });

    return () => {
      active = false;
    };
  }, [region, refreshKey, countryKey]);

  // ==========================================
  // GENERATE SCHEDULE
  // ==========================================

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const students = groups.flat();

    if (!students.length) {
      setError(
        `Add active ${region.toLowerCase()} students before generating.`
      );

      return;
    }

    if (
      students.some((student) => !student.registrationNo)
    ) {
      setError(
        "Every student must have a registration number before generating a roster."
      );

      return;
    }

    setError("");

    const rosterMember = (student: GroupStudent) =>
      createRosterMember(
        student.registrationNo!,
        student.name
      );

    // Preserve the exact group and student order.
    // No additional sorting is performed.

    const internsList = students.map(rosterMember);

    onSubmit({
      countryKey,
      region,

      studentGroups: groups.map((group) =>
        group.map(rosterMember)
      ),

      groupStudentIds: groups.map((group) =>
        group.map((student) => student.id)
      ),

      internsList,

      startingDate: new Date(`${startDate}T00:00:00`),

      extraDays,

      customPriorities: JSON.parse(
        JSON.stringify(editablePriorities)
      ),

      saveMode: hasSchedule
        ? editingAssigned
          ? "edit"
          : "append"
        : "create",
    });
  }

  // ==========================================
  // SHOW PREVIOUSLY ASSIGNED STUDENTS
  // ==========================================

  function showAssignedStudents() {
    setNewStudentGroups(
      groups.map((group) => [...group])
    );

    setNewUnassignedStudents([...unassignedStudents]);
    setNewCohortStartDate(startDate);
    setNewCohortPriorities(editablePriorities);

    setGroups(
      savedGroups.map((group) => [...group])
    );

    setUnassignedStudents([...savedUnassignedStudents]);
    setEditablePriorities(savedSchedulePriorities);

    if (savedScheduleStartDate) {
      setStartDate(savedScheduleStartDate);
    }

    setGroupsLocked(true);
    setEditingAssigned(true);
  }

  // ==========================================
  // SHOW NEW STUDENTS
  // ==========================================

  function showNewStudents() {
    setSavedGroups(
      groups.map((group) => [...group])
    );

    setSavedUnassignedStudents([...unassignedStudents]);
    setSavedSchedulePriorities(editablePriorities);

    setGroups(
      newStudentGroups.map((group) => [...group])
    );

    setUnassignedStudents([...newUnassignedStudents]);
    setEditablePriorities(newCohortPriorities);
    setStartDate(newCohortStartDate);

    setGroupsLocked(true);
    setEditingAssigned(false);
  }

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
    >
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          {hasSchedule
            ? editingAssigned
              ? "Edit assigned students"
              : "Add new students to the regional roster"
            : "Create regional roster"}
        </h2>

        <p className="mt-1 text-slate-600">
          Students are assigned using their cohort tags and
          ordered by registration number. Unlock group editing
          to rearrange students manually.
        </p>
      </div>

      {/* REGION AND START DATE */}

      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Student region
          </span>

          <select
            value={region}
            onChange={(event) =>
              setRegion(
                event.target.value as GeneratorRegion
              )
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900"
          >
            <option value="NEPALI">Nepali</option>
            <option value="INDIAN">Indian</option>
            <option value="SAARC">SAARC</option>
          </select>
        </label>

        <label>
          <span className="mb-1 block text-sm font-medium text-slate-700">
            {hasSchedule && !editingAssigned
              ? "New students’ first rotation date"
              : "First rotation date"}
          </span>

          <input
            type="date"
            value={startDate}
            onChange={(event) =>
              setStartDate(event.target.value)
            }
            required
            disabled={hasSchedule && editingAssigned}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 disabled:bg-slate-100"
          />
        </label>
      </div>

      {/* ADDITIONAL DAYS */}

      <fieldset>
        <legend className="text-sm font-medium text-slate-700">
          Additional days after the 52-week roster
        </legend>

        <p className="mt-1 text-sm text-slate-500">
          Extend only the final department posting for each group.
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {([0, 1, 2, 3] as const).map((days) => (
            <button
              key={days}
              type="button"
              aria-pressed={extraDays === days}
              onClick={() => setExtraDays(days)}
              className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${
                extraDays === days
                  ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {days === 0
                ? "No extra days"
                : `+${days} day${days === 1 ? "" : "s"}`}
            </button>
          ))}
        </div>
      </fieldset>

      {/* DEPARTMENT PRIORITIES */}

      <details className="group rounded-xl border border-slate-200 bg-slate-50">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-bold text-slate-900">
          <span>
            <span className="block">
              Department posting priorities
            </span>

            <span className="mt-1 block text-sm font-normal text-slate-600">
              Set the starting subunit order used when
              distributing each group.
            </span>
          </span>

          <span
            aria-hidden="true"
            className="text-xl text-slate-500 transition-transform group-open:rotate-180"
          >
            ⌄
          </span>
        </summary>

        <div className="space-y-3 border-t border-slate-200 p-4 sm:p-5">
          {departments.map((department) => {
            const priorityKey =
              `${department}_PRIORITY`;

            const items =
              editablePriorities[priorityKey] ?? [];

            return (
              <details
                key={department}
                className="rounded-lg border border-slate-200 bg-white"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-semibold tex
