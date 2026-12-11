import { NextResponse } from "next/server";
import { getCachedPublicDepartmentRoster, getCachedPublicStudentRoster } from "@/app/lib/public-search-data";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const id = Number(searchParams.get("id"));
  if (!id || !["student", "department"].includes(type ?? "")) {
    return NextResponse.json({ message: "A valid search result is required." }, { status: 400 });
  }

  if (type === "student") {
    const student = await getCachedPublicStudentRoster(id);
    if (!student) return NextResponse.json({ message: "Student was not found." }, { status: 404 });
    return NextResponse.json({ type: "student", student }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  }

  const { department, duties } = await getCachedPublicDepartmentRoster(id);
  if (!department) return NextResponse.json({ message: "Department was not found." }, { status: 404 });
  return NextResponse.json({ type: "department", department, duties }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
