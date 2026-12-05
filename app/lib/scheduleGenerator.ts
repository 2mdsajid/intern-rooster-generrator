import { SCHEDULE_DATA } from './data';

// Define types for better code quality and safety
type Schedule = { [key: string]: string[] };
type CompleteSchedule = { [key: string]: Schedule };
type AllSchedules = { [key: string]: CompleteSchedule };
type DepartmentData = { [key: string]: string[] };

const formatFullDate = (date: Date): string => {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

// --- Main Generation Logic ---

export function getDepartmentDivisions(countryKey: keyof typeof SCHEDULE_DATA): DepartmentData {
    const departmentsData = SCHEDULE_DATA[countryKey];
    if (!departmentsData) return {};

    const result: DepartmentData = {};
    for (const department of departmentsData.departments) {
        const allDivisions = department.subdepartments.flatMap(sub => sub.divisions);
        result[department.name] = allDivisions;
    }
    return result;
}

// This function correctly uses the custom `priorityList` for the initial assignment.
// The `subunitsList` (default order) is used to create the schedule keys, ensuring the columns display correctly.
function generateInitialSchedule(subunitsList: string[], internsList: string[], priorityList: string[]): Schedule {
    const schedule: Schedule = {};
    subunitsList.forEach(subunit => schedule[subunit] = []);

    if (!internsList.length || !priorityList.length) return schedule;

    internsList.forEach((intern, i) => {
        const assignedSubunit = priorityList[i % priorityList.length];
        if (schedule.hasOwnProperty(assignedSubunit)) {
            schedule[assignedSubunit].push(intern);
        }
    });
    return schedule;
}


// --- MODIFIED: This function now rotates based on the default display order ---
// This creates the simple "shift one step forward" rotation for weeks 2 onwards.
function rotateSchedule(currentSchedule: Schedule, subunitsList: string[]): Schedule {
    const newSchedule: Schedule = {};
    subunitsList.forEach(subunit => newSchedule[subunit] = []);
    
    if (subunitsList.length === 0) return newSchedule;

    for (let i = 0; i < subunitsList.length; i++) {
        const currentSubunit = subunitsList[i];
        const nextSubunit = subunitsList[(i + 1) % subunitsList.length];

        const internsToMove = currentSchedule[currentSubunit] || [];
        newSchedule[nextSubunit] = internsToMove;
    }
    return newSchedule;
}


// --- MODIFIED: This function now accepts the default `subunitsList` for rotation logic ---
function buildCompleteRotationalSchedule(
    initialSchedule: Schedule,
    subunitsList: string[], // <-- Use the default list for rotation
    numRotations: number,
    todayDate: Date,
    extraDays = 0
): CompleteSchedule {
    const completeSchedule: CompleteSchedule = {};
    let currentSchedule = { ...initialSchedule };
    let currentStartDate = new Date(todayDate);

    for (let i = 0; i < numRotations; i++) {
        const endDate = new Date(currentStartDate);
        const finalRotationExtraDays = i === numRotations - 1 ? extraDays : 0;
        endDate.setDate(currentStartDate.getDate() + 6 + finalRotationExtraDays);
        
        const scheduleKey = `${formatFullDate(currentStartDate)} to ${formatFullDate(endDate)}`;
        completeSchedule[scheduleKey] = JSON.parse(JSON.stringify(currentSchedule));

        // Pass the default `subunitsList` to the rotate function for predictable rotation.
        currentSchedule = rotateSchedule(currentSchedule, subunitsList);
        currentStartDate.setDate(currentStartDate.getDate() + 7);
    }
    return completeSchedule;
}


// --- Main Orchestrator Function ---
interface GenerateSchedulesParams {
    countryKey: 'nepali' | 'indian' | 'saarc';
    internsList: string[];
    startingDate: Date;
    startDepartmentName: string;
    customPriorities: { [key: string]: string[] };
}

export function generateSchedules({
    countryKey,
    internsList,
    startingDate,
    startDepartmentName,
    customPriorities,
}: GenerateSchedulesParams): { finalSchedules: AllSchedules; departmentData: DepartmentData } {
    
    const departmentData = getDepartmentDivisions(countryKey);
    const priorityList = customPriorities;
    
    const allGeneratedSchedules: AllSchedules = {};
    let currentDate = new Date(startingDate);

    const departmentNames = Object.keys(departmentData);
    const numRotations = SCHEDULE_DATA[countryKey].departments[0]?.duration_weeks || 13;

    const startIdx = departmentNames.indexOf(startDepartmentName);
    const reorderedDepartmentNames = [...departmentNames.slice(startIdx), ...departmentNames.slice(0, startIdx)];

    for (const deptName of reorderedDepartmentNames) {
        // This is the original, default-ordered list of subunits for display and for rotation after week 1.
        const subunits = departmentData[deptName];
        const priorityKey = `${deptName}_PRIORITY`;
        
        if (priorityList[priorityKey]) {
            // This is the custom, reordered list for the initial assignment in week 1.
            const priority = priorityList[priorityKey];
            
            const initialSchedule = generateInitialSchedule(subunits, internsList, priority);
            
            // --- MODIFIED: Pass the default `subunits` list for rotation logic ---
            const finalSchedule = buildCompleteRotationalSchedule(
                initialSchedule,
                subunits, // Use the default list for simple rotation
                numRotations,
                currentDate
            );
            allGeneratedSchedules[deptName] = finalSchedule;

            currentDate.setDate(currentDate.getDate() + (numRotations * 7));
        }
    }
    return { finalSchedules: allGeneratedSchedules, departmentData };
}

interface GenerateGroupedSchedulesParams {
    countryKey: 'nepali' | 'indian' | 'saarc';
    studentGroups: string[][];
    startingDate: Date;
    extraDays?: 0 | 1 | 2 | 3;
    customPriorities: { [key: string]: string[] };
}

function mergeDepartmentSchedule(target: CompleteSchedule, incoming: CompleteSchedule, subunits: string[]) {
    for (const [week, incomingSchedule] of Object.entries(incoming)) {
        if (!target[week]) {
            target[week] = Object.fromEntries(subunits.map((subunit) => [subunit, []]));
        }
        for (const subunit of subunits) {
            target[week][subunit] = [...(target[week][subunit] || []), ...(incomingSchedule[subunit] || [])];
        }
    }
}

/**
 * Generates all four cohort groups at the same time. Each group starts in a
 * different major department and rotates through the remaining departments.
 * When a curriculum has fewer than four major departments (currently SAARC),
 * groups share a starting department and are merged into its subunit rotation.
 */
export function generateGroupedSchedules({
    countryKey,
    studentGroups,
    startingDate,
    extraDays = 0,
    customPriorities,
}: GenerateGroupedSchedulesParams): { finalSchedules: AllSchedules; departmentData: DepartmentData } {
    const departmentData = getDepartmentDivisions(countryKey);
    const departmentNames = Object.keys(departmentData);
    const curriculumDepartments = SCHEDULE_DATA[countryKey].departments;
    const finalSchedules: AllSchedules = Object.fromEntries(departmentNames.map((name) => [name, {}]));

    studentGroups.forEach((interns, groupIndex) => {
        if (!interns.length || !departmentNames.length) return;
        const startIndex = groupIndex % departmentNames.length;
        const rotationOrder = [...departmentNames.slice(startIndex), ...departmentNames.slice(0, startIndex)];
        const currentDate = new Date(startingDate);

        for (const [departmentIndex, departmentName] of rotationOrder.entries()) {
            const subunits = departmentData[departmentName];
            const priority = customPriorities[`${departmentName}_PRIORITY`] || subunits;
            const initial = generateInitialSchedule(subunits, interns, priority);
            const durationWeeks = curriculumDepartments.find((department) => department.name === departmentName)?.duration_weeks || 13;
            const isFinalDepartment = departmentIndex === rotationOrder.length - 1;
            const groupedDepartmentSchedule = buildCompleteRotationalSchedule(initial, subunits, durationWeeks, currentDate, isFinalDepartment ? extraDays : 0);
            mergeDepartmentSchedule(finalSchedules[departmentName], groupedDepartmentSchedule, subunits);
            currentDate.setDate(currentDate.getDate() + durationWeeks * 7);
        }
    });

    return { finalSchedules, departmentData };
}
