"use server";

import { requireRole } from "@/app/lib/auth";
import prisma from "@/app/lib/prisma";
import { revalidateTag } from "next/cache";

const REGIONS = ["NEPALI", "INDIAN", "SAARC"] as const;
export type GeneratorRegion = (typeof REGIONS)[number];

export async function loadRegionalStudents(region: GeneratorRegion) {
  await requireRole("ADMIN");
  if (!REGIONS.includes(region)) return { students: [], unassignedStudents: [], hasSchedule: false, lastSavedAt: null, startDate: null, savedGroupIds: null, savedPriorities: null };

  const [batch, allStudents] = await Promise.all([
    prisma.scheduleBatch.findUnique({
      where: { region },
      select: { id: true, lockedAt: true, startDate: true, groups: true, priorities: true },
    }),
    prisma.intern.findMany({
      where: {
        region: { equals: region, mode: "insensitive" },
        user: { isActive: true },
      },
      select: { id: true, name: true, registrationNo: true, rosterGroupTag: true, rosterOrder: true },
      orderBy: [{ rosterGroupTag: "asc" }, { rosterOrder: "asc" }, { name: "asc" }, { registrationNo: "asc" }],
    }),
  ]);
  const savedGroupIds = batch && Array.isArray(batch.groups)
    ? batch.groups.map((group) => Array.isArray(group) ? group.filter((id): id is number => typeof id === "number") : [])
    : null;
  const assignedIds = new Set(savedGroupIds?.flat() ?? []);
  const savedPriorities = batch?.priorities && typeof batch.priorities === "object" && !Array.isArray(batch.priorities)
    ? Object.fromEntries(Object.entries(batch.priorities).filter((entry): entry is [string, string[]] => Array.isArray(entry[1]) && entry[1].every((item) => typeof item === "string")))
    : null;
  const students = batch ? allStudents.filter((student) => assignedIds.has(student.id)) : allStudents;
  const unassignedStudents = batch ? allStudents.filter((student) => !assignedIds.has(student.id)) : [];

  return {
    students,
    unassignedStudents,
    hasSchedule: Boolean(batch),
    lastSavedAt: batch?.lockedAt.toISOString() ?? null,
    startDate: batch?.startDate.toISOString().slice(0, 10) ?? null,
    savedGroupIds,
    savedPriorities,
  };
}

export async function saveRegionalGroupArrangement(region: GeneratorRegion, groupStudentIds: number[][]) {
  await requireRole("ADMIN");
  if (!REGIONS.includes(region) || groupStudentIds.length !== 4) return { success: false, message: "Invalid group arrangement." };

  const batch = await prisma.scheduleBatch.findUnique({ where: { region }, select: { id: true, groups: true } });
  if (!batch) return { success: false, message: `${region} does not have a saved roster.` };

  const nextIds = groupStudentIds.flat();
  if (nextIds.some((id) => !Number.isInteger(id)) || new Set(nextIds).size !== nextIds.length) {
    return { success: false, message: "Each student must appear in exactly one group." };
  }
  const savedIds = Array.isArray(batch.groups)
    ? batch.groups.flatMap((group) => Array.isArray(group) ? group.filter((id): id is number => typeof id === "number") : [])
    : [];
  if (savedIds.length !== nextIds.length || savedIds.some((id) => !nextIds.includes(id))) {
    return { success: false, message: "Group membership changed. Keep every assigned student in a group before saving." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.scheduleBatch.update({ where: { id: batch.id }, data: { groups: groupStudentIds, lockedAt: new Date() } });
    for (const [groupIndex, studentIds] of groupStudentIds.entries()) {
      for (const [rosterOrder, id] of studentIds.entries()) {
        await tx.intern.update({
          where: { id },
          data: { rosterGroupTag: `COHORT-${String.fromCharCode(65 + groupIndex)}`, rosterOrder },
        });
      }
    }
  });
  revalidateTag("cms-schedules");
  revalidateTag("cms-students");
  return { success: true, message: "Group cohorts and student order saved." };
}

export async function saveUnassignedGroupArrangement(region: GeneratorRegion, groupStudentIds: number[][], unassignedStudentIds: number[]) {
  await requireRole("ADMIN");
  if (!REGIONS.includes(region) || groupStudentIds.length !== 4) return { success: false, message: "Invalid group arrangement." };

  const arrangedIds = [...groupStudentIds.flat(), ...unassignedStudentIds];
  if (arrangedIds.some((id) => !Number.isInteger(id)) || new Set(arrangedIds).size !== arrangedIds.length) {
    return { success: false, message: "Each student must appear only once in the arrangement." };
  }

  const [batch, eligibleStudents] = await Promise.all([
    prisma.scheduleBatch.findUnique({ where: { region }, select: { groups: true } }),
    prisma.intern.findMany({
      where: { region: { equals: region, mode: "insensitive" }, user: { isActive: true } },
      select: { id: true },
    }),
  ]);
  const assignedIds = new Set(batch && Array.isArray(batch.groups)
    ? batch.groups.flatMap((group) => Array.isArray(group) ? group.filter((id): id is number => typeof id === "number") : [])
    : []);
  const eligibleIds = eligibleStudents.map((student) => student.id).filter((id) => !assignedIds.has(id));
  if (eligibleIds.length !== arrangedIds.length || eligibleIds.some((id) => !arrangedIds.includes(id))) {
    return { success: false, message: "The unassigned student list changed. Reload before saving the arrangement." };
  }

  await prisma.$transaction(async (tx) => {
    for (const [groupIndex, studentIds] of groupStudentIds.entries()) {
      for (const [rosterOrder, id] of studentIds.entries()) {
        await tx.intern.update({
          where: { id },
          data: { rosterGroupTag: `COHORT-${String.fromCharCode(65 + groupIndex)}`, rosterOrder },
        });
      }
    }
    for (const [rosterOrder, id] of unassignedStudentIds.entries()) {
      await tx.intern.update({ where: { id }, data: { rosterGroupTag: "UNASSIGNED", rosterOrder } });
    }
  });
  revalidateTag("cms-students");
  return { success: true, message: "Unassigned student cohorts and order saved." };
}
