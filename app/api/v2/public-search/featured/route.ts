import { NextResponse } from "next/server";
import { getCachedPublicDepartments, getCachedPublicStudents } from "@/app/lib/public-search-data";

export async function GET() {
  const [students, departments] = await Promise.all([getCachedPublicStudents(), getCachedPublicDepartments()]);
  return NextResponse.json({
    students: students.slice(0, 6).map((student) => ({ id: student.id, name: student.name })),
    departments: departments.map((department) => ({ id: department.id, name: department.name })),
  }, { headers: { "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" } });
}
