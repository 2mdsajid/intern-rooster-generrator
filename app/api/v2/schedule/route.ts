import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getCurrentUser } from "@/app/lib/auth";
import prisma from "@/app/lib/prisma";
import type { AllSchedules, DepartmentData } from "@/app/lib/types";
import { registrationFromRosterMember } from "@/app/lib/roster-member";

type SaveBody = {
  schedules: AllSchedules;
  departmentData: DepartmentData;
  region: "NEPALI" | "INDIAN" | "SAARC";
  countryKey: string;
  startingDate: string;
  groupStudentIds: number[][];
  customPriorities: Record<string, string[]>;
};

type TxClient = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

type DutyRow = {
  startDate: Date;
  endDate: Date;
  internId: number;
  subunitId: number;
  scheduleBatchId: string;
};

const TRANSACTION_OPTIONS = { maxWait: 10000, timeout: 30000 };

async function ensureDepartmentsAndSubunits(
  tx: TxClient,
  schedules: AllSchedules,
  departmentData: DepartmentData,
) {
  const existingDepartments = await tx.department.findMany();
  const departmentMap = new Map(existingDepartments.map((d) => [d.name, d]));

  for (const departmentName of Object.keys(schedules)) {
    if (!departmentMap.has(departmentName)) {
      const created = await tx.department.create({ data: { name: departmentName } });
      departmentMap.set(departmentName, created);
    }
  }

  const existingSubunits = await tx.subunit.findMany();
  const subunitKey = (departmentId: number, name: string) => `${departmentId}::${name}`;
  const subunitMap = new Map(existingSubunits.map((s) => [subunitKey(s.departmentId, s.name), s]));

  const missingSubunits: { name: string; departmentId: number }[] = [];
  for (const departmentName of Object.keys(schedules)) {
    const department = departmentMap.get(departmentName)!;
    for (const subunitName of departmentData[departmentName] || []) {
      const key = subunitKey(department.id, subunitName);
      if (!subunitMap.has(key)) {
        missingSubunits.push({ name: subunitName, departmentId: department.id });
        subunitMap.set(key, { id: -1, name: subunitName, departmentId: department.id });
      }
    }
  }

  if (missingSubunits.length > 0) {
    await tx.subunit.createMany({ data: missingSubunits });
    const refreshedSubunits = await tx.subunit.findMany();
    subunitMap.clear();
    for (const s of refreshedSubunits) {
      subunitMap.set(subunitKey(s.departmentId, s.name), s);
    }
  }

  return { departmentMap, subunitMap, subunitKey };
}

async function saveDutiesInBatch(
  tx: TxClient,
  studentIds: number[],
  dutyRows: DutyRow[],
  updateExistingEndDate: boolean,
) {
  if (!dutyRows.length) return;

  const dutyKey = (internId: number, subunitId: number, startDate: Date) =>
    `${internId}::${subunitId}::${startDate.getTime()}`;
  const deduped = new Map<string, DutyRow>();
  for (const row of dutyRows) {
    deduped.set(dutyKey(row.internId, row.subunitId, row.startDate), row);
  }

  const existingDuties = await tx.duty.findMany({
    where: { internId: { in: studentIds } },
    select: { id: true, internId: true, subunitId: true, startDate: true },
  });
  const existingMap = new Map(
    existingDuties.map((d) => [dutyKey(d.internId, d.subunitId, d.startDate), d.id]),
  );

  const toCreate: DutyRow[] = [];
  const toUpdate: { id: number; endDate: Date; scheduleBatchId: string }[] = [];

  for (const [key, row] of deduped.entries()) {
    const existingId = existingMap.get(key);
    if (existingId !== undefined) {
      toUpdate.push({ id: existingId, endDate: row.endDate, scheduleBatchId: row.scheduleBatchId });
    } else {
      toCreate.push(row);
    }
  }

  if (toCreate.length > 0) {
    await tx.duty.createMany({ data: toCreate, skipDuplicates: true });
  }

  for (const item of toUpdate) {
    await tx.duty.update({
      where: { id: item.id },
      data: updateExistingEndDate
        ? { endDate: item.endDate, scheduleBatchId: item.scheduleBatchId }
        : { scheduleBatchId: item.scheduleBatchId },
    });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ message: "Administrator access is required." }, { status: 401 });

  const body = await request.json() as SaveBody;
  if (!["NEPALI", "INDIAN", "SAARC"].includes(body.region) || !body.schedules || !body.departmentData || !Array.isArray(body.groupStudentIds) || body.groupStudentIds.length !== 4) {
    return NextResponse.json({ message: "Invalid regional schedule data." }, { status: 400 });
  }
  if (await prisma.scheduleBatch.findUnique({ where: { region: body.region } })) {
    return NextResponse.json({ message: `${body.region} already has a schedule. Reload it and use Save Future Changes.` }, { status: 409 });
  }

  const studentIds = [...new Set(body.groupStudentIds.flat())];
  const students = await prisma.intern.findMany({
    where: { id: { in: studentIds }, region: { equals: body.region, mode: "insensitive" }, user: { isActive: true } },
    select: { id: true, registrationNo: true },
  });
  if (students.length !== studentIds.length) return NextResponse.json({ message: "One or more group members are invalid or inactive." }, { status: 400 });
  if (students.some((student) => !student.registrationNo)) return NextResponse.json({ message: "Every group member must have a registration number." }, { status: 400 });
  const studentsByRegistration = new Map(students.map((student) => [student.registrationNo!, student]));

  try {
    await prisma.$transaction(async (tx) => {
      const batch = await tx.scheduleBatch.create({
        data: {
          region: body.region,
          curriculum: body.countryKey.toUpperCase(),
          startDate: new Date(body.startingDate),
          groups: body.groupStudentIds,
          priorities: body.customPriorities,
          createdById: user.id,
        },
      });

      const { departmentMap, subunitMap, subunitKey } = await ensureDepartmentsAndSubunits(tx, body.schedules, body.departmentData);
      const dutyRows: DutyRow[] = [];

      for (const [departmentName, departmentSchedule] of Object.entries(body.schedules)) {
        const department = departmentMap.get(departmentName)!;
        for (const [weekRange, weekData] of Object.entries(departmentSchedule)) {
          const [startText, endText] = weekRange.split(" to ");
          const startDate = new Date(startText);
          const endDate = new Date(endText);
          if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) throw new Error(`Invalid week range: ${weekRange}`);
          for (const [subunitName, internNames] of Object.entries(weekData)) {
            const subunit = subunitMap.get(subunitKey(department.id, subunitName));
            if (!subunit) continue;
            for (const rosterMember of internNames) {
              const registrationNo = registrationFromRosterMember(rosterMember);
              const intern = studentsByRegistration.get(registrationNo);
              if (!intern) throw new Error(`Registration number ${registrationNo} is not in the selected regional groups.`);
              dutyRows.push({ startDate, endDate, internId: intern.id, subunitId: subunit.id, scheduleBatchId: batch.id });
            }
          }
        }
      }

      await saveDutiesInBatch(tx, studentIds, dutyRows, false);
    }, TRANSACTION_OPTIONS);

    for (const tag of ["cms-schedules", "cms-departments", "cms-students", "cms-student", "cms-dashboard"]) revalidateTag(tag);
    return NextResponse.json({ message: `${body.region} schedule saved. Future postings can be edited later without changing completed duties.` });
  } catch (error) {
    console.error("Failed to save regional schedule:", error);
    if (await prisma.scheduleBatch.findUnique({ where: { region: body.region } })) return NextResponse.json({ message: `${body.region} schedule already exists. Reload it before editing.` }, { status: 409 });
    return NextResponse.json({ message: "The schedule could not be saved." }, { status: 500 });
  }
}

/** Adds a separately generated cohort to an existing regional schedule. */
export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ message: "Administrator access is required." }, { status: 401 });

  const body = await request.json() as SaveBody;
  if (!(["NEPALI", "INDIAN", "SAARC"] as string[]).includes(body.region) || !body.schedules || !body.departmentData || !Array.isArray(body.groupStudentIds) || body.groupStudentIds.length !== 4) {
    return NextResponse.json({ message: "Invalid new-student schedule data." }, { status: 400 });
  }
  const batch = await prisma.scheduleBatch.findUnique({ where: { region: body.region } });
  if (!batch) return NextResponse.json({ message: `${body.region} does not have a schedule to add students to.` }, { status: 404 });

  const storedGroups = Array.isArray(batch.groups) ? batch.groups : [];
  const existingGroups = Array.from({ length: 4 }, (_, index) => {
    const group = storedGroups[index];
    return Array.isArray(group) ? group.filter((id): id is number => typeof id === "number") : [];
  });
  const existingStudentIds = new Set(existingGroups.flat());
  const groupedIds = body.groupStudentIds.flat();
  const studentIds = [...new Set(groupedIds)];
  if (!studentIds.length) return NextResponse.json({ message: "Assign at least one new student before saving." }, { status: 400 });
  if (studentIds.length !== groupedIds.length) return NextResponse.json({ message: "A student cannot be assigned to more than one group." }, { status: 400 });
  if (studentIds.some((id) => existingStudentIds.has(id))) return NextResponse.json({ message: "One or more students are already part of the saved roster. Reload and try again." }, { status: 409 });

  const students = await prisma.intern.findMany({
    where: { id: { in: studentIds }, region: { equals: body.region, mode: "insensitive" }, user: { isActive: true } },
    select: { id: true, registrationNo: true },
  });
  if (students.length !== studentIds.length) return NextResponse.json({ message: "One or more new students are invalid or inactive." }, { status: 400 });
  if (students.some((student) => !student.registrationNo)) return NextResponse.json({ message: "Every new student must have a registration number." }, { status: 400 });
  const studentsByRegistration = new Map(students.map((student) => [student.registrationNo!, student]));

  try {
    await prisma.$transaction(async (tx) => {
      const { departmentMap, subunitMap, subunitKey } = await ensureDepartmentsAndSubunits(tx, body.schedules, body.departmentData);
      const dutyRows: DutyRow[] = [];

      for (const [departmentName, departmentSchedule] of Object.entries(body.schedules)) {
        const department = departmentMap.get(departmentName)!;
        for (const [weekRange, weekData] of Object.entries(departmentSchedule)) {
          const [startText, endText] = weekRange.split(" to ");
          const startDate = new Date(startText);
          const endDate = new Date(endText);
          if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) throw new Error(`Invalid week range: ${weekRange}`);
          for (const [subunitName, internNames] of Object.entries(weekData)) {
            const subunit = subunitMap.get(subunitKey(department.id, subunitName));
            if (!subunit) continue;
            for (const rosterMember of internNames) {
              const registrationNo = registrationFromRosterMember(rosterMember);
              const intern = studentsByRegistration.get(registrationNo);
              if (!intern) throw new Error(`Registration number ${registrationNo} is not part of the new cohort.`);
              dutyRows.push({ startDate, endDate, internId: intern.id, subunitId: subunit.id, scheduleBatchId: batch.id });
            }
          }
        }
      }

      await saveDutiesInBatch(tx, studentIds, dutyRows, true);

      await tx.scheduleBatch.update({
        where: { id: batch.id },
        data: {
          groups: existingGroups.map((group, index) => [...group, ...body.groupStudentIds[index]]),
          lockedAt: new Date(),
        },
      });
    }, TRANSACTION_OPTIONS);

    for (const tag of ["cms-schedules", "cms-departments", "cms-students", "cms-student", "cms-dashboard"]) revalidateTag(tag);
    return NextResponse.json({ message: `${studentIds.length} new student${studentIds.length === 1 ? "" : "s"} added from the selected start date. The existing roster was unchanged.` });
  } catch (error) {
    console.error("Failed to append new-student schedule:", error);
    return NextResponse.json({ message: "The new-student schedule could not be saved." }, { status: 500 });
  }
}

/**
 * Updates an existing regional roster without rewriting history. The edited
 * schedule becomes effective tomorrow, so today's and all earlier duty days
 * continue to count (with explicit attendance/leave records taking priority).
 */
export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ message: "Administrator access is required." }, { status: 401 });

  const body = await request.json() as SaveBody;
  if (!(["NEPALI", "INDIAN", "SAARC"] as string[]).includes(body.region) || !body.schedules || !body.departmentData || !Array.isArray(body.groupStudentIds) || body.groupStudentIds.length !== 4) {
    return NextResponse.json({ message: "Invalid regional schedule data." }, { status: 400 });
  }

  const batch = await prisma.scheduleBatch.findUnique({ where: { region: body.region } });
  if (!batch) return NextResponse.json({ message: `${body.region} does not have a saved schedule to edit.` }, { status: 404 });

  const groupedIds = body.groupStudentIds.flat();
  const studentIds = [...new Set(groupedIds)];
  if (studentIds.length !== groupedIds.length) return NextResponse.json({ message: "A student cannot be assigned to more than one group." }, { status: 400 });

  const students = await prisma.intern.findMany({
    where: { id: { in: studentIds }, region: { equals: body.region, mode: "insensitive" }, user: { isActive: true } },
    select: { id: true, registrationNo: true },
  });
  if (students.length !== studentIds.length) return NextResponse.json({ message: "One or more group members are invalid or inactive." }, { status: 400 });
  if (students.some((student) => !student.registrationNo)) return NextResponse.json({ message: "Every group member must have a registration number." }, { status: 400 });
  const studentsByRegistration = new Map(students.map((student) => [student.registrationNo!, student]));

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const effectiveDate = new Date(today);
  effectiveDate.setUTCDate(effectiveDate.getUTCDate() + 1);

  try {
    await prisma.$transaction(async (tx) => {
      const previousGroups = Array.isArray(batch.groups)
        ? batch.groups.flatMap((group) => Array.isArray(group) ? group.filter((id): id is number => typeof id === "number") : [])
        : [];
      const affectedStudentIds = [...new Set([...previousGroups, ...studentIds])];

      // Preserve the completed portion of a duty that crosses the edit cutoff.
      await tx.duty.updateMany({
        where: { scheduleBatchId: batch.id, startDate: { lt: effectiveDate }, endDate: { gte: effectiveDate } },
        data: { endDate: today },
      });
      await tx.duty.deleteMany({ where: { scheduleBatchId: batch.id, startDate: { gte: effectiveDate } } });

      // Future attendance exceptions (for example, approved leave) survive the
      // rewrite and are re-linked to the newly generated duty below.
      if (affectedStudentIds.length) {
        await tx.attendance.updateMany({
          where: { internId: { in: affectedStudentIds }, date: { gte: effectiveDate } },
          data: { dutyId: null },
        });
      }

      const { departmentMap, subunitMap, subunitKey } = await ensureDepartmentsAndSubunits(tx, body.schedules, body.departmentData);
      const dutyRows: DutyRow[] = [];

      for (const [departmentName, departmentSchedule] of Object.entries(body.schedules)) {
        const department = departmentMap.get(departmentName)!;
        for (const [weekRange, weekData] of Object.entries(departmentSchedule)) {
          const [startText, endText] = weekRange.split(" to ");
          const generatedStart = new Date(startText);
          const endDate = new Date(endText);
          if (Number.isNaN(generatedStart.getTime()) || Number.isNaN(endDate.getTime()) || endDate < effectiveDate) continue;
          const startDate = generatedStart < effectiveDate ? effectiveDate : generatedStart;

          for (const [subunitName, internNames] of Object.entries(weekData)) {
            const subunit = subunitMap.get(subunitKey(department.id, subunitName));
            if (!subunit) continue;
            for (const rosterMember of internNames) {
              const registrationNo = registrationFromRosterMember(rosterMember);
              const intern = studentsByRegistration.get(registrationNo);
              if (!intern) throw new Error(`Registration number ${registrationNo} is not in the selected regional groups.`);
              dutyRows.push({ startDate, endDate, internId: intern.id, subunitId: subunit.id, scheduleBatchId: batch.id });
            }
          }
        }
      }

      await saveDutiesInBatch(tx, studentIds, dutyRows, true);

      if (affectedStudentIds.length) {
        const futureAttendance = await tx.attendance.findMany({
          where: { internId: { in: affectedStudentIds }, date: { gte: effectiveDate } },
          select: { id: true, internId: true, date: true },
        });
        for (const attendance of futureAttendance) {
          const duty = await tx.duty.findFirst({
            where: { internId: attendance.internId, startDate: { lte: attendance.date }, endDate: { gte: attendance.date } },
            select: { id: true },
          });
          if (duty) await tx.attendance.update({ where: { id: attendance.id }, data: { dutyId: duty.id } });
        }
      }

      await tx.scheduleBatch.update({
        where: { id: batch.id },
        data: { groups: body.groupStudentIds, priorities: body.customPriorities, curriculum: body.countryKey.toUpperCase(), lockedAt: new Date() },
      });
    }, TRANSACTION_OPTIONS);

    for (const tag of ["cms-schedules", "cms-departments", "cms-students", "cms-student", "cms-dashboard", "cms-attendance"]) revalidateTag(tag);
    return NextResponse.json({ message: `${body.region} future schedule updated. Duties and attendance through today were preserved.` });
  } catch (error) {
    console.error("Failed to update regional schedule:", error);
    return NextResponse.json({ message: "The future schedule could not be updated." }, { status: 500 });
  }
}
