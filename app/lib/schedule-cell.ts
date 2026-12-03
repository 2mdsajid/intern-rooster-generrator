export function createScheduleCellId(week: string, subunit: string) {
  return JSON.stringify([week, subunit]);
}

export function parseScheduleCellId(cellId: string): [string, string] {
  const value: unknown = JSON.parse(cellId);
  if (!Array.isArray(value) || value.length !== 2 || value.some((part) => typeof part !== "string")) {
    throw new Error("Invalid schedule cell.");
  }
  return value as [string, string];
}
