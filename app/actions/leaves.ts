"use server";

import type { LeaveStatus, LeaveType } from "@prisma/client";
import { revalidateTag } from "next/cache";
import { requireRole } from "@/app/lib/auth";
import { dateFromInput, inclusiveDays } from "@/app/lib/dates";
import prisma from "@/app/lib/prisma";
import type { ActionState } from "@/app/lib/action-state";

const LEAVE_TYPES = new Set<LeaveType>(["MEDICAL", "EMERGENCY", "ACADEMIC", "OFFICIAL", "PERSONAL"]);

export async function requestLeave(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireRole("STUDENT");
  if (!user.intern) return { error: "Your student profile is not linked." };
  const start = String(formData.get("startDate") ?? "");
  const end = String(formData.get("endDate") ?? "");
  const type = String(formData.get("type") ?? "") as LeaveType;
  const reason = String(formData.get("reason") ?? "").trim();
  if (!start || !end || !LEAVE_TYPES.has(type) || reason.length < 5) return { error: "Complete all fields and provide a short reason." };
  if (dateFromInput(end) < dateFromInput(start)) return { error: "End date cannot be before start date." };

  await prisma.leaveRequest.create({ data: { internId: user.intern.id, startDate: dateFromInput(start), endDate: dateFromInput(end), type, reason } });
  revalidateTag("cms-leaves");
  revalidateTag("cms-student");
  revalidateTag("cms-dashboard");
  return { success: "Leave request submitted for review." };
}

export async function reviewLeave(formData: FormData) {
  const admin = await requireRole("ADMIN");
  const id = Number(formData.get("id"));
  const decision = String(formData.get("decision")) as LeaveStatus;
  if (!id || !["APPROVED", "REJECTED"].includes(decision)) return;
  const leave = await prisma.leaveRequest.findUnique({ where: { id } });
  if (!leave || leave.status !== "PENDING") return;

  await prisma.$transaction(async (tx) => {
    await tx.leaveRequest.update({
      where: { id },
      data: { status: decision, reviewNote: String(formData.get("reviewNote") ?? "").trim() || null, reviewedById: admin.id },
    });
    if (decision === "APPROVED") {
      for (const day of inclusiveDays(leave.startDate, leave.endDate)) {
        const date = dateFromInput(day);
        const duty = await tx.duty.findFirst({
          where: { internId: leave.internId, startDate: { lte: date }, endDate: { gte: date } },
          select: { id: true },
        });
        if (duty) {
          await tx.attendance.upsert({
            where: { internId_date: { internId: leave.internId, date } },
            update: { status: "APPROVED_LEAVE", dutyId: duty.id, markedById: admin.id },
            create: { internId: leave.internId, date, status: "APPROVED_LEAVE", dutyId: duty.id, markedById: admin.id },
          });
        }
      }
    }
  });

  revalidateTag("cms-leaves");
  revalidateTag("cms-attendance");
  revalidateTag("cms-student");
  revalidateTag("cms-dashboard");
}
