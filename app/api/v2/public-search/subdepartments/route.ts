import { NextResponse } from "next/server";
import { getPublicSubdepartments } from "@/app/lib/public-subdepartments";

export async function GET(request: Request) {
  const departmentName = new URL(request.url).searchParams.get("department")?.trim().toUpperCase();
  if (!departmentName) return NextResponse.json([], { status: 400 });

  return NextResponse.json(getPublicSubdepartments(departmentName), {
    headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" },
  });
}
