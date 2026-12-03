import { NextResponse } from "next/server";
import { getCurrentUser } from "@/app/lib/auth";

/**
 * Legacy write endpoint. Regional schedules are now created by /api/v2/schedule,
 * which records group membership and enforces the permanent database lock.
 */
export async function POST() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ message: "Administrator access is required." }, { status: 401 });
  return NextResponse.json({ message: "This endpoint is retired. Use the locked regional roster generator." }, { status: 410 });
}
