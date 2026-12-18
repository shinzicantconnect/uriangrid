"use client";

import React, { useMemo, useState } from "react";
import {
  BlockColorId,
  DAYS_ORDER,
  DAY_LABELS,
  DayCode,
  Subject,
} from "@/src/types/schedule";
import { BLOCK_COLOR_LIST } from "@/src/utils/themes";
import {
  findCandidateConflicts,
  formatTime12,
  timeToMinutes,
  to12HourParts,
  to24Hour,
} from "@/src/utils/time";

interface ScheduleFormProps {
  existingSubjects: Subject[];
  editingSubject: Subject | null;
  onSave: (data: Omit<Subject, "id">, editingId?: string) => void;
  onCancelEdit: () => void;
}

const HOURS_12 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTES_STEP = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

interface Time12State {
  hour12: number;
  minute: number;
  period: "AM" | "PM";
}

function Time12Picker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Time12State;
  onChange: (next: Time12State) => void;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
        {label}
      </label>
      <div className="grid grid-cols-3 gap-1.5">
        <select
          aria-label={`${label} hour`}
          value={value.hour12}
          onChange={(e) => onChange({ ...value, hour12: Number(e.target.value) })}
          className="rounded-lg bg-[#090b10] border border-white/15 px-2 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#ffba00]"
        >
          {HOURS_12.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>

        <select
          aria-label={`${label} minute`}
          value={value.minute}
          onChange={(e) => onChange({ ...value, minute: Number(e.target.value) })}
          className="rounded-lg bg-[#090b10] border border-white/15 px-2 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#ffba00]"
        >
          {MINUTES_STEP.map((m) => (
            <option key={m} value={m}>
              :{String(m).padStart(2, "0")}
            </option>
          ))}
        </select>

        <div className="grid grid-cols-2 rounded-lg bg-[#090b10] border border-white/15 p-0.5">
          {(["AM", "PM"] as const).map((p) => {
            const active = value.period === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => onChange({ ...value, period: p })}
                className={`rounded-md py-1.5 text-xs font-bold transition cursor-pointer ${
                  active
                    ? "bg-[#ffba00] text-[#090b10]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function ScheduleForm({
  existingSubjects,
  editingSubject,
  onSave,
  onCancelEdit,
}: ScheduleFormProps) {
  const [code, setCode] = useState(editingSubject?.code ?? "");
  const [title, setTitle] = useState(editingSubject?.title ?? "");
  const [days, setDays] = useState<DayCode[]>(
    editingSubject?.days ?? ["M", "W", "F"]
  );
  const [start12, setStart12] = useState<Time12State>(() =>
    editingSubject
      ? to12HourParts(editingSubject.startTime)
      : { hour12: 8, minute: 0, period: "AM" }
  );
  const [end12, setEnd12] = useState<Time12State>(() =>
    editingSubject
      ? to12HourParts(editingSubject.endTime)
      : { hour12: 9, minute: 0, period: "AM" }
  );
  const [room, setRoom] = useState(editingSubject?.room ?? "");
  const [instructor, setInstructor] = useState(
    editingSubject?.instructor ?? ""
  );
  const [color, setColor] = useState<BlockColorId>(
    editingSubject?.color ?? "royal"
  );
  const [error, setError] = useState<string | null>(null);

  const startTime24 = to24Hour(start12.hour12, start12.minute, start12.period);
  const endTime24 = to24Hour(end12.hour12, end12.minute, end12.period);
  const isTimeInvalid = timeToMinutes(endTime24) <= timeToMinutes(startTime24);

  const liveConflicts = useMemo(() => {
    return findCandidateConflicts(
      {
        id: editingSubject?.id,
        code: code || "New Subject",
        title,
        days,
        startTime: startTime24,
        endTime: endTime24,
        room,
        instructor,
        color,
      },
      existingSubjects
    );
  }, [
    editingSubject?.id,
    code,
    title,
    days,
    startTime24,
    endTime24,
    room,
    instructor,
    color,
    existingSubjects,
  ]);

  const toggleDay = (day: DayCode) => {
    setDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError("Subject Code is required (e.g., IT 311).");
      return;
    }
    if (days.length === 0) {
      setError("Select at least one class day.");
      return;
    }
    if (isTimeInvalid) {
      setError("End time must be after start time.");
      return;
    }

    onSave(
      {
        code: code.trim().toUpperCase(),
        title: title.trim(),
        days,
        startTime: startTime24,
        endTime: endTime24,
        room: room.trim(),
        instructor: instructor.trim() || undefined,
        color,
      },
      editingSubject?.id
    );

    if (!editingSubject) {
      setCode("");
      setTitle("");
      setRoom("");
      setInstructor("");
      setError(null);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl bg-[#10131b] border border-white/[0.08] p-4 sm:p-5 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-white tracking-tight">
          {editingSubject ? `Edit ${editingSubject.code}` : "Add Class Subject"}
        </h2>
        {editingSubject && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-xs font-medium text-slate-300 hover:text-white px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 transition cursor-pointer"
          >
            Cancel
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Subject Code *
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. N-31"
            className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#ffba00]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Room / Lab
          </label>
          <input
            type="text"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            placeholder="e.g. Computer Lab 2"
            className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#ffba00]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Subject Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Info Assurance & Security"
            className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#ffba00]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Instructor (Optional)
          </label>
          <input
            type="text"
            value={instructor}
            onChange={(e) => setInstructor(e.target.value)}
            placeholder="e.g. Engr. M. Santos"
            className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#ffba00]"
          />
        </div>
      </div>

      {/* Days checkboxes */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
          Class Days *
        </label>
        <div className="grid grid-cols-6 gap-1.5">
          {DAYS_ORDER.map((day) => {
            const active = days.includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                aria-pressed={active}
                title={DAY_LABELS[day]}
                className={`py-2 rounded-lg text-xs font-bold border transition focus:outline-none focus:ring-2 focus:ring-[#ffba00] ${active
                  ? "bg-[#004be4] border-[#3b82f6] text-white shadow-sm"
                  : "bg-[#090b10] border-white/15 text-slate-400 hover:text-white hover:border-white/30"
                  }`}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>

      {/* 12-Hour Time Pickers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Time12Picker label="Start Time" value={start12} onChange={setStart12} />
        <Time12Picker label="End Time" value={end12} onChange={setEnd12} />
      </div>

      {/* Early-AM / Midnight sanity hint */}
      {start12.period === "AM" && (start12.hour12 === 12 || start12.hour12 < 6) && (
        <div className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-xs text-slate-300 flex items-center justify-between gap-2">
          <span>
            Start time is{" "}
            <strong className="text-white">
              {start12.hour12}:{String(start12.minute).padStart(2, "0")} AM
            </strong>{" "}
            ({start12.hour12 === 12 ? "midnight" : "early morning"}). Did you mean PM?
          </span>
          <button
            type="button"
            onClick={() => setStart12((prev) => ({ ...prev, period: "PM" }))}
            className="shrink-0 px-2.5 py-1 rounded-md bg-[#ffba00] text-[#090b10] font-bold text-xs cursor-pointer hover:bg-[#e5a800] transition"
          >
            Switch to PM
          </button>
        </div>
      )}

      {/* Block Color Tag */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
          Block Color Tag
        </label>
        <div className="flex flex-wrap gap-2">
          {BLOCK_COLOR_LIST.map((opt) => {
            const selected = color === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setColor(opt.id)}
                title={opt.label}
                aria-label={opt.label}
                className={`w-7 h-7 rounded-full border-2 transition flex items-center justify-center ${selected
                  ? "border-[#ffba00] scale-110 ring-2 ring-[#ffba00]/40"
                  : "border-white/20 hover:scale-105"
                  }`}
                style={{ backgroundColor: opt.bg }}
              >
                {selected && (
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: opt.text }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Conflict Warning */}
      {liveConflicts.length > 0 && (
        <div
          role="alert"
          className="rounded-lg bg-[#ffba00]/10 border border-[#ffba00]/40 px-3 py-2 text-xs text-[#ffba00] flex items-start gap-2"
        >
          <svg
            className="w-4 h-4 shrink-0 mt-0.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <span>
            <strong className="font-semibold">Schedule overlap:</strong>{" "}
            {liveConflicts
              .map(
                (c) =>
                  `${c.subject.code} (${c.day} ${formatTime12(
                    c.subject.startTime,
                    true
                  )}–${formatTime12(c.subject.endTime, true)})`
              )
              .join(", ")}
          </span>
        </div>
      )}

      {error && (
        <p className="text-xs font-medium text-rose-400" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="w-full py-2.5 px-4 rounded-lg bg-[#004be4] hover:bg-[#1a5ff0] active:bg-[#003ec2] text-white font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-[#ffba00] transition cursor-pointer"
      >
        {editingSubject ? "Save Changes" : "Add Subject"}
      </button>
    </form>
  );
}
