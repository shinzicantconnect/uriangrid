"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  BlockColorId,
  DAYS_ORDER,
  DayCode,
  ExportConfig,
  ScheduleConflict,
  Subject,
} from "@/src/types/schedule";
import { BLOCK_COLOR_LIST } from "@/src/utils/themes";
import { detectConflicts, minutesToTime24, timeToMinutes } from "@/src/utils/time";

const STORAGE_KEY_SUBJECTS = "uriangrid:v1:subjects";
const STORAGE_KEY_CONFIG = "uriangrid:v1:config";

export const DEFAULT_CONFIG: ExportConfig = {
  aspectRatio: "9:19.5",
  themeId: "urian-royal",
  headerText: "",
  showRoom: true,
  showInstructor: false,
  showTitle: true,
  showGridLines: true,
  showClockSafeZone: true,
  cardOpacity: 0.94,
  rowHeightScale: 1.0,
  fontScale: 1.0,
};

export const SAMPLE_IT31_SCHEDULE: Subject[] = [
  {
    id: "sample-it311",
    code: "IT 311",
    title: "Information Assurance & Security",
    days: ["M", "W", "F"],
    startTime: "08:00",
    endTime: "09:00",
    room: "CITEC Lab 2",
    instructor: "Engr. M. Santos",
    color: "royal",
  },
  {
    id: "sample-it312",
    code: "IT 312",
    title: "Networking 2 (Routing & Switching)",
    days: ["M", "W"],
    startTime: "09:30",
    endTime: "11:00",
    room: "Cisco Lab 1",
    instructor: "Prof. R. Villanueva",
    color: "amber",
  },
  {
    id: "sample-it313",
    code: "IT 313",
    title: "Web Systems & Technologies",
    days: ["T", "Th"],
    startTime: "08:30",
    endTime: "10:00",
    room: "CITEC Lab 3",
    instructor: "Mr. J. Reyes",
    color: "sky",
  },
  {
    id: "sample-ge108",
    code: "GE 108",
    title: "Ethics & Professional Conduct",
    days: ["T", "Th"],
    startTime: "10:30",
    endTime: "12:00",
    room: "MB 304",
    instructor: "Dr. L. Mercado",
    color: "emerald",
  },
  {
    id: "sample-it314",
    code: "IT 314",
    title: "Database Management Systems 2",
    days: ["M", "W", "F"],
    startTime: "13:30",
    endTime: "14:30",
    room: "CITEC Lab 1",
    instructor: "Ms. K. Bautista",
    color: "violet",
  },
  {
    id: "sample-it315",
    code: "IT 315",
    title: "Integrative Programming",
    days: ["T", "Th"],
    startTime: "14:00",
    endTime: "15:30",
    room: "CITEC Lab 2",
    instructor: "Engr. D. Cruz",
    color: "teal",
  },
  {
    id: "sample-pe3",
    code: "PATHFIT 3",
    title: "Team Sports & Wellness",
    days: ["S"],
    startTime: "09:00",
    endTime: "11:00",
    room: "FSUU Gym",
    instructor: "Coach A. Navarro",
    color: "rose",
  },
];

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `subj-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeUtf8Base64(encoded: string): string {
  const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

interface SharePayloadV1 {
  v: 1;
  headerText?: string;
  subjects: Array<{
    c: string;
    t: string;
    d: DayCode[];
    s: string;
    e: string;
    r: string;
    i?: string;
    col: Subject["color"];
  }>;
}

const emptySubscribe = () => () => {};

function readInitialSubjects(): Subject[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SUBJECTS);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
    return [];
  } catch {
    return [];
  }
}

function readInitialConfig(): ExportConfig {
  if (typeof window === "undefined") return DEFAULT_CONFIG;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CONFIG);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return { ...DEFAULT_CONFIG, ...parsed };
      }
    }
    return DEFAULT_CONFIG;
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function useScheduleStore() {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [subjects, setSubjects] = useState<Subject[]>(readInitialSubjects);
  const [config, setConfig] = useState<ExportConfig>(readInitialConfig);

  // Persist subjects
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY_SUBJECTS, JSON.stringify(subjects));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [subjects, isHydrated]);

  // Persist config
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [config, isHydrated]);

  const addSubject = useCallback((input: Omit<Subject, "id">) => {
    const sortedDays = [...input.days].sort(
      (a, b) => DAYS_ORDER.indexOf(a) - DAYS_ORDER.indexOf(b)
    );
    const newSubject: Subject = {
      ...input,
      id: createId(),
      days: sortedDays,
    };
    setSubjects((prev) => [...prev, newSubject]);
    return newSubject;
  }, []);

  const updateSubject = useCallback((id: string, input: Omit<Subject, "id">) => {
    const sortedDays = [...input.days].sort(
      (a, b) => DAYS_ORDER.indexOf(a) - DAYS_ORDER.indexOf(b)
    );
    setSubjects((prev) =>
      prev.map((item) => (item.id === id ? { ...input, id, days: sortedDays } : item))
    );
  }, []);

  const deleteSubject = useCallback((id: string) => {
    setSubjects((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const loadSampleSchedule = useCallback(() => {
    setSubjects(SAMPLE_IT31_SCHEDULE.map((item) => ({ ...item, id: createId() })));
    setConfig((prev) => ({
      ...prev,
      headerText: prev.headerText.trim() ? prev.headerText : "1ST SEM 2026–2027 • IT-31",
    }));
  }, []);

  const clearAllSubjects = useCallback(() => {
    setSubjects([]);
  }, []);

  const updateConfig = useCallback((patch: Partial<ExportConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const conflicts: ScheduleConflict[] = useMemo(
    () => detectConflicts(subjects),
    [subjects]
  );

  const conflictingSubjectIds = useMemo(() => {
    const ids = new Set<string>();
    for (const c of conflicts) {
      ids.add(c.subjectAId);
      ids.add(c.subjectBId);
    }
    return ids;
  }, [conflicts]);

  const exportScheduleCode = useCallback((): string => {
    const clean = (v?: string) => (v ?? "").replace(/[\t\r\n]+/g, " ").trim();
    const lines: string[] = [clean(config.headerText)];

    for (const s of subjects) {
      let dayMask = 0;
      for (const d of s.days) {
        const idx = DAYS_ORDER.indexOf(d);
        if (idx >= 0) dayMask |= 1 << idx;
      }
      const startB36 = timeToMinutes(s.startTime).toString(36);
      const endB36 = timeToMinutes(s.endTime).toString(36);
      const colorIdx = Math.max(
        0,
        BLOCK_COLOR_LIST.findIndex((c) => c.id === s.color)
      );

      lines.push(
        [
          clean(s.code),
          clean(s.title),
          dayMask.toString(36),
          startB36,
          endB36,
          clean(s.room),
          clean(s.instructor),
          colorIdx.toString(36),
        ].join("\t")
      );
    }

    return `UG2:${encodeUtf8Base64(lines.join("\n"))}`;
  }, [subjects, config.headerText]);

  const importScheduleCode = useCallback(
    (rawCode: string): { ok: true; count: number } | { ok: false; error: string } => {
      const trimmed = rawCode.trim();
      if (!trimmed) {
        return { ok: false, error: "Please paste a Schedule Code first." };
      }

      try {
        if (trimmed.startsWith("UG2:")) {
          const decoded = decodeUtf8Base64(trimmed.slice(4));
          const lines = decoded.split("\n");
          if (lines.length < 2) {
            return { ok: false, error: "The schedule code contains 0 subjects." };
          }
          const headerText = lines[0].trim();
          const imported: Subject[] = [];

          for (let i = 1; i < lines.length; i++) {
            const line = lines[i];
            if (!line) continue;
            const parts = line.split("\t");
            if (parts.length < 6) continue;

            const [code, title, dayB36, startB36, endB36, room, instructor = "", colorB36 = "0"] = parts;
            const dayMask = parseInt(dayB36, 36);
            const startMin = parseInt(startB36, 36);
            const endMin = parseInt(endB36, 36);
            const colorIdx = parseInt(colorB36, 36);

            const days: DayCode[] = DAYS_ORDER.filter(
              (_, bitIdx) => (dayMask & (1 << bitIdx)) !== 0
            );
            const color: BlockColorId =
              BLOCK_COLOR_LIST[colorIdx]?.id ?? "royal";

            imported.push({
              id: createId(),
              code: code.trim(),
              title: title.trim(),
              days,
              startTime: minutesToTime24(Number.isNaN(startMin) ? 480 : startMin),
              endTime: minutesToTime24(Number.isNaN(endMin) ? 540 : endMin),
              room: room.trim(),
              instructor: instructor.trim() || undefined,
              color,
            });
          }

          if (imported.length === 0) {
            return { ok: false, error: "The schedule code contains 0 subjects." };
          }

          setSubjects(imported);
          if (headerText) {
            setConfig((prev) => ({ ...prev, headerText }));
          }
          return { ok: true, count: imported.length };
        }

        let parsed: unknown;
        if (trimmed.startsWith("UG1:")) {
          const jsonStr = decodeUtf8Base64(trimmed.slice(4));
          parsed = JSON.parse(jsonStr);
        } else {
          // Also accept raw JSON array or SharePayloadV1 for flexibility
          parsed = JSON.parse(trimmed);
        }

        if (Array.isArray(parsed)) {
          const valid = parsed.filter(
            (x) =>
              x &&
              typeof x.code === "string" &&
              Array.isArray(x.days) &&
              typeof x.startTime === "string" &&
              typeof x.endTime === "string"
          ) as Subject[];
          if (valid.length === 0) {
            return { ok: false, error: "No valid subjects found in JSON." };
          }
          setSubjects(valid.map((s) => ({ ...s, id: createId() })));
          return { ok: true, count: valid.length };
        }

        const obj = parsed as SharePayloadV1;
        if (!obj || obj.v !== 1 || !Array.isArray(obj.subjects)) {
          return { ok: false, error: "Unrecognized UrianGrid schedule code." };
        }

        const imported: Subject[] = obj.subjects.map((s) => ({
          id: createId(),
          code: String(s.c || "").trim(),
          title: String(s.t || "").trim(),
          days: Array.isArray(s.d)
            ? s.d.filter((d): d is DayCode => DAYS_ORDER.includes(d))
            : [],
          startTime: String(s.s || "08:00"),
          endTime: String(s.e || "09:00"),
          room: String(s.r || "").trim(),
          instructor: s.i ? String(s.i).trim() : undefined,
          color: s.col || "royal",
        }));

        if (imported.length === 0) {
          return { ok: false, error: "The schedule code contains 0 subjects." };
        }

        setSubjects(imported);
        if (typeof obj.headerText === "string" && obj.headerText.trim()) {
          setConfig((prev) => ({ ...prev, headerText: obj.headerText!.trim() }));
        }
        return { ok: true, count: imported.length };
      } catch {
        return {
          ok: false,
          error: "Invalid schedule code. Make sure you copied the full code.",
        };
      }
    },
    []
  );

  return {
    subjects,
    config,
    isHydrated,
    conflicts,
    conflictingSubjectIds,
    addSubject,
    updateSubject,
    deleteSubject,
    loadSampleSchedule,
    clearAllSubjects,
    updateConfig,
    exportScheduleCode,
    importScheduleCode,
  };
}
