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

export function exportSchedulesToPdf(schedules: AllSchedules, departmentData: DepartmentData, filename = "Internship_Schedule.pdf") {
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
      document.text(block.label, 19, 29);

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
