import "server-only";

import { unstable_cache } from "next/cache";
import prisma from "./prisma";

export const getCachedPublicStudents = unstable_cache(
  async () => prisma.intern.findMany({
    where: { user: { isActive: true } },
    select: { id: true, name: true, registrationNo: true, region: true },
    orderBy: [{ name: "asc" }, { registrationNo: "asc" }],
  }),
  ["public-search-students"],
  { tags: ["cms-students"], revalidate: 300 },
);

export const getCachedPublicDepartments = unstable_cache(
  async () => prisma.department.findMany({
    select: { id: true, name: true, _count: { select: { subunits: true } } },
    orderBy: { name: "asc" },
  }),
  ["public-search-departments"],
  { tags: ["cms-departments", "cms-schedules"], revalidate: 300 },
);

export const getCachedPublicStudentRoster = unstable_cache(
  async (id: number) => prisma.intern.findFirst({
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
  }),
  ["public-search-student-roster"],
  { tags: ["cms-students", "cms-schedules"], revalidate: 300 },
);

export const getCachedPublicDepartmentRoster = unstable_cache(
  async (id: number) => {
    const [department, duties] = await Promise.all([
      prisma.department.findUnique({ where: { id }, select: { id: true, name: true } }),
      prisma.duty.findMany({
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
      }),
    ]);
    return { department, duties };
  },
  ["public-search-department-roster"],
  { tags: ["cms-departments", "cms-students", "cms-schedules"], revalidate: 300 },
);
