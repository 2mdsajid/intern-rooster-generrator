import { SCHEDULE_DATA } from "./data";

export function getPublicSubdepartments(departmentName: string) {
  const department = SCHEDULE_DATA.nepali.departments.find((item) => item.name.toUpperCase() === departmentName.trim().toUpperCase());
  return (department?.subdepartments ?? []).map((subdepartment) => ({
    name: subdepartment.name,
    divisions: [...subdepartment.divisions],
  }));
}
