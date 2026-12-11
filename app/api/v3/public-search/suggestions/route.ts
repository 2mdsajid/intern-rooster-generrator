import { NextResponse } from "next/server";
import { getCachedPublicDepartments, getCachedPublicStudents } from "@/app/lib/public-search-data";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const query = searchParams.get("q")?.trim() ?? "";
  if (!["student", "department"].includes(type ?? "") || query.length < 2) return NextResponse.json([]);
  const normalizedQuery = query.toLocaleLowerCase();

  if (type === "student") {
    const students = (await getCachedPublicStudents())
      .filter((student) => student.name.toLocaleLowerCase().includes(normalizedQuery))
      .slice(0, 8);
    return NextResponse.json(students.map((student) => ({
      id: student.id,
      name: student.name,
      subtitle: student.region ?? "Student",
    })), { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } });
  }

  const departments = (await getCachedPublicDepartments())
    .filter((department) => department.name.toLocaleLowerCase().includes(normalizedQuery))
    .slice(0, 8);
  return NextResponse.json(departments.map((department) => ({
    id: department.id,
    name: department.name,
    subtitle: `${department._count.subunits} unit${department._count.subunits === 1 ? "" : "s"}`,
  })), { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } });
}
