import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { AllSchedules, DepartmentData } from "./types";
import { displayRosterMember } from "./roster-member";
import { splitScheduleIntoBlocks } from "./schedule-blocks";

const ACCENTS: [number, number, number][] = [
  [37, 99, 235],
  [5, 150, 105],
  [124, 58, 237],
  [217, 119, 6],
];

export function exportSchedulesToPdf(schedules: AllSchedules, departmentData: DepartmentData, filename = "Internship_Schedule.pdf", periodLabel?: string) {
  const document = new jsPDF({ orientation: "landscape", unit: "mm", format: "a3" });
  let hasPage = false;

  Object.entries(schedules).forEach(([department, schedule], departmentIndex) => {
    const subunits = departmentData[department];
    if (!subunits) return;
    const accent = ACCENTS[departmentIndex % ACCENTS.length];

    splitScheduleIntoBlocks(schedule).forEach((block) => {
      if (hasPage) document.addPage("a3", "landscape");
      hasPage = true;

      document.setFillColor(...accent);
      document.roundedRect(12, 11, 396, 24, 4, 4, "F");
      document.setTextColor(255, 255, 255);
      document.setFont("helvetica", "bold");
      document.setFontSize(18);
      document.text(department, 19, 22);
      document.setFont("helvetica", "normal");
      document.setFontSize(9);
      document.text(periodLabel ?? block.label, 19, 29);

      const body = Object.entries(block.schedule).map(([weekRange, weekSchedule], weekIndex) => [
        weekIndex + 1,
        weekRange,
        ...subunits.map((subunit) => (weekSchedule[subunit] ?? []).map(displayRosterMember).join("\n")),
      ]);

      autoTable(document, {
        startY: 41,
        head: [["Wk", "Week", ...subunits]],
        body,
        theme: "grid",
        margin: { left: 12, right: 12, bottom: 14 },
        styles: { font: "helvetica", fontSize: 7.5, cellPadding: 2.2, overflow: "linebreak", valign: "top", lineColor: [220, 226, 235], lineWidth: 0.2, textColor: [30, 41, 59] },
        headStyles: { fillColor: accent, textColor: [255, 255, 255], fontStyle: "bold", halign: "left" },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: { 0: { cellWidth: 10, halign: "center" }, 1: { cellWidth: 34 } },
        didDrawPage: () => {
          document.setFontSize(8);
          document.setTextColor(100, 116, 139);
          document.text("Manipal Intern Roster", 12, 292);
        },
      });
    });
  });

  const pageCount = document.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    document.setPage(page);
    document.setFontSize(8);
    document.setTextColor(100, 116, 139);
    document.text(`Page ${page} of ${pageCount}`, 408, 292, { align: "right" });
  }

  document.save(filename);
}

export function exportSubdepartmentScheduleToPdf({
  department,
  subdepartment,
  divisions,
  schedule,
  periodLabel,
}: {
  department: string;
  subdepartment: string;
  divisions: string[];
  schedule: AllSchedules[string];
  periodLabel?: string;
}) {
  const document = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const chronologicalPostings = Object.entries(schedule)
    .map(([weekRange, weekSchedule]) => ({
      weekRange,
      students: divisions.flatMap((division) => weekSchedule[division] ?? []),
    }))
    .filter((posting) => posting.students.length > 0)
    .sort((left, right) => {
      const leftTime = Date.parse(left.weekRange.split(" to ")[0] ?? "");
      const rightTime = Date.parse(right.weekRange.split(" to ")[0] ?? "");
      return (Number.isNaN(leftTime) ? Number.MAX_SAFE_INTEGER : leftTime)
        - (Number.isNaN(rightTime) ? Number.MAX_SAFE_INTEGER : rightTime);
    });
  const body = chronologicalPostings.map(({ weekRange, students }, weekIndex) => [
    weekIndex + 1,
    weekRange,
    students.map(displayRosterMember).join("\n"),
  ]);

  document.setFillColor(30, 41, 59);
  document.roundedRect(12, 11, 186, 24, 4, 4, "F");
  document.setTextColor(255, 255, 255);
  document.setFont("helvetica", "bold");
  document.setFontSize(17);
  document.text(subdepartment, 18, 22);
  document.setFont("helvetica", "normal");
  document.setFontSize(9);
  document.text(`${department} · ${periodLabel ?? "Full-year student posting list"}`, 18, 29);

  autoTable(document, {
    startY: 41,
    head: [["Week", "Date range", "Students"]],
    body,
    theme: "grid",
    margin: { left: 12, right: 12, bottom: 15 },
    styles: { font: "helvetica", fontSize: 8.5, cellPadding: 2.4, overflow: "linebreak", valign: "top", lineColor: [220, 226, 235], lineWidth: 0.2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: { 0: { cellWidth: 14, halign: "center" }, 1: { cellWidth: 42 }, 2: { cellWidth: 130 } },
    didDrawPage: () => {
      document.setFontSize(8);
      document.setTextColor(100, 116, 139);
      document.text("Manipal Intern Roster", 12, 291);
    },
  });

  const pageCount = document.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    document.setPage(page);
    document.setFontSize(8);
    document.setTextColor(100, 116, 139);
    document.text(`Page ${page} of ${pageCount}`, 198, 291, { align: "right" });
  }

  const safeName = subdepartment.replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "");
  const periodSuffix = periodLabel ? periodLabel.replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "") : "Full_Year";
  document.save(`${safeName || "Subdepartment"}_${periodSuffix}.pdf`);
}

type PublicStudentPdfDuty = {
  startDate: string;
  endDate: string;
  subunit: { name: string; department: { name: string } };
};

export function exportPublicStudentScheduleToPdf(student: { name: string; registrationNo: string | null; region: string | null; duties: PublicStudentPdfDuty[] }) {
  const document = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  document.setFillColor(30, 41, 59);
  document.roundedRect(12, 11, 186, 24, 4, 4, "F");
  document.setTextColor(255, 255, 255);
  document.setFont("helvetica", "bold");
  document.setFontSize(16);
  document.text(student.name, 18, 21);
  document.setFont("helvetica", "normal");
  document.setFontSize(9);
  document.text([student.registrationNo, student.region].filter(Boolean).join(" · ") || "Student rotation schedule", 18, 29);
  const duties = [...student.duties].sort((left, right) => Date.parse(left.startDate) - Date.parse(right.startDate));
  autoTable(document, {
    startY: 41,
    head: [["Week", "Date range", "Department", "Unit"]],
    body: duties.map((duty, index) => [index + 1, `${formatPdfDate(duty.startDate)} – ${formatPdfDate(duty.endDate)}`, duty.subunit.department.name, duty.subunit.name]),
    theme: "grid",
    margin: { left: 12, right: 12, bottom: 15 },
    styles: { font: "helvetica", fontSize: 8.5, cellPadding: 2.3, valign: "top", lineColor: [220, 226, 235], lineWidth: 0.2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: { 0: { cellWidth: 14, halign: "center" }, 1: { cellWidth: 46 }, 2: { cellWidth: 55 }, 3: { cellWidth: 71 } },
  });
  addPortraitFooters(document);
  const safeName = student.name.replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "");
  document.save(`${safeName || "Student"}_Schedule.pdf`);
}

export function exportPublicSubdepartmentRosterToPdf({ department, subdepartment, duties }: { department: string; subdepartment: string; duties: Array<{ startDate: string; endDate: string; intern: { id: number; name: string; registrationNo: string | null } }> }) {
  const schedule: AllSchedules[string] = {};
  for (const duty of duties) {
    const weekRange = `${formatPdfDate(duty.startDate)} to ${formatPdfDate(duty.endDate)}`;
    const students = schedule[weekRange]?.students ?? [];
    const member = duty.intern.registrationNo ? `${duty.intern.registrationNo}::${duty.intern.name}` : duty.intern.name;
    if (!students.includes(member)) students.push(member);
    schedule[weekRange] = { students };
  }
  exportSubdepartmentScheduleToPdf({ department, subdepartment, divisions: ["students"], schedule });
}

function formatPdfDate(value: string) {
  return new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}

function addPortraitFooters(document: jsPDF) {
  const pageCount = document.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    document.setPage(page);
    document.setFontSize(8);
    document.setTextColor(100, 116, 139);
    document.text("Manipal Intern Roster", 12, 291);
    document.text(`Page ${page} of ${pageCount}`, 198, 291, { align: "right" });
  }
}

export type PdfGroupStudent = {
  name: string;
  registrationNo: string | null;
  rosterGroupTag?: string | null;
};

export function exportGroupsToPdf({
  region,
  groups,
  departments,
  subtitle,
}: {
  region: string;
  groups: PdfGroupStudent[][];
  departments: string[];
  subtitle?: string;
}) {
  const document = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = 297;
  const pageHeight = 210;
  const marginX = 10;
  const gap = 4;
  const colWidth = (pageWidth - marginX * 2 - gap * 3) / 4;

  const regionLabel = region.charAt(0).toUpperCase() + region.slice(1).toLowerCase();
  const totalStudents = groups.reduce((sum, group) => sum + group.length, 0);
  const summaryLine =
    subtitle ??
    `Total assigned: ${totalStudents} · ${groups.map((group, idx) => `Group ${String.fromCharCode(65 + idx)}: ${group.length}`).join(" · ")}`;

  document.setFillColor(30, 41, 59);
  document.roundedRect(marginX, 8, pageWidth - marginX * 2, 17, 3, 3, "F");
  document.setTextColor(255, 255, 255);
  document.setFont("helvetica", "bold");
  document.setFontSize(14);
  document.text(`${regionLabel} Intern Groups`, marginX + 5, 15.5);
  document.setFont("helvetica", "normal");
  document.setFontSize(8.5);
  document.text(summaryLine, marginX + 5, 21.5);

  groups.slice(0, 4).forEach((group, groupIndex) => {
    document.setPage(1);
    const colX = marginX + groupIndex * (colWidth + gap);
    const groupLetter = String.fromCharCode(65 + groupIndex);
    const startingDepartment = departments[groupIndex % Math.max(departments.length, 1)] ?? "Department";
    const accent = ACCENTS[groupIndex % ACCENTS.length];

    document.setFillColor(...accent);
    document.roundedRect(colX, 29, colWidth, 13, 2, 2, "F");
    document.setTextColor(255, 255, 255);
    document.setFont("helvetica", "bold");
    document.setFontSize(10.5);
    document.text(`Group ${groupLetter}`, colX + 3.5, 34.8);
    document.text(String(group.length), colX + colWidth - 3.5, 34.8, { align: "right" });
    document.setFont("helvetica", "normal");
    document.setFontSize(7.5);
    document.text(`Starts in ${startingDepartment}`, colX + 3.5, 39.5);

    const body = group.length
      ? group.map((student, studentIndex) => [studentIndex + 1, student.name])
      : [[{ content: "No students", colSpan: 2, styles: { halign: "center" as const, textColor: [100, 116, 139] as [number, number, number] } }]];

    autoTable(document, {
      startY: 43.5,
      head: [["#", "Student Name"]],
      body,
      theme: "grid",
      tableWidth: colWidth,
      margin: { left: colX, right: pageWidth - (colX + colWidth), bottom: 12 },
      styles: {
        font: "helvetica",
        fontSize: 8,
        cellPadding: 1.6,
        overflow: "linebreak",
        valign: "middle",
        lineColor: [220, 226, 235],
        lineWidth: 0.2,
        textColor: [30, 41, 59],
      },
      headStyles: { fillColor: [241, 245, 249], textColor: [51, 65, 85], fontStyle: "bold", halign: "left" },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { cellWidth: 8, halign: "center" },
        1: { cellWidth: colWidth - 8 },
      },
    });
  });

  const pageCount = document.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    document.setPage(page);
    document.setFontSize(8);
    document.setTextColor(100, 116, 139);
    document.text("Manipal Intern Roster", marginX, pageHeight - 6);
    document.text(`Page ${page} of ${pageCount}`, pageWidth - marginX, pageHeight - 6, { align: "right" });
  }

  document.save(`${regionLabel}_Groups.pdf`);
}
