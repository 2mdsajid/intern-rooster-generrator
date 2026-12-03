import type { CompleteSchedule } from "./types";

export type ScheduleBlock = {
  index: number;
  label: string;
  schedule: CompleteSchedule;
};

const WEEKS_PER_BLOCK = 13;

function blockLabel(index: number, weekRanges: string[]) {
  const firstStart = weekRanges[0]?.split(" to ")[0] ?? "";
  const lastEnd = weekRanges.at(-1)?.split(" to ")[1] ?? "";
  const firstMonth = index * 3 + 1;
  const lastMonth = firstMonth + 2;
  return `Months ${firstMonth}–${lastMonth}${firstStart && lastEnd ? ` · ${firstStart} – ${lastEnd}` : ""}`;
}

function weekStartTime(weekRange: string) {
  const value = Date.parse(weekRange.split(" to ")[0] ?? "");
  return Number.isNaN(value) ? Number.MAX_SAFE_INTEGER : value;
}

export function splitScheduleIntoBlocks(schedule: CompleteSchedule): ScheduleBlock[] {
  const entries = Object.entries(schedule).sort(([left], [right]) => weekStartTime(left) - weekStartTime(right));
  const blocks: ScheduleBlock[] = [];

  for (let offset = 0; offset < entries.length; offset += WEEKS_PER_BLOCK) {
    const blockEntries = entries.slice(offset, offset + WEEKS_PER_BLOCK);
    const index = blocks.length;
    blocks.push({
      index,
      label: blockLabel(index, blockEntries.map(([weekRange]) => weekRange)),
      schedule: Object.fromEntries(blockEntries),
    });
  }

  return blocks;
}
