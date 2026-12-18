export type DayCode = "M" | "T" | "W" | "Th" | "F" | "S";

export const DAYS_ORDER: DayCode[] = ["M", "T", "W", "Th", "F", "S"];

export const DAY_LABELS: Record<DayCode, string> = {
  M: "Mon",
  T: "Tue",
  W: "Wed",
  Th: "Thu",
  F: "Fri",
  S: "Sat",
};

export type BlockColorId =
  | "royal"
  | "amber"
  | "sky"
  | "emerald"
  | "rose"
  | "violet"
  | "teal"
  | "slate";

export interface BlockColorOption {
  id: BlockColorId;
  label: string;
  bg: string;
  border: string;
  text: string;
  accent: string;
}

export interface Subject {
  id: string;
  code: string;
  title: string;
  days: DayCode[];
  /** 24-hour "HH:mm" string internally for unambiguous sorting & math */
  startTime: string;
  /** 24-hour "HH:mm" string internally for unambiguous sorting & math */
  endTime: string;
  room: string;
  instructor?: string;
  color: BlockColorId;
}

export type ThemeId = "urian-royal" | "midnight-black" | "minimal-white" | "gold-slate";

export interface WallpaperTheme {
  id: ThemeId;
  name: string;
  description: string;
  background: string;
  backgroundGradientTo: string;
  surface: string;
  headerText: string;
  subText: string;
  gridLine: string;
  dayHeaderBg: string;
  dayHeaderText: string;
  accent: string;
  isDark: boolean;
  /** Swatch colors for theme selector UI */
  swatches: [string, string, string];
}

export type AspectRatioId = "9:19.5" | "9:16" | "16:9";

export interface AspectRatioPreset {
  id: AspectRatioId;
  label: string;
  shortLabel: string;
  width: number;
  height: number;
  /** Top safe-zone fraction of total height reserved for lockscreen clock */
  clockSafeZoneRatio: number;
  /** Bottom safe-zone fraction for lockscreen shortcuts/home bar */
  bottomSafeZoneRatio: number;
}

export interface ExportConfig {
  aspectRatio: AspectRatioId;
  themeId: ThemeId;
  headerText: string;
  showRoom: boolean;
  showInstructor: boolean;
  showTitle: boolean;
  showGridLines: boolean;
  showClockSafeZone: boolean;
  cardOpacity: number; // 0.4 to 1.0
  rowHeightScale: number; // 0.75 (compact) to 1.35 (spacious)
  fontScale: number; // 0.85 to 1.25
}

export interface ScheduleConflict {
  subjectAId: string;
  subjectBId: string;
  day: DayCode;
  overlapStart: string;
  overlapEnd: string;
}
