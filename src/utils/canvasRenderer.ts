import {
  DAYS_ORDER,
  DayCode,
  ExportConfig,
  Subject,
} from "@/src/types/schedule";
import {
  ASPECT_RATIOS,
  BLOCK_COLORS,
  WALLPAPER_THEMES,
} from "@/src/utils/themes";
import { formatTime12, timeToMinutes } from "@/src/utils/time";

export interface RenderOptions {
  subjects: Subject[];
  config: ExportConfig;
  conflictingIds?: Set<string>;
  /** When true, hides the clock safe-zone guide and renders at full export resolution. */
  isExport?: boolean;
  /** Optional custom font family for canvas text. */
  fontFamily?: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  if (!text || maxWidth <= 8 || maxLines <= 0) return [];
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) {
        lines.push(current);
        current = word;
        if (lines.length >= maxLines) break;
      } else {
        // Single long word: truncate with ellipsis
        let truncated = word;
        while (
          truncated.length > 1 &&
          ctx.measureText(`${truncated}…`).width > maxWidth
        ) {
          truncated = truncated.slice(0, -1);
        }
        lines.push(`${truncated}…`);
        current = "";
        if (lines.length >= maxLines) break;
      }
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  } else if (current && lines.length === maxLines) {
    // Append ellipsis to last line if words remain
    let last = lines[maxLines - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    if (!last.endsWith("…")) {
      lines[maxLines - 1] = `${last}…`;
    }
  }

  return lines;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function renderWallpaperToCanvas(
  canvas: HTMLCanvasElement,
  options: RenderOptions
): void {
  const {
    subjects,
    config,
    conflictingIds = new Set<string>(),
    isExport = false,
    fontFamily = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  } = options;

  const preset = ASPECT_RATIOS[config.aspectRatio];
  const theme = WALLPAPER_THEMES[config.themeId];
  const W = preset.width;
  const H = preset.height;
  const isLandscape = W > H;

  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // 1. Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, W * 0.35, H);
  bgGrad.addColorStop(0, theme.background);
  bgGrad.addColorStop(1, theme.backgroundGradientTo);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative ambient glow
  const glow = ctx.createRadialGradient(
    W * 0.85,
    H * 0.12,
    W * 0.02,
    W * 0.85,
    H * 0.12,
    W * 0.65
  );
  glow.addColorStop(0, hexToRgba(theme.accent, theme.isDark ? 0.14 : 0.08));
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const padX = Math.round(W * (isLandscape ? 0.04 : 0.048));
  const topSafeY = Math.round(H * preset.clockSafeZoneRatio);
  const bottomSafeY = Math.round(H * (1 - preset.bottomSafeZoneRatio));

  // 2. Lockscreen Clock Safe Zone Guide (preview only, never exported)
  if (!isExport && config.showClockSafeZone && !isLandscape) {
    const safePad = Math.round(W * 0.06);
    const safeH = Math.max(80, topSafeY - safePad * 0.9);
    ctx.save();
    ctx.strokeStyle = hexToRgba(theme.accent, 0.75);
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    drawRoundedRect(ctx, safePad, safePad * 0.65, W - safePad * 2, safeH, 28);
    ctx.stroke();

    ctx.fillStyle = hexToRgba(theme.accent, 0.08);
    ctx.fill();

    // Live lockscreen date & time preview
    const now = new Date();
    const dateLabel = now
      .toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      })
      .toUpperCase();
    const hrs12 = now.getHours() % 12 || 12;
    const mins2 = String(now.getMinutes()).padStart(2, "0");
    const clockLabel = `${hrs12}:${mins2}`;

    ctx.setLineDash([]);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = hexToRgba(theme.headerText, 0.55);
    ctx.font = `600 ${Math.round(W * 0.026)}px ${fontFamily}`;
    ctx.fillText(
      `${dateLabel}  •  LOCKSCREEN CLOCK SAFE ZONE`,
      W / 2,
      safePad * 0.65 + safeH * 0.24
    );

    ctx.fillStyle = hexToRgba(theme.headerText, 0.45);
    ctx.font = `700 ${Math.round(W * 0.15)}px ${fontFamily}`;
    ctx.fillText(clockLabel, W / 2, safePad * 0.65 + safeH * 0.64);
    ctx.restore();
  }

  // 3. Header Section (below clock safe zone)
  const headerTop = topSafeY + Math.round(H * 0.01);
  const headerHeight = Math.round(H * (isLandscape ? 0.09 : 0.055));

  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const headerText = config.headerText.trim();
  if (headerText) {
    const headerFontSize = Math.round(
      (isLandscape ? H * 0.036 : W * 0.038) * Math.min(1.15, config.fontScale)
    );
    ctx.font = `800 ${headerFontSize}px ${fontFamily}`;
    ctx.fillStyle = theme.headerText;
    ctx.fillText(headerText, padX, headerTop + headerHeight * 0.42);
  }

  // Subtle FSUU / u-grid pill on the right of the header
  const badgeText = "FSUU • u-grid";
  const badgeFontSize = Math.round(isLandscape ? H * 0.019 : W * 0.023);
  ctx.font = `700 ${badgeFontSize}px ${fontFamily}`;
  const badgeTextW = ctx.measureText(badgeText).width;
  const badgePadX = Math.round(badgeFontSize * 0.85);
  const badgeH = Math.round(badgeFontSize * 1.9);
  const badgeW = badgeTextW + badgePadX * 2;
  const badgeX = W - padX - badgeW;
  const badgeY = headerTop + headerHeight * 0.42 - badgeH / 2;

  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, badgeH / 2);
  ctx.fillStyle = theme.dayHeaderBg;
  ctx.fill();
  ctx.fillStyle = theme.dayHeaderText;
  ctx.textAlign = "center";
  ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 1);
  ctx.restore();

  // 4. Determine active days & time range
  const hasSaturday = subjects.some((s) => s.days.includes("S"));
  const activeDays: DayCode[] = hasSaturday
    ? DAYS_ORDER
    : ["M", "T", "W", "Th", "F"];

  let minMin = 7 * 60; // 7:00 AM default
  let maxMin = 17 * 60; // 5:00 PM default

  if (subjects.length > 0) {
    let earliest = 24 * 60;
    let latest = 0;
    for (const s of subjects) {
      const st = timeToMinutes(s.startTime);
      const en = timeToMinutes(s.endTime);
      if (st < earliest) earliest = st;
      if (en > latest) latest = en;
    }
    minMin = Math.floor(earliest / 60) * 60;
    maxMin = Math.ceil(latest / 60) * 60;
    if (maxMin - minMin < 300) {
      maxMin = Math.min(22 * 60, minMin + 300);
    }
  }

  const totalMinutes = Math.max(60, maxMin - minMin);
  const totalHours = totalMinutes / 60;

  // 5. Grid Geometry
  const timeFontSize = Math.round(
    (isLandscape ? H * 0.016 : W * 0.02) * config.fontScale
  );
  const gridTop = headerTop + headerHeight + Math.round(H * 0.012);
  const surfaceBottomPad = Math.round(timeFontSize * 1.45);
  const availableGridHeight = Math.max(
    240,
    bottomSafeY - gridTop - surfaceBottomPad - 12
  );
  const maxBodyHeight = Math.round(
    totalHours * (isLandscape ? 120 : 185) * config.rowHeightScale
  );
  const dayHeaderH = Math.round(isLandscape ? H * 0.05 : W * 0.058);
  const timeColW = Math.round(isLandscape ? W * 0.08 : W * 0.145);
  const gridLeft = padX + timeColW;
  const gridWidth = W - padX - gridLeft;
  const colW = gridWidth / activeDays.length;
  const bodyTop = gridTop + dayHeaderH + Math.round(H * 0.01);
  const targetGridBodyH =
    availableGridHeight * Math.min(1.0, config.rowHeightScale) -
    dayHeaderH -
    Math.round(H * 0.01);
  const bodyHeight = Math.max(
    160,
    Math.min(targetGridBodyH, maxBodyHeight)
  );

  // Surface container behind grid (with proper bottom padding so last hour label stays inside)
  ctx.save();
  drawRoundedRect(
    ctx,
    padX - 8,
    gridTop - 6,
    W - padX * 2 + 16,
    dayHeaderH + Math.round(H * 0.01) + bodyHeight + surfaceBottomPad + 6,
    24
  );
  ctx.fillStyle = theme.surface;
  ctx.fill();
  ctx.restore();

  // 6. Day Column Headers
  const dayFontSize = Math.round(
    (isLandscape ? H * 0.024 : W * 0.03) * config.fontScale
  );
  ctx.save();
  ctx.font = `800 ${dayFontSize}px ${fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  activeDays.forEach((day, idx) => {
    const cx = gridLeft + idx * colW;
    const pillPad = Math.round(colW * 0.08);
    drawRoundedRect(ctx, cx + pillPad, gridTop + 2, colW - pillPad * 2, dayHeaderH - 4, 14);
    ctx.fillStyle = theme.dayHeaderBg;
    ctx.fill();

    ctx.fillStyle = theme.dayHeaderText;
    ctx.fillText(day, cx + colW / 2, gridTop + dayHeaderH / 2 + 1);
  });
  ctx.restore();

  // 7. Time Axis & Grid Lines (including :00 and :30 minute marks)
  const showHalfHours = totalHours <= 10;
  const stepMins = showHalfHours ? 30 : 60;

  ctx.save();
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";

  for (let m = minMin; m <= maxMin; m += stepMins) {
    const minsFromStart = m - minMin;
    const y = bodyTop + (minsFromStart / totalMinutes) * bodyHeight;
    const hr = Math.floor(m / 60);
    const min = m % 60;
    const isHalfHour = min !== 0;

    const h12 = hr % 12 || 12;
    const period = hr >= 12 && hr < 24 ? "PM" : "AM";
    const label = `${h12}:${String(min).padStart(2, "0")} ${period}`;

    ctx.font = `${isHalfHour ? 500 : 600} ${
      isHalfHour ? Math.round(timeFontSize * 0.88) : timeFontSize
    }px ${fontFamily}`;
    ctx.fillStyle = isHalfHour
      ? hexToRgba(theme.subText, 0.72)
      : theme.subText;
    ctx.fillText(label, gridLeft - Math.round(W * 0.014), y);

    if (config.showGridLines) {
      ctx.save();
      ctx.strokeStyle = isHalfHour
        ? hexToRgba(theme.gridLine, 0.5)
        : theme.gridLine;
      ctx.lineWidth = isHalfHour ? 1 : 1.5;
      if (isHalfHour) ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(gridLeft, y);
      ctx.lineTo(gridLeft + gridWidth, y);
      ctx.stroke();
      ctx.restore();
    }
  }

  if (config.showGridLines) {
    for (let idx = 0; idx <= activeDays.length; idx++) {
      const x = gridLeft + idx * colW;
      ctx.strokeStyle = theme.gridLine;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, bodyTop);
      ctx.lineTo(x, bodyTop + bodyHeight);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 8. Subject Blocks (lay out per-day so overlapping subjects render side-by-side)
  const cardGapX = Math.max(4, Math.round(colW * 0.04));
  const cardRadius = isLandscape ? 12 : 16;

  for (let dayIdx = 0; dayIdx < activeDays.length; dayIdx++) {
    const day = activeDays[dayIdx];
    const daySubjects = subjects
      .filter((s) => s.days.includes(day) && timeToMinutes(s.endTime) > timeToMinutes(s.startTime))
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

    for (let idx = 0; idx < daySubjects.length; idx++) {
      const subject = daySubjects[idx];
      const sStart = timeToMinutes(subject.startTime);
      const sEnd = timeToMinutes(subject.endTime);

      // Find all subjects on this day that overlap with this subject to split column width
      const overlappingGroup = daySubjects.filter((other) => {
        const oStart = timeToMinutes(other.startTime);
        const oEnd = timeToMinutes(other.endTime);
        return Math.max(sStart, oStart) < Math.min(sEnd, oEnd);
      });
      const slotCount = Math.max(1, overlappingGroup.length);
      const slotIndex = Math.max(
        0,
        overlappingGroup.findIndex((o) => o.id === subject.id)
      );

      const palette = BLOCK_COLORS[subject.color] ?? BLOCK_COLORS.royal;
      const isConflicting = conflictingIds.has(subject.id);

      const y1 = bodyTop + ((sStart - minMin) / totalMinutes) * bodyHeight + 2;
      const y2 = bodyTop + ((sEnd - minMin) / totalMinutes) * bodyHeight - 2;
      const cardH = Math.max(28, y2 - y1);

      const usableColW = colW - cardGapX * 2;
      const innerGap = slotCount > 1 ? 4 : 0;
      const cardW = (usableColW - innerGap * (slotCount - 1)) / slotCount;
      const x = gridLeft + dayIdx * colW + cardGapX + slotIndex * (cardW + innerGap);

      ctx.save();

      // Card fill with configurable opacity
      drawRoundedRect(ctx, x, y1, cardW, cardH, cardRadius);
      ctx.fillStyle = hexToRgba(palette.bg, config.cardOpacity);
      ctx.fill();

      // Card border (highlight conflicts in Amber/Red)
      ctx.lineWidth = isConflicting ? 3.5 : 2;
      ctx.strokeStyle = isConflicting
        ? "#ffba00"
        : hexToRgba(palette.border, Math.min(1, config.cardOpacity + 0.1));
      ctx.stroke();

      // Clip text inside card
      ctx.clip();

      // Left accent bar
      ctx.fillStyle = isConflicting ? "#ffba00" : palette.accent;
      ctx.fillRect(x, y1, Math.max(5, Math.round(cardW * 0.055)), cardH);

      // Card text layout
      const innerPadX = Math.max(10, Math.round(cardW * 0.1));
      const innerPadY = Math.max(6, Math.round(cardH * 0.08));
      const textMaxW = cardW - innerPadX * 1.4;
      let cursorY = y1 + innerPadY;

      const baseScale = config.fontScale * (isLandscape ? 0.85 : 1);
      const codeSize = Math.round((isLandscape ? 20 : 25) * baseScale);
      const metaSize = Math.round((isLandscape ? 15 : 19) * baseScale);
      const titleSize = Math.round((isLandscape ? 14 : 18) * baseScale);

      ctx.fillStyle = palette.text;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";

      // Subject Code (auto-fit down to 15px if needed so codes don't clip prematurely)
      let fittedCodeSize = codeSize;
      ctx.font = `800 ${fittedCodeSize}px ${fontFamily}`;
      while (
        fittedCodeSize > 15 &&
        ctx.measureText(subject.code).width > textMaxW
      ) {
        fittedCodeSize -= 1;
        ctx.font = `800 ${fittedCodeSize}px ${fontFamily}`;
      }
      const codeLines = wrapLines(ctx, subject.code, textMaxW, 1);
      for (const line of codeLines) {
        ctx.fillText(line, x + innerPadX, cursorY);
        cursorY += fittedCodeSize * 1.18;
      }

      // Subject Title (optional)
      if (config.showTitle && subject.title && cursorY + titleSize < y1 + cardH - 6) {
        ctx.font = `600 ${titleSize}px ${fontFamily}`;
        ctx.fillStyle = hexToRgba(palette.text, 0.92);
        const remainingH = y1 + cardH - cursorY - innerPadY;
        const maxTitleLines = remainingH > titleSize * 3.5 ? 2 : 1;
        const titleLines = wrapLines(ctx, subject.title, textMaxW, maxTitleLines);
        for (const line of titleLines) {
          if (cursorY + titleSize > y1 + cardH - 4) break;
          ctx.fillText(line, x + innerPadX, cursorY);
          cursorY += titleSize * 1.15;
        }
      }

      // Time range if vertical space permits
      if (cursorY + metaSize * 1.2 < y1 + cardH - 6) {
        ctx.font = `600 ${Math.max(12, metaSize - 2)}px ${fontFamily}`;
        ctx.fillStyle = hexToRgba(palette.text, 0.82);
        const fullTimeStr = `${formatTime12(subject.startTime)}–${formatTime12(
          subject.endTime
        )}`;
        const timeStr =
          ctx.measureText(fullTimeStr).width <= textMaxW
            ? fullTimeStr
            : `${formatTime12(subject.startTime, true)}–${formatTime12(
                subject.endTime,
                true
              )}`;
        const timeLines = wrapLines(ctx, timeStr, textMaxW, 1);
        for (const line of timeLines) {
          ctx.fillText(line, x + innerPadX, cursorY + 2);
          cursorY += metaSize * 1.15;
        }
      }

      // Room (optional)
      if (config.showRoom && subject.room && cursorY + metaSize < y1 + cardH - 4) {
        ctx.font = `700 ${metaSize}px ${fontFamily}`;
        ctx.fillStyle = palette.text;
        const roomLines = wrapLines(ctx, subject.room, textMaxW, 1);
        for (const line of roomLines) {
          ctx.fillText(line, x + innerPadX, cursorY + 2);
          cursorY += metaSize * 1.15;
        }
      }

      // Instructor (optional)
      if (
        config.showInstructor &&
        subject.instructor &&
        cursorY + metaSize < y1 + cardH - 4
      ) {
        ctx.font = `500 ${Math.max(12, metaSize - 2)}px ${fontFamily}`;
        ctx.fillStyle = hexToRgba(palette.text, 0.85);
        const instLines = wrapLines(ctx, subject.instructor, textMaxW, 1);
        for (const line of instLines) {
          ctx.fillText(line, x + innerPadX, cursorY + 2);
          cursorY += metaSize * 1.15;
        }
      }

      ctx.restore();
    }
  }

  // 9. Empty state message if no subjects
  if (subjects.length === 0) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = hexToRgba(theme.headerText, 0.55);
    ctx.font = `700 ${Math.round(W * 0.036)}px ${fontFamily}`;
    ctx.fillText("No classes added yet", gridLeft + gridWidth / 2, bodyTop + bodyHeight * 0.45);
    ctx.font = `500 ${Math.round(W * 0.025)}px ${fontFamily}`;
    ctx.fillStyle = hexToRgba(theme.subText, 0.7);
    ctx.fillText(
      "Add a subject or tap Load Sample Schedule",
      gridLeft + gridWidth / 2,
      bodyTop + bodyHeight * 0.52
    );
    ctx.restore();
  }

  ctx.restore();
}

/** Renders an offscreen high-res canvas and triggers PNG download. */
export function exportWallpaperPng(
  subjects: Subject[],
  config: ExportConfig,
  conflictingIds: Set<string>,
  fontFamily?: string
): void {
  const offscreen = document.createElement("canvas");
  renderWallpaperToCanvas(offscreen, {
    subjects,
    config,
    conflictingIds,
    isExport: true,
    fontFamily,
  });

  offscreen.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "UrianGrid-wallpaper.png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, "image/png");
}
