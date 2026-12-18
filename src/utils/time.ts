import { DayCode, ScheduleConflict, Subject } from "@/src/types/schedule";

/** Converts "HH:mm" (24h) to total minutes since midnight. */
export function timeToMinutes(time24: string): number {
  const [hStr, mStr] = time24.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

/** Converts total minutes since midnight to "HH:mm" (24h). */
export function minutesToTime24(minutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Formats "HH:mm" (24h) into compact 12-hour format, e.g., "8:30 AM" or "1:00 PM". */
export function formatTime12(time24: string, compact = false): string {
  const [hStr, mStr] = time24.split(":");
  let h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const period = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  const minPart = String(m).padStart(2, "0");
  if (compact) {
    return m === 0 ? `${h}${period[0].toLowerCase()}` : `${h}:${minPart}${period[0].toLowerCase()}`;
  }
  return `${h}:${minPart} ${period}`;
}

/** Parses 12-hour parts into "HH:mm" 24-hour string. */
export function to24Hour(hour12: number, minute: number, period: "AM" | "PM"): string {
  let h = hour12 % 12;
  if (period === "PM") h += 12;
  return `${String(h).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/** Splits "HH:mm" 24-hour string into 12-hour parts. */
export function to12HourParts(time24: string): {
  hour12: number;
  minute: number;
  period: "AM" | "PM";
} {
  const [hStr, mStr] = time24.split(":");
  const h = Number(hStr) || 0;
  const minute = Number(mStr) || 0;
  const period: "AM" | "PM" = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  return { hour12, minute, period };
}

/** Detects all pairwise time overlaps across shared days. */
export function detectConflicts(subjects: Subject[]): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];
  for (let i = 0; i < subjects.length; i++) {
    const a = subjects[i];
    const aStart = timeToMinutes(a.startTime);
    const aEnd = timeToMinutes(a.endTime);
    if (aEnd <= aStart) continue;

    for (let j = i + 1; j < subjects.length; j++) {
      const b = subjects[j];
      const bStart = timeToMinutes(b.startTime);
      const bEnd = timeToMinutes(b.endTime);
      if (bEnd <= bStart) continue;

      const overlapStartMin = Math.max(aStart, bStart);
      const overlapEndMin = Math.min(aEnd, bEnd);
      if (overlapStartMin >= overlapEndMin) continue;

      const sharedDays = a.days.filter((d) => b.days.includes(d));
      for (const day of sharedDays) {
        conflicts.push({
          subjectAId: a.id,
          subjectBId: b.id,
          day,
          overlapStart: minutesToTime24(overlapStartMin),
          overlapEnd: minutesToTime24(overlapEndMin),
        });
      }
    }
  }
  return conflicts;
}

/** Checks if a candidate subject (e.g. in the form) conflicts with existing subjects. */
export function findCandidateConflicts(
  candidate: Omit<Subject, "id"> & { id?: string },
  existing: Subject[]
): { subject: Subject; day: DayCode }[] {
  const cStart = timeToMinutes(candidate.startTime);
  const cEnd = timeToMinutes(candidate.endTime);
  if (cEnd <= cStart || candidate.days.length === 0) return [];

  const matches: { subject: Subject; day: DayCode }[] = [];
  for (const item of existing) {
    if (candidate.id && item.id === candidate.id) continue;
    const iStart = timeToMinutes(item.startTime);
    const iEnd = timeToMinutes(item.endTime);
    if (iEnd <= iStart) continue;

    const overlap = Math.max(cStart, iStart) < Math.min(cEnd, iEnd);
    if (!overlap) continue;

    for (const day of candidate.days) {
      if (item.days.includes(day)) {
        matches.push({ subject: item, day });
      }
    }
  }
  return matches;
}
