import type {
  CareerLevel,
  CareerTrack,
  EmploymentProfile,
  EngineEnvelope,
  JobClassificationOutput,
  JobFamily,
} from "../../shared/types.ts";
import { createEnvelope } from "./utils.ts";

export const JOB_CLASSIFICATION_ENGINE_VERSION = "1.0.0";

const TITLE_FAMILY_KEYWORDS: Array<{ family: JobFamily; keywords: string[] }> = [
  { family: "ADMINISTRATION", keywords: ["admin", "administrasi", "sekretaris", "secretary", "clerk", "office support", "tata usaha"] },
  { family: "FINANCE_ACCOUNTING", keywords: ["finance", "keuangan", "accounting", "akuntan", "tax", "pajak", "audit", "payroll", "treasury"] },
  { family: "SALES", keywords: ["sales", "account executive", "business development", "bd ", "penjualan", "telemarketing"] },
  { family: "MARKETING", keywords: ["marketing", "pemasaran", "seo", "social media", "brand", "growth", "content", "digital marketing", "copywriter"] },
  { family: "CUSTOMER_SERVICE", keywords: ["customer service", "cs ", "customer support", "call center", "helpdesk", "client success", "customer success"] },
  { family: "HUMAN_RESOURCES", keywords: ["hr", "human resource", "sdm", "recruiter", "talent", "people", "hrd", "personalia"] },
  { family: "OPERATIONS", keywords: ["operations", "operasional", "logistics", "logistik", "warehouse", "gudang", "supply chain", "procurement", "purchasing"] },
  { family: "IT_TECHNOLOGY", keywords: ["software", "developer", "engineer", "programmer", "devops", "data", "qa", "it ", "sysadmin", "frontend", "backend", "fullstack", "product manager"] },
  { family: "DESIGN_CREATIVE", keywords: ["design", "desain", "ui/ux", "ux", "graphic", "grafis", "illustrator", "video editor", "creative"] },
  { family: "MANAGEMENT", keywords: ["general manager", "branch manager", "country manager", "chief", "director", "vp ", "head of"] },
];

export function runJobClassificationEngine(params: {
  assessmentId: string;
  profile: EmploymentProfile;
}): EngineEnvelope<JobClassificationOutput> {
  const { assessmentId, profile } = params;
  const warnings: string[] = [];
  const rationale: string[] = [];

  const rawTitle = (profile.jobTitle ?? "").trim();
  const titleLower = rawTitle.toLowerCase();

  // 1. Job family classification — unknown remains UNCLASSIFIED if no explicit selection and title is unrecognizable
  let jobFamily: JobFamily | "UNCLASSIFIED" = "UNCLASSIFIED";
  if (profile.jobFamily && profile.jobFamily !== "OTHER_NOT_SURE") {
    jobFamily = profile.jobFamily;
    rationale.push(`Rumpun pekerjaan diambil dari pilihan pengguna: ${profile.jobFamily}.`);
  } else if (rawTitle) {
    const matched = TITLE_FAMILY_KEYWORDS.find((entry) =>
      entry.keywords.some((kw) => titleLower.includes(kw))
    );
    if (matched) {
      jobFamily = matched.family;
      rationale.push(`Rumpun pekerjaan dikenali dari kata kunci jabatan "${rawTitle}".`);
    } else {
      warnings.push("Jabatan tidak dapat dipetakan otomatis ke rumpun baku; dibiarkan sebagai belum terklasifikasi.");
      rationale.push("Tidak memaksakan klasifikasi rumpun karena judul jabatan bersifat umum/tidak dikenal.");
    }
  } else {
    warnings.push("Jabatan dan rumpun belum diketahui; tetap berstatus belum terklasifikasi.");
    rationale.push("Jabatan kosong sehingga rumpun pekerjaan dibiarkan belum terklasifikasi.");
  }

  // 2. Responsibility tags
  const responsibilityTags: string[] = [];
  const resp = profile.responsibilities;
  if (resp && !resp.skipped) {
    if ((resp.directReports ?? 0) > 0) responsibilityTags.push("PEOPLE_SUPERVISION");
    if ((resp.teamSize ?? 0) >= 5) responsibilityTags.push("CROSS_TEAM_COORDINATION");
    if (resp.budgetResponsibility === true) responsibilityTags.push("BUDGET_OWNERSHIP");
    if (resp.projectOwnership === true) responsibilityTags.push("PROJECT_OWNERSHIP");
    if (resp.decisionMaking === "DEPARTMENT" || resp.decisionMaking === "STRATEGIC") {
      responsibilityTags.push("STRATEGIC_DECISION_MAKING");
    } else if (resp.decisionMaking === "TEAM_ADVISORY") {
      responsibilityTags.push("TEAM_ADVISORY");
    }
  }

  // 3. Career track & level — NEVER determined by tenure alone!
  let careerLevel: CareerLevel = "UNCLASSIFIED";
  let careerTrack: CareerTrack = "UNCLASSIFIED";

  const hasDirectReports = (resp?.directReports ?? 0) > 0;
  const isStrategicDecision =
    resp?.decisionMaking === "STRATEGIC" || resp?.decisionMaking === "DEPARTMENT";

  if (/\b(director|vp|vice president|head of|kepala divisi|chief|c-level)\b/.test(titleLower)) {
    careerLevel = "L7";
    careerTrack = "MANAGEMENT";
    rationale.push("Indikasi jabatan pimpinan eksekutif/divisi pada judul jabatan.");
  } else if (/\b(manager|manajer)\b/.test(titleLower)) {
    careerLevel = "L6";
    careerTrack = "MANAGEMENT";
    rationale.push("Indikasi jabatan manajerial pada judul jabatan.");
  } else if (/\b(lead|supervisor|spv|coordinator|koordinator|team lead|tech lead)\b/.test(titleLower)) {
    careerLevel = "L5";
    careerTrack = hasDirectReports ? "MANAGEMENT" : "IC";
    rationale.push("Indikasi peran Lead/Supervisor/Koordinator pada judul jabatan.");
  } else if (/\b(senior|sr\.?|principal|specialist|spesialis)\b/.test(titleLower)) {
    careerLevel = "L4";
    careerTrack = hasDirectReports ? "MANAGEMENT" : "IC";
    rationale.push("Indikasi lingkup Senior/Spesialis pada judul jabatan.");
  } else if (/\b(junior|jr\.?|associate)\b/.test(titleLower)) {
    careerLevel = "L2";
    careerTrack = "IC";
    rationale.push("Indikasi peran Junior/Associate pada judul jabatan.");
  } else if (/\b(intern|magang|trainee|fresh graduate|entry|pemula)\b/.test(titleLower)) {
    careerLevel = "L1";
    careerTrack = "IC";
    rationale.push("Indikasi peran Entry-level/Magang pada judul jabatan.");
  } else if (/\b(staff|staf|officer|analyst|analis|engineer|developer|executive|admin|administrasi|designer|desainer)\b/.test(titleLower)) {
    // Refine mid vs senior only via explicit responsibility scope, NEVER via tenure alone
    if (hasDirectReports && isStrategicDecision) {
      careerLevel = "L5";
      careerTrack = "MANAGEMENT";
      rationale.push("Lingkup kepemimpinan tim dan keputusan tingkat departemen mendukung level L5.");
    } else if (resp?.budgetResponsibility === true || resp?.projectOwnership === true || resp?.decisionMaking === "TEAM_ADVISORY") {
      careerLevel = "L3";
      careerTrack = hasDirectReports ? "MANAGEMENT" : "IC";
      rationale.push("Kepemilikan proyek/keputusan tim mengindikasikan kontributor tingkat menengah (L3).");
    } else {
      careerLevel = "L3";
      careerTrack = hasDirectReports ? "MANAGEMENT" : "IC";
      rationale.push("Judul jabatan operasional/profesional umum diklasifikasikan sementara di L3 (perlu verifikasi tanggung jawab).");
    }
  } else if (hasDirectReports) {
    careerTrack = "MANAGEMENT";
    careerLevel = isStrategicDecision ? "L6" : "L5";
    rationale.push("Adanya bawahan langsung mengindikasikan jalur manajemen.");
  } else {
    warnings.push("Level karier belum dapat ditentukan dari judul jabatan maupun tanggung jawab; lama kerja saja tidak digunakan untuk menentukan senioritas.");
    rationale.push("Lama pengalaman kerja tidak digunakan sendirian untuk menentukan level karier.");
  }

  let classificationConfidence: JobClassificationOutput["classificationConfidence"] = "UNCLASSIFIED";
  if (jobFamily !== "UNCLASSIFIED" && careerLevel !== "UNCLASSIFIED") {
    classificationConfidence =
      resp && !resp.skipped && resp.decisionMaking ? "HIGH" : "MEDIUM";
  } else if (jobFamily !== "UNCLASSIFIED" || careerLevel !== "UNCLASSIFIED") {
    classificationConfidence = "LOW";
  }

  return createEnvelope<JobClassificationOutput>({
    assessmentId,
    engine: "JobClassificationEngine",
    engineVersion: JOB_CLASSIFICATION_ENGINE_VERSION,
    status: warnings.length > 0 ? "WARNING" : "SUCCESS",
    inputForHash: profile,
    output: {
      jobFamily,
      standardizedTitle: rawTitle ? toTitleCase(rawTitle) : null,
      responsibilityTags,
      careerLevel,
      careerTrack,
      industry: profile.industry ?? null,
      classificationConfidence,
      rationale,
    },
    warnings,
  });
}

function toTitleCase(str: string): string {
  return str
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}
