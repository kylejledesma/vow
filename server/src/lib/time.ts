/** Returns the wedding-local "today" (YYYY-MM-DD) and minutes-since-midnight "now", using the IANA timezone. */
export function nowInTimezone(timezone: string): { day: string; minutes: number } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  const day = `${map.year}-${map.month}-${map.day}`;
  let hour = parseInt(map.hour, 10);
  if (hour === 24) hour = 0;
  const minutes = hour * 60 + parseInt(map.minute, 10);
  return { day, minutes };
}

export function compareDayTime(aDay: string, aMin: number, bDay: string, bMin: number): number {
  if (aDay !== bDay) return aDay < bDay ? -1 : 1;
  return aMin - bMin;
}
