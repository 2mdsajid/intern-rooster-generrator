import { NextResponse } from "next/server";
import prisma from "@/app/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const id = Number(searchParams.get("id"));
  if (!id || !["student", "department"].includes(type ?? "")) {
    return NextResponse.json({ message: "A valid search result is required." }, { status: 400 });
  }

  if (type === "student") {
    const student = await prisma.intern.findFirst({
      where: { id, user: { isActive: true } },
      select: {
        id: true,
        name: true,
        registrationNo: true,
        region: true,
        duties: {
          select: {
            id: true,
            startDate: true,
            endDate: true,
            subunit: { select: { name: true, department: { select: { name: true } } } },
          },
          orderBy: { startDate: "asc" },
        },
      },
    });
    if (!student) return NextResponse.json({ message: "Student was not found." }, { status: 404 });
    return NextResponse.json({ type: "student", student }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  }

  const department = await prisma.department.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!department) return NextResponse.json({ message: "Department was not found." }, { status: 404 });
  const duties = await prisma.duty.findMany({
    where: {
      subunit: { departmentId: id },
      intern: { user: { isActive: true } },
    },
    select: {
      id: true,
      startDate: true,
      endDate: true,
      subunit: { select: { name: true } },
      intern: { select: { id: true, name: true, registrationNo: true } },
    },
    orderBy: [{ startDate: "asc" }, { subunit: { name: "asc" } }, { intern: { name: "asc" } }],
  });
  return NextResponse.json({ type: "department", department, duties }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
