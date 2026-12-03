import { NextResponse } from "next/server";
import prisma from "@/app/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const query = searchParams.get("q")?.trim() ?? "";
  if (!['student', 'department'].includes(type ?? "") || query.length < 2) {
    return NextResponse.json([]);
  }

  if (type === "student") {
    const students = await prisma.intern.findMany({
      where: {
        user: { isActive: true },
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { registrationNo: { contains: query, mode: "insensitive" } },
        ],
      },
      select: { id: true, name: true, registrationNo: true, region: true },
      orderBy: [{ name: "asc" }, { registrationNo: "asc" }],
      take: 8,
    });
    return NextResponse.json(students.map((student) => ({
      id: student.id,
      name: student.name,
      subtitle: [student.registrationNo, student.region].filter(Boolean).join(" · "),
    })), { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } });
  }

  const departments = await prisma.department.findMany({
    where: { name: { contains: query, mode: "insensitive" } },
    select: { id: true, name: true, _count: { select: { subunits: true } } },
    orderBy: { name: "asc" },
    take: 8,
  });
  return NextResponse.json(departments.map((department) => ({
    id: department.id,
    name: department.name,
    subtitle: `${department._count.subunits} unit${department._count.subunits === 1 ? "" : "s"}`,
  })), { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } });
}
