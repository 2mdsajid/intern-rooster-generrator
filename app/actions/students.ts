"use server";

import { revalidateTag } from "next/cache";
import prisma from "@/app/lib/prisma";
import type { ActionState, BulkImportState, ImportedStudentCredential } from "@/app/lib/action-state";
import { requireRole } from "@/app/lib/auth";
import { generateTemporaryPassword, hashPassword } from "@/app/lib/password";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

const REGIONS = new Set(["NEPALI", "INDIAN", "SAARC"]);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type StudentImportRow = {
  name: string;
  email: string;
  registrationNo: string;
  region: string;
  phone: string | null;
  batch: string | null;
  rosterGroupTag: string | null;
  curriculum: string | null;
};

type PreparedCredential = ImportedStudentCredential & { passwordHash: string };

function optionalJsonText(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function parseImportRows(value: unknown): { rows?: StudentImportRow[]; error?: string } {
  if (!Array.isArray(value)) return { error: "JSON must contain an array of students." };
  if (value.length === 0) return { error: "The JSON array is empty." };
  if (value.length > 500) return { error: "Import at most 500 students at a time." };

  const rows: StudentImportRow[] = [];
  const emails = new Set<string>();
  const registrationNumbers = new Set<string>();

  for (let index = 0; index < value.length; index += 1) {
    const raw = value[index];
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { error: `Student ${index + 1} must be a JSON object.` };
    }
    const record = raw as Record<string, unknown>;
    const name = typeof record.name === "string" ? record.name.trim() : "";
    const email = typeof record.email === "string" ? record.email.trim().toLowerCase() : "";
    const registrationNo = typeof record.registrationNo === "string" ? record.registrationNo.trim().toUpperCase() : "";
    const region = typeof record.region === "string" ? record.region.trim().toUpperCase() : "";

    if (!name || !email || !registrationNo || !region) {
      return { error: `Student ${index + 1}: name, email, registrationNo, and region are required.` };
    }
    if (!EMAIL_PATTERN.test(email)) return { error: `Student ${index + 1}: enter a valid email address.` };
    if (!REGIONS.has(region)) return { error: `Student ${index + 1}: region must be NEPALI, INDIAN, or SAARC.` };
    if (emails.has(email)) return { error: `The email ${email} appears more than once in the JSON.` };
    if (registrationNumbers.has(registrationNo)) return { error: `Registration number ${registrationNo} appears more than once in the JSON.` };

    emails.add(email);
    registrationNumbers.add(registrationNo);
    rows.push({
      name,
      email,
      registrationNo,
      region,
      phone: optionalJsonText(record.phone),
      batch: optionalJsonText(record.batch),
      rosterGroupTag: optionalJsonText(record.rosterGroupTag)?.toUpperCase() ?? null,
      curriculum: optionalJsonText(record.curriculum)?.toUpperCase() ?? null,
    });
  }

  return { rows };
}

export async function createStudent(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireRole("ADMIN");

  const name = text(formData, "name");
  const email = text(formData, "email").toLowerCase();
  const registrationNo = text(formData, "registrationNo").toUpperCase();
  const region = text(formData, "region");
  const phone = text(formData, "phone") || null;
  const batch = text(formData, "batch") || null;
  const rosterGroupTag = text(formData, "rosterGroupTag").toUpperCase() || null;
  const curriculum = text(formData, "curriculum") || region;

  if (!name || !email || !registrationNo || !region) {
    return { error: "Name, email, registration number, and region are required." };
  }
  if (!REGIONS.has(region)) return { error: "Select Nepali, Indian, or SAARC as the region." };
  if (!EMAIL_PATTERN.test(email)) {
    return { error: "Enter a valid email address." };
  }

  const duplicate = await prisma.user.findUnique({ where: { email } });
  if (duplicate) return { error: "That email address is already registered." };
  const duplicateRegistration = await prisma.intern.findUnique({ where: { registrationNo } });
  if (duplicateRegistration) return { error: "That registration number is already registered." };

  const temporaryPassword = generateTemporaryPassword();
  try {
    await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash: await hashPassword(temporaryPassword),
          role: "STUDENT",
          mustChangePassword: true,
        },
      });

      await tx.intern.create({ data: { name, registrationNo, region, phone, batch, rosterGroupTag, curriculum, userId: user.id } });
    });
  } catch {
    return { error: "The student could not be created. Check the email and registration number." };
  }

  revalidateTag("cms-students");
  revalidateTag("cms-student");
  return {
    success: `${name}'s account was created. Copy the temporary password now; it will not be shown again.`,
    temporaryPassword,
  };
}

export async function importStudentsJson(_state: BulkImportState, formData: FormData): Promise<BulkImportState> {
  await requireRole("ADMIN");
  const source = text(formData, "studentsJson");
  if (!source) return { error: "Paste JSON or choose a JSON file first." };

  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    return { error: "The supplied text is not valid JSON." };
  }

  const validated = parseImportRows(parsed);
  if (!validated.rows) return { error: validated.error ?? "The student data is invalid." };
  const rows = validated.rows;

  const [existingUsers, existingInterns] = await Promise.all([
    prisma.user.findMany({ where: { email: { in: rows.map((row) => row.email) } }, select: { email: true } }),
    prisma.intern.findMany({ where: { registrationNo: { in: rows.map((row) => row.registrationNo) } }, select: { registrationNo: true } }),
  ]);
  if (existingUsers.length) return { error: `Already registered email: ${existingUsers[0].email}` };
  if (existingInterns.length) return { error: `Already registered number: ${existingInterns[0].registrationNo}` };

  const credentials: PreparedCredential[] = await Promise.all(rows.map(async (row) => {
    const temporaryPassword = generateTemporaryPassword();
    return {
      name: row.name,
      email: row.email,
      registrationNo: row.registrationNo,
      temporaryPassword,
      passwordHash: await hashPassword(temporaryPassword),
    };
  }));

  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.createMany({
        data: rows.map((row, index) => ({
          email: row.email,
          passwordHash: credentials[index].passwordHash,
          role: "STUDENT",
          mustChangePassword: true,
        })),
      });
      const createdUsers = await tx.user.findMany({
        where: { email: { in: rows.map((row) => row.email) } },
        select: { id: true, email: true },
      });
      const userIdByEmail = new Map(createdUsers.map((user) => [user.email, user.id]));
      if (userIdByEmail.size !== rows.length) throw new Error("Not every student account was created.");
      await tx.intern.createMany({
        data: rows.map((row) => ({
          name: row.name,
          registrationNo: row.registrationNo,
          region: row.region,
          phone: row.phone,
          batch: row.batch,
          rosterGroupTag: row.rosterGroupTag,
          curriculum: row.curriculum ?? row.region,
          userId: userIdByEmail.get(row.email)!,
        })),
      });
    }, { timeout: 30_000 });
  } catch {
    return { error: "No students were imported. Check that every email and registration number is unique, then try again." };
  }

  for (const tag of ["cms-students", "cms-student", "cms-dashboard"]) revalidateTag(tag);
  return {
    success: `${rows.length} student${rows.length === 1 ? "" : "s"} imported. Save these temporary passwords now; they will not be shown again.`,
    credentials: credentials.map(({ name, email, registrationNo, temporaryPassword }) => ({ name, email, registrationNo, temporaryPassword })),
  };
}

export async function updateStudent(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireRole("ADMIN");
  const id = Number(text(formData, "id"));
  const name = text(formData, "name");
  const email = text(formData, "email").toLowerCase();
  const registrationNo = text(formData, "registrationNo").toUpperCase();
  const region = text(formData, "region");
  if (!id || !name || !email || !registrationNo || !region) return { error: "All required fields must be completed." };
  if (!REGIONS.has(region)) return { error: "Select Nepali, Indian, or SAARC as the region." };

  const student = await prisma.intern.findUnique({ where: { id }, include: { user: true } });
  if (!student?.user) return { error: "Student account was not found." };

  const optionalDate = (key: string) => {
    const value = text(formData, key);
    return value ? new Date(`${value}T00:00:00.000Z`) : null;
  };

  try {
    await prisma.$transaction([
      prisma.user.update({ where: { id: student.user.id }, data: { email } }),
      prisma.intern.update({
        where: { id },
        data: {
          name,
          registrationNo,
          region,
          phone: text(formData, "phone") || null,
          batch: text(formData, "batch") || null,
          rosterGroupTag: text(formData, "rosterGroupTag").toUpperCase() || null,
          curriculum: text(formData, "curriculum") || region,
          joiningDate: optionalDate("joiningDate"),
          expectedEndDate: optionalDate("expectedEndDate"),
        },
      }),
    ]);
  } catch {
    return { error: "Could not update the student. Check that email and registration number are unique." };
  }

  revalidateTag("cms-students");
  revalidateTag("cms-student");
  revalidateTag("cms-dashboard");
  return { success: "Student profile updated." };
}

export async function toggleStudentActive(formData: FormData) {
  await requireRole("ADMIN");
  const id = Number(text(formData, "id"));
  const student = await prisma.intern.findUnique({ where: { id }, include: { user: true } });
  if (student?.user) await prisma.user.update({ where: { id: student.user.id }, data: { isActive: !student.user.isActive } });
  revalidateTag("cms-students");
  revalidateTag("cms-student");
  revalidateTag("cms-dashboard");
}

export async function resetStudentPassword(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireRole("ADMIN");
  const id = Number(text(formData, "id"));
  const student = await prisma.intern.findUnique({ where: { id }, include: { user: true } });
  if (!student?.user) return { error: "Student account was not found." };

  const temporaryPassword = generateTemporaryPassword();
  await prisma.$transaction([
    prisma.user.update({
      where: { id: student.user.id },
      data: { passwordHash: await hashPassword(temporaryPassword), mustChangePassword: true },
    }),
    prisma.session.deleteMany({ where: { userId: student.user.id } }),
  ]);
  return { success: "Password reset. Copy this temporary password now.", temporaryPassword };
}

const DELETE_SCOPES = new Set(["ALL", "ASSIGNED", "UNASSIGNED"]);

export async function deleteStudents(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireRole("ADMIN");

  const scope = text(formData, "scope").toUpperCase();
  const confirmation = text(formData, "confirmation").toUpperCase();
  if (!DELETE_SCOPES.has(scope)) return { error: "Select which students you want to delete." };
  if (confirmation !== "DELETE") return { error: "Type DELETE to confirm this permanent action." };

  const where = scope === "ASSIGNED"
    ? { userId: { not: null }, duties: { some: {} } }
    : scope === "UNASSIGNED"
      ? { userId: { not: null }, duties: { none: {} } }
      : { userId: { not: null } };

  const students = await prisma.intern.findMany({
    where,
    select: { id: true, userId: true },
  });
  if (students.length === 0) {
    return { error: `There are no ${scope === "ALL" ? "" : `${scope.toLowerCase()} `}students to delete.` };
  }

  const internIds = students.map((student) => student.id);
  const userIds = students.flatMap((student) => student.userId ? [student.userId] : []);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.duty.deleteMany({ where: { internId: { in: internIds } } });
      await tx.intern.deleteMany({ where: { id: { in: internIds } } });
      await tx.user.deleteMany({ where: { id: { in: userIds }, role: "STUDENT" } });
    });
  } catch {
    return { error: "The students could not be deleted. No changes were made." };
  }

  for (const tag of ["cms-students", "cms-student", "cms-dashboard", "cms-schedules", "cms-attendance", "cms-leaves"]) {
    revalidateTag(tag);
  }
  return { success: `${students.length} student${students.length === 1 ? "" : "s"} deleted.` };
}
