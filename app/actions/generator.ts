"use server";

import { requireRole } from "@/app/lib/auth";
import prisma from "@/app/lib/prisma";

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
      select: { id: true, name: true, registrationNo: true, rosterGroupTag: true },
      orderBy: [{ rosterGroupTag: "asc" }, { name: "asc" }, { registrationNo: "asc" }],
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
