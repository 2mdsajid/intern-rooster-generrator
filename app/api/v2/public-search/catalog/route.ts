import { NextResponse } from "next/server";
import { getCachedPublicDepartments } from "@/app/lib/public-search-data";
import { getPublicSubdepartments } from "@/app/lib/public-subdepartments";

export async function GET() {
  const departments = await getCachedPublicDepartments();
  return NextResponse.json(departments.map((department) => ({
    id: department.id,
    name: department.name,
    subdepartments: getPublicSubdepartments(department.name),
  })), {
    headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" },
  });
}
