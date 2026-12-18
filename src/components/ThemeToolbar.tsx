"use client";

import React from "react";
import { ExportConfig } from "@/src/types/schedule";
import { ASPECT_RATIO_LIST, THEME_LIST } from "@/src/utils/themes";

interface ThemeToolbarProps {
  config: ExportConfig;
  onChange: (patch: Partial<ExportConfig>) => void;
}

export function ThemeToolbar({ config, onChange }: ThemeToolbarProps) {
  const toggles: Array<{
    key: keyof Pick<
      ExportConfig,
      | "showRoom"
      | "showInstructor"
      | "showTitle"
      | "showGridLines"
      | "showClockSafeZone"
    >;
    label: string;
  }> = [
    { key: "showRoom", label: "Room" },
    { key: "showTitle", label: "Title" },
    { key: "showInstructor", label: "Instructor" },
    { key: "showGridLines", label: "Grid Lines" },
    { key: "showClockSafeZone", label: "Clock Safe Zone" },
  ];

  return (
    <div className="rounded-xl bg-[#10131b] border border-white/[0.08] p-4 sm:p-5 space-y-4">
      <h2 className="text-sm font-bold text-white tracking-tight">
        Wallpaper Customization
      </h2>

      {/* Header Text */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
          Header Text
        </label>
        <input
          type="text"
          value={config.headerText}
          onChange={(e) => onChange({ headerText: e.target.value })}
          placeholder="e.g. 1ST SEM 2026–2027 • IT-31"
          className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#ffba00]"
        />
      </div>

      {/* Preset Themes */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
          Wallpaper Theme
        </label>
        <div className="grid grid-cols-2 gap-2">
          {THEME_LIST.map((theme) => {
            const active = config.themeId === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => onChange({ themeId: theme.id })}
                className={`rounded-xl p-2.5 text-left border transition cursor-pointer flex items-center gap-2.5 ${
                  active
                    ? "bg-[#004be4]/20 border-[#ffba00] ring-1 ring-[#ffba00]/40"
                    : "bg-[#090b10] border-white/10 hover:border-white/25"
                }`}
              >
                <div className="flex -space-x-1 shrink-0">
                  {theme.swatches.map((hex, i) => (
                    <span
                      key={i}
                      className="w-4 h-4 rounded-full border border-white/25"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    {theme.name}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Aspect Ratio Presets */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
          Screen Aspect Ratio
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {ASPECT_RATIO_LIST.map((preset) => {
            const active = config.aspectRatio === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange({ aspectRatio: preset.id })}
                title={preset.label}
                className={`py-2 px-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
                  active
                    ? "bg-[#004be4] border-[#3b82f6] text-white"
                    : "bg-[#090b10] border-white/15 text-slate-300 hover:text-white hover:border-white/30"
                }`}
              >
                <div>{preset.shortLabel}</div>
                <div className="text-[10px] font-normal opacity-80 truncate">
                  {preset.id === "9:19.5"
                    ? "Tall Phone"
                    : preset.id === "9:16"
                    ? "Standard"
                    : "Desktop"}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Display Toggles */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
          Display Options
        </label>
        <div className="flex flex-wrap gap-1.5">
          {toggles.map((t) => {
            const enabled = config[t.key];
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => onChange({ [t.key]: !enabled })}
                aria-pressed={enabled}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition cursor-pointer ${
                  enabled
                    ? "bg-[#004be4] border-[#004be4] text-white"
                    : "bg-[#090b10] border-white/10 text-slate-400 hover:text-white hover:border-white/20"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sliders: Card Opacity, Row Height, Typography Scale */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
        <div>
          <div className="flex justify-between text-[11px] font-semibold text-slate-300 mb-1">
            <span>Card Opacity</span>
            <span className="text-[#ffba00]">
              {Math.round(config.cardOpacity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.45}
            max={1}
            step={0.05}
            value={config.cardOpacity}
            onChange={(e) =>
              onChange({ cardOpacity: parseFloat(e.target.value) })
            }
            className="w-full accent-[#ffba00] cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px] font-semibold text-slate-300 mb-1">
            <span>Row Height</span>
            <span className="text-[#ffba00]">
              {config.rowHeightScale <= 0.85
                ? "Compact"
                : config.rowHeightScale >= 1.15
                ? "Spacious"
                : "Normal"}
            </span>
          </div>
          <input
            type="range"
            min={0.75}
            max={1.25}
            step={0.05}
            value={config.rowHeightScale}
            onChange={(e) =>
              onChange({ rowHeightScale: parseFloat(e.target.value) })
            }
            className="w-full accent-[#ffba00] cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px] font-semibold text-slate-300 mb-1">
            <span>Text Scale</span>
            <span className="text-[#ffba00]">
              {Math.round(config.fontScale * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.85}
            max={1.2}
            step={0.05}
            value={config.fontScale}
            onChange={(e) =>
              onChange({ fontScale: parseFloat(e.target.value) })
            }
            className="w-full accent-[#ffba00] cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}
