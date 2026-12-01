import React from "react";
import type { AppRoute } from "./TopBarAndNav.tsx";

const STEPS: Array<{ route: AppRoute; num: string; label: string }> = [
  { route: "WIZARD_PROFILE", num: "01", label: "Profil Kerja" },
  { route: "WIZARD_COMPENSATION", num: "02", label: "Kompensasi" },
  { route: "WIZARD_REFERENCES", num: "03", label: "Referensi" },
  { route: "WIZARD_REVIEW", num: "04", label: "Tinjau Data" },
];

export function WizardProgressBar({
  currentRoute,
  onStepSelect,
  savingState,
}: {
  currentRoute: AppRoute;
  onStepSelect: (route: AppRoute) => void;
  savingState: "IDLE" | "SAVING" | "SAVED" | "ERROR";
}) {
  const currentIdx = STEPS.findIndex((s) => s.route === currentRoute);

  return (
    <div className="mb-8 space-y-3">
      <div className="flex items-center justify-between gap-4 text-xs text-slate-500">
        <span>Salary Check · Langkah {currentIdx + 1} dari {STEPS.length}</span>
        <span>
          {savingState === "SAVING"
            ? "Menyimpan draf..."
            : savingState === "SAVED"
              ? "Draf tersimpan"
              : savingState === "ERROR"
                ? "Gagal menyimpan otomatis"
                : "Siap diisi"}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {STEPS.map((step, idx) => {
          const active = idx === currentIdx;
          const past = idx < currentIdx;
          return (
            <button
              key={step.route}
              type="button"
              onClick={() => onStepSelect(step.route)}
              className={`min-h-[44px] rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                active
                  ? "border-blue-600 bg-blue-50/70 text-blue-900"
                  : past
                    ? "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                    : "border-slate-200 bg-slate-50 text-slate-500 hover:bg-white"
              }`}
            >
              <div className="font-mono text-[11px] font-medium opacity-75">{step.num}</div>
              <div className="text-xs font-semibold truncate">{step.label}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
