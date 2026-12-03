const SEPARATOR = "::";

export function createRosterMember(registrationNo: string, name: string) {
  return `${registrationNo}${SEPARATOR}${name}`;
}

export function registrationFromRosterMember(value: string) {
  return value.split(SEPARATOR, 1)[0]?.trim() ?? "";
}

export function displayRosterMember(value: string) {
  const separatorIndex = value.indexOf(SEPARATOR);
  if (separatorIndex < 0) return value;
  return value.slice(separatorIndex + SEPARATOR.length);
}
