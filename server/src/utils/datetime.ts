const IST_OFFSET_MS = 330 * 60 * 1000;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function istDateString(date: Date = new Date()): string {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(
    shifted.getUTCDate(),
  )}`;
}

export function istTimeString(date: Date = new Date()): string {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  return `${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`;
}

export function istHour(date: Date): number {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  return shifted.getUTCHours();
}

export function istMinutesNow(date: Date = new Date()): number {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  return shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
}

export function addDays(dateString: string, days: number): string {
  const date = new Date(`${dateString}T00:00:00+05:30`);
  date.setUTCDate(date.getUTCDate() + days);
  return istDateString(date);
}

export function lastDateStrings(count: number, endDate = istDateString()): string[] {
  return Array.from({ length: count }, (_, index) =>
    addDays(endDate, index - (count - 1)),
  );
}

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  return `${pad(Math.floor(normalized / 60))}:${pad(normalized % 60)}`;
}

export function addMinutesToTime(time: string, minutes: number): string {
  return minutesToTime(timeToMinutes(time) + minutes);
}

export function isDateBefore(left: string, right: string): boolean {
  return left < right;
}

export function isFutureOrToday(date: string): boolean {
  return date >= istDateString();
}

export function monthPrefix(dateString = istDateString()): string {
  return dateString.slice(0, 7);
}
