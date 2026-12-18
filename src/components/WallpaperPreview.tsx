"use client";

import React, { useEffect, useRef, useState } from "react";
import { ExportConfig, Subject } from "@/src/types/schedule";
import { ASPECT_RATIOS } from "@/src/utils/themes";
import {
  exportWallpaperPng,
  renderWallpaperToCanvas,
} from "@/src/utils/canvasRenderer";

interface WallpaperPreviewProps {
  subjects: Subject[];
  config: ExportConfig;
  conflictingIds: Set<string>;
}

export function WallpaperPreview({
  subjects,
  config,
  conflictingIds,
}: WallpaperPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [exporting, setExporting] = useState(false);
  const preset = ASPECT_RATIOS[config.aspectRatio];
  const isLandscape = preset.width > preset.height;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderWallpaperToCanvas(canvas, {
      subjects,
      config,
      conflictingIds,
      isExport: false,
    });
  }, [subjects, config, conflictingIds]);

  const handleExport = () => {
    setExporting(true);
    try {
      exportWallpaperPng(subjects, config, conflictingIds);
    } finally {
      setTimeout(() => setExporting(false), 500);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Top Action Bar */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#10131b] border border-white/[0.08] px-4 py-3">
        <div>
          <div className="text-sm font-bold text-white flex items-center gap-2">
            Lockscreen Preview
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/10 text-slate-300">
              {preset.width}×{preset.height}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Clock safe-zone guide is hidden on export.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="px-4 py-2 rounded-lg bg-[#004be4] hover:bg-[#ffba00] hover:text-[#090b10] text-white font-semibold text-sm transition-colors duration-150 flex items-center gap-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#ffba00]"
        >
          <svg
            className="w-4 h-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          {exporting ? "Exporting..." : "Download PNG"}
        </button>
      </div>

      {/* Phone / Tablet Frame Mockup */}
      <div
        className={`relative flex items-center justify-center w-full ${
          isLandscape ? "max-w-2xl" : "max-w-[340px] sm:max-w-[370px]"
        }`}
      >
        <div
          className={`relative w-full bg-[#06080d] border-[5px] border-[#1f2430] shadow-xl overflow-hidden ${
            isLandscape ? "rounded-xl" : "rounded-[2.5rem]"
          }`}
        >
          {/* Dynamic Island / Notch (portrait phones only) */}
          {!isLandscape && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-10 w-24 h-5 rounded-full bg-[#06080d] border border-white/10 shadow-inner"
            />
          )}

          {/* Canvas */}
          <canvas
            ref={canvasRef}
            className="block w-full h-auto"
            style={{
              aspectRatio: `${preset.width} / ${preset.height}`,
            }}
          />

          {/* Home Indicator Bar */}
          {!isLandscape && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 z-10 w-28 h-1 rounded-full bg-white/40"
            />
          )}
        </div>
      </div>
    </div>
  );
}
