import React from "react";
import {
  Briefcase,
  ClipboardList,
  Coins,
  FileBarChart2,
  FileText,
  Home,
  ShieldCheck,
  Users,
} from "lucide-react";
import { SkLogo } from "./brand/SkLogo.tsx";
import { Wordmark } from "./brand/Wordmark.tsx";

export type AppRoute =
  | "SPLASH"
  | "WELCOME"
  | "DASHBOARD"
  | "INTRO"
  | "WIZARD_PROFILE"
  | "WIZARD_COMPENSATION"
  | "WIZARD_REFERENCES"
  | "WIZARD_REVIEW"
  | "PROCESSING"
  | "RESULT"
  | "WORKPLACE_FLOW"
  | "CAREER_FLOW"
  | "MY_WORK_LIFE_REPORT"
  | "HISTORY"
  | "PRIVACY";

export type ModuleNavTarget = "SALARY" | "WORKPLACE" | "CAREER";

interface NavItem {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  onSelect: () => void;
}

const SALARY_ROUTES: AppRoute[] = [
  "INTRO",
  "WIZARD_PROFILE",
  "WIZARD_COMPENSATION",
  "WIZARD_REFERENCES",
  "WIZARD_REVIEW",
  "PROCESSING",
  "RESULT",
];

function buildPrimaryNav(
  currentRoute: AppRoute,
  onNavigate: (route: AppRoute) => void,
  onNavigateModule: (target: ModuleNavTarget) => void,
  onOpenMyWorkLifeReport: () => void
): NavItem[] {
  return [
    {
      key: "home",
      label: "Beranda",
      icon: Home,
      active: currentRoute === "WELCOME",
      onSelect: () => onNavigate("WELCOME"),
    },
    {
      key: "salary",
      label: "Salary Check",
      icon: Coins,
      active: SALARY_ROUTES.includes(currentRoute),
      onSelect: () => onNavigateModule("SALARY"),
    },
    {
      key: "workplace",
      label: "Workplace Check",
      icon: Users,
      active: currentRoute === "WORKPLACE_FLOW",
      onSelect: () => onNavigateModule("WORKPLACE"),
    },
    {
      key: "career",
      label: "Career Check",
      icon: Briefcase,
      active: currentRoute === "CAREER_FLOW",
      onSelect: () => onNavigateModule("CAREER"),
    },
    {
      key: "report",
      label: "My Work Life Report",
      icon: FileText,
      active: currentRoute === "MY_WORK_LIFE_REPORT",
      onSelect: onOpenMyWorkLifeReport,
    },
  ];
}

interface ShellNavProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onNavigateModule: (target: ModuleNavTarget) => void;
  onOpenMyWorkLifeReport: () => void;
}

/** Desktop (lg+) fixed left sidebar: wordmark lockup, primary modules, secondary links, official SK logo. */
export function AppSidebar({
  currentRoute,
  onNavigate,
  onNavigateModule,
  onOpenMyWorkLifeReport,
}: ShellNavProps) {
  const primary = buildPrimaryNav(currentRoute, onNavigate, onNavigateModule, onOpenMyWorkLifeReport);
  const secondary: Array<{ route: AppRoute; label: string; icon: NavItem["icon"] }> = [
    { route: "DASHBOARD", label: "Dashboard", icon: FileBarChart2 },
    { route: "HISTORY", label: "Riwayat", icon: ClipboardList },
    { route: "PRIVACY", label: "Privasi", icon: ShieldCheck },
  ];

  return (
    <aside className="shell-sidebar fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col border-r border-[#e8b84f]/20 px-4 py-6 lg:flex">
      <button
        type="button"
        onClick={() => onNavigate("WELCOME")}
        aria-label="D'karyawans by Sekolah Kehidupan — ke Beranda"
        className="mb-8 self-start rounded-lg px-2 cursor-pointer"
      >
        <Wordmark size="md" />
      </button>

      <nav aria-label="Navigasi utama" className="space-y-1.5">
        {primary.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={item.onSelect}
              aria-current={item.active ? "page" : undefined}
              className={`flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-semibold transition-colors cursor-pointer ${
                item.active
                  ? "gold-pill shadow-[0_8px_20px_-10px_rgba(232,184,79,0.9)]"
                  : "text-[#fff7ec] hover:bg-[#1a3560]"
              }`}
            >
              <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
              <span className="leading-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <nav aria-label="Navigasi tambahan" className="mt-6 space-y-0.5 border-t border-[#e8b84f]/15 pt-4">
        {secondary.map((item) => {
          const Icon = item.icon;
          const active = currentRoute === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => onNavigate(item.route)}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-[13px] font-medium cursor-pointer ${
                active ? "bg-[#1a3560] text-[#f3c96b]" : "text-[#e8ded0] hover:bg-[#10264b]"
              }`}
            >
              <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto pt-6">
        <SkLogo className="w-full" />
      </div>
    </aside>
  );
}

/** Tablet / mobile (<lg) compact top bar. */
export function MobileHeader({
  onNavigate,
  currentRoute,
}: {
  onNavigate: (route: AppRoute) => void;
  currentRoute: AppRoute;
}) {
  const links: Array<{ route: AppRoute; label: string }> = [
    { route: "DASHBOARD", label: "Dashboard" },
    { route: "HISTORY", label: "Riwayat" },
    { route: "PRIVACY", label: "Privasi" },
  ];
  return (
    <header className="sticky top-0 z-30 border-b border-[#e8b84f]/25 bg-[#07152f] lg:hidden">
      <div className="flex min-h-[56px] items-center justify-between gap-3 px-4">
        <button
          type="button"
          onClick={() => onNavigate("WELCOME")}
          aria-label="D'karyawans by Sekolah Kehidupan — ke Beranda"
          className="rounded-lg py-1 cursor-pointer"
        >
          <Wordmark size="sm" showLockup={false} />
        </button>
        <div className="flex items-center gap-1">
          <nav aria-label="Navigasi tambahan" className="hidden sm:flex items-center gap-1">
            {links.map((l) => (
              <button
                key={l.route}
                type="button"
                onClick={() => onNavigate(l.route)}
                aria-current={currentRoute === l.route ? "page" : undefined}
                className={`min-h-[40px] rounded-lg px-3 text-xs font-medium cursor-pointer ${
                  currentRoute === l.route ? "text-[#f3c96b]" : "text-[#e8ded0] hover:bg-[#1a3560]"
                }`}
              >
                {l.label}
              </button>
            ))}
          </nav>
        </div>
      </div>
    </header>
  );
}

/** Mobile/tablet bottom tab bar mirroring the sidebar's five primary destinations. */
export function MobileBottomNav({
  currentRoute,
  onNavigate,
  onNavigateModule,
  onOpenMyWorkLifeReport,
}: {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onNavigateModule: (target: ModuleNavTarget) => void;
  onOpenMyWorkLifeReport: () => void;
}) {
  const tabs = buildPrimaryNav(currentRoute, onNavigate, onNavigateModule, onOpenMyWorkLifeReport);
  const shortLabel: Record<string, string> = {
    home: "Beranda",
    salary: "Salary",
    workplace: "Workplace",
    career: "Career",
    report: "Laporan",
  };

  return (
    <nav
      aria-label="Navigasi seluler"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#e8b84f]/25 bg-[#07152f]/98 backdrop-blur-md lg:hidden"
    >
      <div className="grid h-16 grid-cols-5 items-center px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={tab.onSelect}
              aria-current={tab.active ? "page" : undefined}
              aria-label={tab.label}
              className={`mx-0.5 flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
                tab.active ? "bg-[#e8b84f] text-[#07152f]" : "text-[#e8ded0] hover:bg-[#1a3560]"
              }`}
            >
              <Icon aria-hidden="true" className="h-5 w-5" />
              <span className="whitespace-nowrap">{shortLabel[tab.key]}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
