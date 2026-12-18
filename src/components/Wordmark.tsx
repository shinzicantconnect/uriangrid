"use client";

import React from "react";

export function Wordmark() {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex items-center">
        {/* Playful star & bubble SVG accents */}
        <svg
          className="absolute -top-2 -left-2.5 w-4 h-4 text-[#ffba00] drop-shadow-sm pointer-events-none"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M12 1l2.6 6.8L21.5 10l-6.9 2.2L12 19l-2.6-6.8L2.5 10l6.9-2.2L12 1z" />
        </svg>
        <svg
          className="absolute -bottom-1 -right-2.5 w-3 h-3 text-[#004be4] pointer-events-none"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" stroke="#ffffff" strokeWidth="3" />
        </svg>

        {/* Chunky bubble wordmark with thick white outline + solid offset drop shadow */}
        <span
          className="font-display font-bold tracking-tight text-2xl sm:text-3xl leading-none inline-flex items-baseline"
          style={{
            WebkitTextStroke: "5px #ffffff",
            paintOrder: "stroke fill",
            filter: "drop-shadow(0px 3px 0px #090b10)",
          }}
        >
          <span className="text-[#004be4]">u-</span>
          <span className="text-[#ffba00]">grid</span>
        </span>
      </div>

      <div className="hidden sm:flex flex-col leading-tight border-l border-white/15 pl-3">
        <span className="text-xs font-bold tracking-wider uppercase text-white">
          UrianGrid
        </span>
        <span className="text-[11px] text-slate-400">
          FSUU Schedule Wallpaper
        </span>
      </div>
    </div>
  );
}
