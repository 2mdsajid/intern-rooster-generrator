// app/lib/excelGenerator.ts
import * as XLSX from 'xlsx';
import { displayRosterMember } from './roster-member';
import { splitScheduleIntoBlocks } from './schedule-blocks';

// Define the types we'll be working with, matching your other files
type Schedule = { [key: string]: string[] };
type CompleteSchedule = { [key: string]: Schedule };
type AllSchedules = { [key: string]: CompleteSchedule };
type DepartmentData = { [key: string]: string[] };

/**
 * Transforms the schedule data for one department into a flat array of objects,
 * which is a suitable format for creating an Excel sheet.
 */
function formatScheduleForSheet(scheduleData: CompleteSchedule, subunits: string[]) {
    // Using `index` from the map function to get the week number
    return Object.keys(scheduleData).map((weekRange, index) => {
        // --- MODIFIED ROW ---
        // Prepending the 'Wk' number to each row object
        const row: { [key: string]: string | number } = { 
            'Wk': index + 1,
            'Week': weekRange 
        };
        
        for (const subunit of subunits) {
            const interns = scheduleData[weekRange][subunit] || [];
            row[subunit] = interns.map(displayRosterMember).join('\n');
        }
        return row;
    });
}

/**
 * Generates an Excel file from all department schedules and triggers a download.
 * Each department will be on its own sheet.
 * @param schedules - The complete generated schedule data.
 * @param departmentData - The data mapping departments to their subunits.
 * @param filename - The desired name for the downloaded file.
 */
export function exportSchedulesToExcel(
    schedules: AllSchedules,
    departmentData: DepartmentData,
    filename: string = "Internship_Schedule.xlsx"
) {
    // Create a new workbook
    const workbook = XLSX.utils.book_new();

    // Iterate over each department in the schedule
    for (const departmentName in schedules) {
        if (departmentData[departmentName]) {
            const departmentSchedule = schedules[departmentName];
            const subunits = departmentData[departmentName];

            const rows: (string | number)[][] = [];
            const merges: XLSX.Range[] = [];
            const columnCount = subunits.length + 2;

            for (const block of splitScheduleIntoBlocks(departmentSchedule)) {
                const titleRow = rows.length;
                rows.push([block.label]);
                merges.push({ s: { r: titleRow, c: 0 }, e: { r: titleRow, c: columnCount - 1 } });
                rows.push(['Wk', 'Week', ...subunits]);
                const formattedRows = formatScheduleForSheet(block.schedule, subunits);
                for (const row of formattedRows) rows.push(['Wk', 'Week', ...subunits].map((column) => row[column] ?? ''));
                rows.push([], []);
            }

            const worksheet = XLSX.utils.aoa_to_sheet(rows);
            worksheet['!merges'] = merges;
            worksheet['!cols'] = [
                { wch: 6 },
                { wch: 27 },
                ...subunits.map(() => ({ wch: 24 })),
            ];
            worksheet['!rows'] = rows.map((row) => ({ hpt: row.some((cell) => typeof cell === 'string' && cell.includes('\n')) ? 42 : 24 }));
            XLSX.utils.book_append_sheet(workbook, worksheet, departmentName.slice(0, 31));
        }
    }

    // Trigger the file download
    XLSX.writeFile(workbook, filename);
}
