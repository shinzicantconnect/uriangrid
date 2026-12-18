"use client";

import React, { useState } from "react";
import { Subject } from "@/src/types/schedule";
import { useScheduleStore } from "@/src/hooks/useScheduleStore";
import { Wordmark } from "@/src/components/Wordmark";
import { ScheduleForm } from "@/src/components/ScheduleForm";
import { SubjectList } from "@/src/components/SubjectList";
import { ThemeToolbar } from "@/src/components/ThemeToolbar";
import { WallpaperPreview } from "@/src/components/WallpaperPreview";
import { exportWallpaperPng } from "@/src/utils/canvasRenderer";

type MobileTab = "editor" | "customize" | "preview";

export default function HomePage() {
  const {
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
  } = useScheduleStore();

  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [mobileTab, setMobileTab] = useState<MobileTab>("editor");

  const handleSaveSubject = (data: Omit<Subject, "id">, editingId?: string) => {
    if (editingId) {
      updateSubject(editingId, data);
      setEditingSubject(null);
    } else {
      addSubject(data);
    }
  };

  const handleDeleteSubject = (id: string) => {
    deleteSubject(id);
    if (editingSubject?.id === id) {
      setEditingSubject(null);
    }
  };

  const handleClearAll = () => {
    clearAllSubjects();
    setEditingSubject(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090b10] text-white">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#090b10]/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Wordmark />

          <button
            type="button"
            onClick={() =>
              exportWallpaperPng(subjects, config, conflictingSubjectIds)
            }
            className="px-3.5 py-1.5 rounded-lg bg-[#004be4] hover:bg-[#ffba00] hover:text-[#090b10] text-white font-semibold text-xs sm:text-sm transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#ffba00]"
          >
            Export PNG
          </button>
        </div>

        {/* Mobile Tab Bar */}
        <div className="lg:hidden border-t border-white/10 px-4 py-2 grid grid-cols-3 gap-1.5 bg-[#0d111a]">
          {(
            [
              {
                id: "editor",
                label: isHydrated ? `Classes (${subjects.length})` : "Classes",
              },
              { id: "customize", label: "Theme & Size" },
              { id: "preview", label: "Preview" },
            ] as const
          ).map((tab) => {
            const active = mobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobileTab(tab.id)}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  active
                    ? "bg-[#004be4] text-white shadow-sm"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7">
        {!isHydrated ? (
          <div className="py-20 text-center text-sm text-slate-400">
            Loading your UrianGrid workspace...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left / Editor & Customization Column */}
            <div className="lg:col-span-6 xl:col-span-6 space-y-5">
              <div
                className={
                  mobileTab === "editor" ? "space-y-5" : "hidden lg:block lg:space-y-5"
                }
              >
                <ScheduleForm
                  key={editingSubject?.id ?? "new"}
                  existingSubjects={subjects}
                  editingSubject={editingSubject}
                  onSave={handleSaveSubject}
                  onCancelEdit={() => setEditingSubject(null)}
                />

                <SubjectList
                  subjects={subjects}
                  conflicts={conflicts}
                  conflictingIds={conflictingSubjectIds}
                  editingId={editingSubject?.id ?? null}
                  onEdit={(subj) => setEditingSubject(subj)}
                  onDelete={handleDeleteSubject}
                  onLoadSample={loadSampleSchedule}
                  onClearAll={handleClearAll}
                  onExportCode={exportScheduleCode}
                  onImportCode={importScheduleCode}
                />
              </div>

              <div
                className={
                  mobileTab === "customize" ? "block" : "hidden lg:block"
                }
              >
                <ThemeToolbar config={config} onChange={updateConfig} />
              </div>
            </div>

            {/* Right / Live Lockscreen Preview Column */}
            <div
              className={`lg:col-span-6 xl:col-span-6 lg:sticky lg:top-20 ${
                mobileTab === "preview" ? "block" : "hidden lg:block"
              }`}
            >
              <WallpaperPreview
                subjects={subjects}
                config={config}
                conflictingIds={conflictingSubjectIds}
              />
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 py-4 px-4 text-center text-xs text-slate-500">
        UrianGrid (<span className="text-slate-300 font-semibold">u-grid</span>) •
        Built for Father Saturnino Urios University (FSUU) students • 100%
        client-side
      </footer>
    </div>
  );
}
