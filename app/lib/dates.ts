export function dateFromInput(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function endOfInputDay(value: string): Date {
  return new Date(`${value}T23:59:59.999Z`);
}

export type DateValue = Date | string;

export function toDate(date: DateValue): Date {
  return date instanceof Date ? date : new Date(date);
}

export function dateKey(date: DateValue): string {
  return toDate(date).toISOString().slice(0, 10);
}

export function dateISOString(date: DateValue): string {
  return toDate(date).toISOString();
}

export function todayKey(): string {
  return dateKey(new Date());
}

export function formatDisplayDate(date: DateValue): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(toDate(date));
}

export function inclusiveDays(start: DateValue, end: DateValue): string[] {
  const values: string[] = [];
  const cursor = dateFromInput(dateKey(start));
  const final = dateFromInput(dateKey(end));
  while (cursor <= final) {
    values.push(dateKey(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return values;
}
