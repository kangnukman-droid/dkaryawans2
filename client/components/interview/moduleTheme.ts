import type { ComponentType } from "react";
import {
  BookOpen,
  Briefcase,
  Calculator,
  Coins,
  Compass,
  Laptop,
  Route,
  StickyNote,
  Users,
  Wallet,
} from "lucide-react";

export type InterviewModule = "salary" | "workplace" | "career";

type IconType = ComponentType<{ className?: string }>;

export interface ModuleTheme {
  /** Small caps label above the module title. */
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: IconType;
  /** Restrained decorative cues for the scene (icons only, aria-hidden). */
  props: IconType[];
}

export const MODULE_THEMES: Record<InterviewModule, ModuleTheme> = {
  salary: {
    eyebrow: "Salary Interview Experience",
    title: "Salary Check",
    subtitle: "Gaji & Kesejahteraan",
    icon: Coins,
    props: [Coins, Calculator, Wallet],
  },
  workplace: {
    eyebrow: "Workplace Interview Experience",
    title: "Workplace Check",
    subtitle: "Lingkungan Kerja",
    icon: Users,
    props: [Laptop, Users, StickyNote],
  },
  career: {
    eyebrow: "Career Interview Experience",
    title: "Career Check",
    subtitle: "Perjalanan Karier",
    icon: Briefcase,
    props: [BookOpen, Compass, Route],
  },
};
