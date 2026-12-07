"use client";

import { useEffect, useMemo, useState } from "react";
import { loadRegionalStudents, type GeneratorRegion } from "@/app/actions/generator";
import { ALL_PRIORITIES, SCHEDULE_DATA } from "@/app/lib/data";
import { exportGroupsToPdf } from "@/app/lib/pdfGenerator";
import { createRosterMember } from "@/app/lib/roster-member";
import EditablePriorityList from "./EditablePriorityList";
import GroupAssignmentBoard, { type GroupStudent } from "./GroupAssignmentBoard";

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

function copyPriorities(countryKey: GeneratorFormData["countryKey"]): Record<string, string[]> {
  return JSON.parse(JSON.stringify(ALL_PRIORITIES[countryKey]));
}

function createInitialGroups(students: GroupStudent[]): GroupStudent[][] {
  const groups: GroupStudent[][] = [[], [], [], []];
  const taggedStudents = new Map<string, GroupStudent[]>();
  const untaggedStudents: GroupStudent[] = [];

  // Sort by registration number instead of alphabetical name.
  const sortedStudents = [...students].sort((a, b) => {
    if (!a.registrationNo && !b.registrationNo) {
      return a.id - b.id;
    }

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
    if (!student.rosterGroupTag) {
      untaggedStudents.push(student);
      continue;
    }

    taggedStudents.set(
      student.rosterGroupTag,
      [...(taggedStudents.get(student.rosterGroupTag) ?? []), student]
    );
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

export default function ScheduleForm({
  onSubmit,
  isLoading,
  refreshKey,
}: {
  onSubmit: (data: GeneratorFormData) => void;
  isLoading: boolean;
  refreshKey: number;
}) {
  const [region, setRegion] = useState<GeneratorRegion>("NEPALI");
  const [groups, setGroups] = useState<GroupStudent[][]>([[], [], [], []]);
  const [savedGroups, setSavedGroups] = useState<GroupStudent[][]>([[], [], [], []]);
  const [newStudentGroups, setNewStudentGroups] = useState<GroupStudent[][]>([[], [], [], []]);
  const [unassignedStudents, setUnassignedStudents] = useState<GroupStudent[]>([]);
  const [newUnassignedStudents, setNewUnassignedStudents] = useState<GroupStudent[]>([]);
  const [savedUnassignedStudents, setSavedUnassignedStudents] = useState<GroupStudent[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [hasSchedule, setHasSchedule] = useState(false);
  const [editingAssigned, setEditingAssigned] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [extraDays, setExtraDays] = useState<GeneratorFormData["extraDays"]>(0);
  const [newCohortStartDate, setNewCohortStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [savedScheduleStartDate, setSavedScheduleStartDate] = useState<string | null>(null);

  const [editablePriorities, setEditablePriorities] = useState<Record<string, string[]>>(
    () => copyPriorities("nepali")
  );

  const [newCohortPriorities, setNewCohortPriorities] = useState<Record<string, string[]>>(
    () => copyPriorities("nepali")
  );

  const [savedSchedulePriorities, setSavedSchedulePriorities] = useState<Record<string, string[]>>(
    () => copyPriorities("nepali")
  );

  const countryKey = region.toLowerCase() as GeneratorFormData["countryKey"];

  const departments = useMemo(
    () => SCHEDULE_DATA[countryKey].departments.map((department) => department.name),
    [countryKey]
  );

  useEffect(() => {
    setEditablePriorities(copyPriorities(countryKey));
  }, [countryKey]);

  useEffect(() => {
    let active = true;
    setLoadingStudents(true);
    setError("");

    loadRegionalStudents(region)
      .then((result) => {
        if (!active) return;

        let balanced: GroupStudent[][] = [[], [], [], []];

        if (result.hasSchedule && result.savedGroupIds?.length === 4) {
          const byId = new Map(
            result.students.map((student) => [student.id, student])
          );

          result.savedGroupIds.forEach((ids, groupIndex) =>
            ids.forEach((id) => {
              const student = byId.get(id);

              if (student) {
                balanced[groupIndex].push(student);
              }
            })
          );
        } else {
          balanced = createInitialGroups(result.students);
        }

        if (result.hasSchedule) {
          const initialNewGroups = createInitialGroups(
            result.unassignedStudents
          );

          const defaultPriorities = copyPriorities(countryKey);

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

        if (!result.hasSchedule && result.savedPriorities) {
          setEditablePriorities(result.savedPriorities);
        }

        setLoadingStudents(false);
      })
      .catch(() => {
        if (active) {
          setError("Could not load students for this region.");
          setLoadingStudents(false);
        }
      });

    return () => {
      active = false;
    };
  }, [region, refreshKey, countryKey]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const students = groups.flat();

    if (!students.length) {
      setError(
        `Add active ${region.toLowerCase()} students before generating.`
      );
      return;
    }

    if (students.some((student) => !student.registrationNo)) {
      setError(
        "Every student must have a registration number before generating a roster."
      );
      return;
    }

    const rosterMember = (student: GroupStudent) =>
      createRosterMember(student.registrationNo!, student.name);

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

  function showAssignedStudents() {
    setNewStudentGroups(groups.map((group) => [...group]));
    setNewUnassignedStudents([...unassignedStudents]);
    setNewCohortStartDate(startDate);
    setNewCohortPriorities(editablePriorities);
    setGroups(savedGroups.map((group) => [...group]));
    setUnassignedStudents([...savedUnassignedStudents]);
    setEditablePriorities(savedSchedulePriorities);

    if (savedScheduleStartDate) {
      setStartDate(savedScheduleStartDate);
    }

    setEditingAssigned(true);
  }

  function showNewStudents() {
    setSavedGroups(groups.map((group) => [...group]));
    setSavedUnassignedStudents([...unassignedStudents]);
    setSavedSchedulePriorities(editablePriorities);
    setGroups(newStudentGroups.map((group) => [...group]));
    setUnassignedStudents([...newUnassignedStudents]);
    setEditablePriorities(newCohortPriorities);
    setStartDate(newCohortStartDate);
    setEditingAssigned(false);
  }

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
          Students are loaded from the CMS. Drag them between groups,
          or drag an unassigned student into a group, before previewing
          the schedule.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Student region
          </span>

          <select
            value={region}
            onChange={(event) =>
              setRegion(event.target.value as GeneratorRegion)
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
            onChange={(event) => setStartDate(event.target.value)}
            required
            disabled={hasSchedule && editingAssigned}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 disabled:bg-slate-100"
          />
        </label>
      </div>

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

      <details className="group rounded-xl border border-slate-200 bg-slate-50">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-bold text-slate-900">
          <span>
            <span className="block">
              Department posting priorities
            </span>

            <span className="mt-1 block text-sm font-normal text-slate-600">
              Set the starting subunit order used when distributing each group.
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
            const priorityKey = `${department}_PRIORITY`;
            const items = editablePriorities[priorityKey] ?? [];

            return (
              <details
                key={department}
                className="rounded-lg border border-slate-200 bg-white"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-semibold text-slate-800">
                  <span>{department}</span>

                  <span className="text-sm font-normal text-slate-500">
                    {items.length} postings · click to reorder
                  </span>
                </summary>

                <div className="border-t border-slate-100 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-slate-600">
                      Drag items into the required priority order.
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        setEditablePriorities((current) => ({
                          ...current,
                          [priorityKey]: [
                            ...(
                              ALL_PRIORITIES[countryKey][
                                priorityKey as keyof typeof ALL_PRIORITIES[typeof countryKey]
                              ] ?? []
                            ),
                          ],
                        }))
                      }
                      className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Reset {department}
                    </button>
                  </div>

                  {items.length ? (
                    <EditablePriorityList
                      items={items}
                      setItems={(newOrder) =>
                        setEditablePriorities((current) => ({
                          ...current,
                          [priorityKey]: newOrder,
                        }))
                      }
                    />
                  ) : (
                    <p className="text-sm text-amber-700">
                      No priority list is configured for this department.
                    </p>
                  )}
                </div>
              </details>
            );
          })}

          <button
            type="button"
            onClick={() =>
              setEditablePriorities(copyPriorities(countryKey))
            }
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Reset all priorities
          </button>
        </div>
      </details>

      {hasSchedule && (
        <div className="rounded-lg border border-blue-300 bg-blue-50 p-4 text-blue-950">
          <p className="font-bold">
            {editingAssigned
              ? "Editing assigned students"
              : "Creating a separate roster for new students"}
          </p>

          <p className="mt-1 text-sm">
            {editingAssigned
              ? `Changes take effect tomorrow; duties and attendance through today are preserved.${
                  lastSavedAt
                    ? ` Last saved on ${new Date(lastSavedAt).toLocaleString()}.`
                    : ""
                }`
              : "Only unassigned students are included. Their rotations begin from the date selected above, and their generated Excel contains only this new cohort."}
          </p>
        </div>
      )}

      {loadingStudents ? (
        <div className="rounded-lg bg-slate-50 p-8 text-center text-slate-500">
          Loading regional students...
        </div>
      ) : (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled={groups.flat().length === 0}
              onClick={() =>
                exportGroupsToPdf({
                  region,
                  groups,
                  departments,
                })
              }
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Download groups PDF
            </button>

            {hasSchedule && (
              <button
                type="button"
                onClick={
                  editingAssigned
                    ? showNewStudents
                    : showAssignedStudents
                }
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                {editingAssigned
                  ? "Back to new students"
                  : "Edit assigned students"}
              </button>
            )}
          </div>

          <GroupAssignmentBoard
            groups={groups}
            setGroups={setGroups}
            unassignedStudents={unassignedStudents}
            setUnassignedStudents={setUnassignedStudents}
            departments={departments}
          />
        </section>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <p className="text-sm text-slate-500">
          {groups.flat().length} assigned ·{" "}
          {unassignedStudents.length} unassigned · Group sizes{" "}
          {groups.map((group) => group.length).join(" / ")}
        </p>

        <button
          type="submit"
          disabled={
            isLoading ||
            loadingStudents ||
            groups.flat().length === 0
          }
          className="rounded-lg bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {isLoading
            ? "Generating..."
            : hasSchedule
              ? editingAssigned
                ? "Preview future schedule changes"
                : "Generate new-student roster"
              : "Generate four-group schedule"}
        </button>
      </div>
    </form>
  );
          }
