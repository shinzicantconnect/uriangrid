"use client";

import React, { useMemo, useState } from "react";
import { ScheduleConflict, Subject } from "@/src/types/schedule";
import { BLOCK_COLORS } from "@/src/utils/themes";
import { formatTime12, timeToMinutes } from "@/src/utils/time";

interface SubjectListProps {
  subjects: Subject[];
  conflicts: ScheduleConflict[];
  conflictingIds: Set<string>;
  editingId: string | null;
  onEdit: (subject: Subject) => void;
  onDelete: (id: string) => void;
  onLoadSample: () => void;
  onClearAll: () => void;
  onExportCode: () => string;
  onImportCode: (
    code: string
  ) => { ok: true; count: number } | { ok: false; error: string };
}

export function SubjectList({
  subjects,
  conflicts,
  conflictingIds,
  editingId,
  onEdit,
  onDelete,
  onLoadSample,
  onClearAll,
  onExportCode,
  onImportCode,
}: SubjectListProps) {
  const [shareOpen, setShareOpen] = useState(false);
  const [importInput, setImportInput] = useState("");
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const sortedSubjects = useMemo(() => {
    return [...subjects].sort(
      (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
    );
  }, [subjects]);

  const handleCopyCode = async () => {
    const code = onExportCode();
    try {
      await navigator.clipboard.writeText(code);
      setCopyStatus("Copied! Paste into Messenger.");
    } catch {
      setCopyStatus(code);
    }
    setTimeout(() => setCopyStatus(null), 3500);
  };

  const handleImport = () => {
    const res = onImportCode(importInput);
    if (res.ok) {
      setImportStatus({
        type: "ok",
        text: `Imported ${res.count} subject${res.count === 1 ? "" : "s"}!`,
      });
      setImportInput("");
    } else {
      setImportStatus({ type: "err", text: res.error });
    }
  };

  return (
    <div className="rounded-xl bg-[#10131b] border border-white/[0.08] p-4 sm:p-5 space-y-4">
      {/* Header & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
            Class List
            <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-white/10 text-slate-200 tabular-nums">
              {subjects.length}
            </span>
          </h2>
          {conflicts.length > 0 && (
            <p className="text-xs text-[#ffba00] mt-0.5 font-medium">
              {conflicts.length} time overlap{conflicts.length > 1 ? "s" : ""} detected
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onLoadSample}
            className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-[#004be4]/20 hover:bg-[#004be4]/35 text-blue-200 border border-[#004be4]/40 transition cursor-pointer"
          >
            Load Sample Schedule
          </button>
          <button
            type="button"
            onClick={() => setShareOpen((v) => !v)}
            className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-[#ffba00]/15 hover:bg-[#ffba00]/25 text-[#ffba00] border border-[#ffba00]/35 transition cursor-pointer"
          >
            {shareOpen ? "Close Share" : "Share / Import"}
          </button>
          {subjects.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/25 transition cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Share / Import Schedule Code Drawer */}
      {shareOpen && (
        <div className="rounded-xl bg-[#090b10] border border-[#ffba00]/30 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-white">
                Section Share Code (JSON)
              </p>
              <p className="text-[11px] text-slate-400">
                Build your section schedule once, copy the code, and paste it in Messenger.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              disabled={subjects.length === 0}
              className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#ffba00] hover:bg-[#e5a800] disabled:opacity-40 text-[#090b10] transition cursor-pointer"
            >
              Copy Schedule Code
            </button>
          </div>

          {copyStatus && (
            <p className="text-xs font-semibold text-emerald-400 break-all">
              {copyStatus}
            </p>
          )}

          <div className="pt-2 border-t border-white/10 space-y-2">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Import Schedule Code
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={importInput}
                onChange={(e) => {
                  setImportInput(e.target.value);
                  setImportStatus(null);
                }}
                placeholder="Paste UG2:... or UG1:... code here"
                className="flex-1 min-w-0 rounded-lg bg-[#111622] border border-white/15 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#ffba00]"
              />
              <button
                type="button"
                onClick={handleImport}
                className="px-3 py-1.5 rounded-lg bg-[#004be4] hover:bg-[#003ec2] text-white text-xs font-bold transition cursor-pointer shrink-0"
              >
                Import
              </button>
            </div>
            {importStatus && (
              <p
                className={`text-xs font-semibold ${
                  importStatus.type === "ok" ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {importStatus.text}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Subject Cards */}
      {sortedSubjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 py-8 px-4 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-300">
            Your schedule is empty
          </p>
          <p className="text-xs text-slate-400">
            Add your subjects above or click{" "}
            <button
              type="button"
              onClick={onLoadSample}
              className="text-[#ffba00] font-semibold underline underline-offset-2 cursor-pointer"
            >
              Load Sample Schedule
            </button>{" "}
            to preview an IT-31 week.
          </p>
        </div>
      ) : (
        <ul className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
          {sortedSubjects.map((subject) => {
            const palette = BLOCK_COLORS[subject.color];
            const isConflicting = conflictingIds.has(subject.id);
            const isEditing = editingId === subject.id;

            return (
              <li
                key={subject.id}
                className={`rounded-xl p-3 bg-[#090b10] border transition flex items-start justify-between gap-3 ${
                  isEditing
                    ? "border-[#ffba00] ring-1 ring-[#ffba00]/40"
                    : isConflicting
                    ? "border-[#ffba00]/70"
                    : "border-white/10 hover:border-white/20"
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-10 rounded-full shrink-0 mt-0.5"
                    style={{ backgroundColor: palette.bg }}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-white">
                        {subject.code}
                      </span>
                      <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-white/10 text-slate-200">
                        {subject.days.join("")}
                      </span>
                      {isConflicting && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#ffba00]/20 text-[#ffba00] border border-[#ffba00]/40">
                          OVERLAP
                        </span>
                      )}
                    </div>
                    {subject.title && (
                      <p className="text-xs text-slate-300 truncate mt-0.5">
                        {subject.title}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {formatTime12(subject.startTime)} –{" "}
                      {formatTime12(subject.endTime)}
                      {subject.room ? ` • ${subject.room}` : ""}
                      {subject.instructor ? ` • ${subject.instructor}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEdit(subject)}
                    aria-label={`Edit ${subject.code}`}
                    className="px-2 py-1 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(subject.id)}
                    aria-label={`Delete ${subject.code}`}
                    className="px-2 py-1 rounded-lg text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
