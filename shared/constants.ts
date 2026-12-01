import type {
  AssessmentRecord,
  Basis,
  CareerLevel,
  CompensationInput,
  CompensationMetric,
  EmploymentProfile,
  EmploymentStatus,
  JobFamily,
  Period,
  ReliabilityLevel,
  SalaryPositionLabel,
  SourceGroup,
  SourceType,
  ValueStatus,
} from "./types.ts";

export const JOB_FAMILIES: Array<{ value: JobFamily; label: string }> = [
  { value: "ADMINISTRATION", label: "Administrasi" },
  { value: "FINANCE_ACCOUNTING", label: "Keuangan & Akuntansi" },
  { value: "SALES", label: "Penjualan (Sales)" },
  { value: "MARKETING", label: "Pemasaran (Marketing)" },
  { value: "CUSTOMER_SERVICE", label: "Layanan Pelanggan (Customer Service)" },
  { value: "HUMAN_RESOURCES", label: "Sumber Daya Manusia (HR)" },
  { value: "OPERATIONS", label: "Operasional & Logistik" },
  { value: "IT_TECHNOLOGY", label: "IT & Teknologi" },
  { value: "DESIGN_CREATIVE", label: "Desain & Kreatif" },
  { value: "MANAGEMENT", label: "Manajemen Umum" },
  { value: "OTHER_NOT_SURE", label: "Lainnya / Belum Yakin" },
];

export const INDUSTRIES: string[] = [
  "Teknologi & Perangkat Lunak",
  "Keuangan, Perbankan & Fintech",
  "Ritel & E-Commerce",
  "Manufaktur & Industri",
  "Logistik & Transportasi",
  "Kesehatan & Farmasi",
  "Pendidikan & Pelatihan",
  "Media, Kreatif & Agensi",
  "Konstruksi & Properti",
  "F&B & Perhotelan",
  "Energi & Pertambangan",
  "Konsultan & Layanan Profesional",
  "Lainnya",
];

export const EMPLOYMENT_STATUSES: Array<{ value: EmploymentStatus; label: string; hint: string }> = [
  { value: "PKWTT", label: "PKWTT (Karyawan Tetap)", hint: "Perjanjian kerja waktu tidak tertentu" },
  { value: "PKWT", label: "PKWT (Kontrak)", hint: "Perjanjian kerja waktu tertentu" },
  { value: "OUTSOURCING", label: "Outsourcing / Agensi", hint: "Kontrak melalui pihak ketiga/vendor" },
  { value: "FREELANCE", label: "Freelance / Proyek", hint: "Pekerja lepas berbasis proyek atau klien" },
  { value: "PART_TIME", label: "Part-Time", hint: "Jam kerja paruh waktu" },
  { value: "DAILY_WORKER", label: "Pekerja Harian", hint: "Dibayar harian atau per kehadiran" },
  { value: "PROBATION", label: "Masa Percobaan (Probation)", hint: "Catat perjanjian dasarnya jika tahu" },
  { value: "OTHER", label: "Lainnya", hint: "Model kerja lain" },
  { value: "NOT_SURE", label: "Belum Yakin", hint: "Tidak apa-apa jika belum pasti" },
];

export const BENEFIT_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "BPJS_KESEHATAN", label: "BPJS Kesehatan" },
  { value: "BPJS_KETENAGAKERJAAN", label: "BPJS Ketenagakerjaan" },
  { value: "ADDITIONAL_INSURANCE", label: "Asuransi Kesehatan Tambahan" },
  { value: "MEAL_ALLOWANCE", label: "Tunjangan Makan" },
  { value: "TRANSPORT_ALLOWANCE", label: "Tunjangan Transport" },
  { value: "COMMUNICATION_ALLOWANCE", label: "Tunjangan Komunikasi / Internet" },
  { value: "HOUSING_ALLOWANCE", label: "Tunjangan Tempat Tinggal" },
  { value: "BONUS", label: "Bonus Kinerja / Tahunan" },
  { value: "THR", label: "THR Keagamaan" },
  { value: "PAID_LEAVE", label: "Cuti Berbayar" },
  { value: "PENSION", label: "Dana Pensiun / DPLK" },
  { value: "OTHER", label: "Benefit Lainnya" },
];

export const FACILITY_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "LAPTOP_COMPUTER", label: "Laptop / Komputer Kerja" },
  { value: "PHONE", label: "HP / Perangkat Komunikasi" },
  { value: "INTERNET_DATA", label: "Paket Data / Internet" },
  { value: "WORK_TOOLS", label: "Alat Kerja Khusus" },
  { value: "OPERATIONAL_VEHICLE", label: "Kendaraan Operasional" },
  { value: "SHUTTLE", label: "Antar-Jemput / Shuttle" },
  { value: "ACCOMMODATION", label: "Mes / Akomodasi" },
  { value: "WORKSPACE", label: "Ruang Kerja / Coworking" },
  { value: "MEALS", label: "Makan di Kantor / Katering" },
  { value: "SAFETY_EQUIPMENT", label: "Alat Pelindung Diri (APD)" },
  { value: "OTHER", label: "Fasilitas Lainnya" },
];

export const PAYMENT_FREQUENCIES: Array<{ value: Period; label: string }> = [
  { value: "MONTHLY", label: "Bulanan" },
  { value: "WEEKLY", label: "Mingguan" },
  { value: "DAILY", label: "Harian" },
  { value: "HOURLY", label: "Per Jam" },
  { value: "PROJECT", label: "Per Proyek" },
  { value: "ANNUAL", label: "Tahunan" },
  { value: "OTHER", label: "Lainnya" },
];

export const BASIS_LABELS: Record<Basis, string> = {
  GROSS: "Gross (Sebelum Potongan/Pajak)",
  NET: "Net (Take-Home / Setelah Potongan)",
  UNKNOWN: "Belum Yakin (Gross/Net)",
};

export const VALUE_STATUS_LABELS: Record<ValueStatus, string> = {
  ACTUAL: "Aktual (Sudah Diterima)",
  ESTIMATED: "Estimasi",
  EXPECTED: "Ekspektasi / Dijanjikan",
  UNKNOWN: "Belum Tahu",
};

export const CAREER_LEVEL_LABELS: Record<CareerLevel, string> = {
  L1: "L1 · Entry Level",
  L2: "L2 · Junior",
  L3: "L3 · Mid-Level",
  L4: "L4 · Senior",
  L5: "L5 · Lead / Supervisor",
  L6: "L6 · Manager",
  L7: "L7 · Head / Director",
  UNCLASSIFIED: "Belum Terklasifikasi",
};

export const SOURCE_TYPE_TO_GROUP: Record<SourceType, SourceGroup> = {
  JOB_ADVERTISEMENT: "ADVERTISED_SALARY",
  ACTUAL_JOB_OFFER: "OFFERED_COMPENSATION",
  ACTUAL_EMPLOYEE_COMPENSATION: "ACTUAL_COMPENSATION",
  SALARY_SURVEY: "SURVEY_BENCHMARK",
  PERSONAL_KNOWLEDGE: "USER_REPORTED_REFERENCE",
  OTHER_UNKNOWN: "ECONOMIC_CONTEXT",
};

export const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  JOB_ADVERTISEMENT: "Iklan Lowongan Kerja",
  ACTUAL_JOB_OFFER: "Penawaran Kerja Aktual (Offering)",
  ACTUAL_EMPLOYEE_COMPENSATION: "Kompensasi Karyawan Aktual",
  SALARY_SURVEY: "Survei Gaji / Riset Terpublikasi",
  PERSONAL_KNOWLEDGE: "Pengetahuan Pribadi / Cerita Rekan",
  OTHER_UNKNOWN: "Konteks Ekonomi / Sumber Lain",
};

export const SOURCE_GROUP_LABELS: Record<SourceGroup, string> = {
  ACTUAL_COMPENSATION: "Kompensasi Karyawan Aktual",
  ADVERTISED_SALARY: "Gaji yang Diiklankan (Lowongan)",
  OFFERED_COMPENSATION: "Penawaran Kerja Aktual",
  SURVEY_BENCHMARK: "Survei Gaji Terpublikasi",
  USER_REPORTED_REFERENCE: "Referensi Pengetahuan Pribadi",
  ECONOMIC_CONTEXT: "Konteks Ekonomi / Makro",
};

export const METRIC_LABELS: Record<CompensationMetric, string> = {
  FIXED_CASH: "Fixed Cash (Gaji Pokok + Tunjangan Tetap)",
  REGULAR_CASH: "Regular Cash (Fixed Cash + Variabel Rutin)",
  ANNUAL_CASH: "Annual Cash (Aktual 12 Bulan Terakhir)",
  EFFECTIVE_HOURLY_INCOME: "Pendapatan Efektif per Jam",
};

export const POSITION_LABELS: Record<SalaryPositionLabel, string> = {
  ABOVE_REFERENCE: "Di Atas Referensi",
  WITHIN_REFERENCE_RANGE: "Dalam Rentang Referensi",
  BELOW_REFERENCE: "Di Bawah Referensi",
  NO_COMPARABLE_REFERENCE: "Belum Ada Referensi Pembanding yang Cocok",
};

export const RELIABILITY_LABELS: Record<ReliabilityLevel, string> = {
  DESCRIPTIVE_RESULT: "Hasil Deskriptif",
  QUALIFIED_COMPARISON: "Perbandingan Terkualifikasi",
  STRONGER_BENCHMARK_EVIDENCE: "Bukti Benchmark Lebih Kuat",
  INSUFFICIENT_EVIDENCE: "Bukti Belum Memadai",
};

export function createEmptyProfile(): EmploymentProfile {
  return {
    jobTitle: null,
    jobFamily: null,
    industry: null,
    city: null,
    province: null,
    experienceYears: null,
    experienceYearsStatus: "UNKNOWN",
    currentTenureMonths: null,
    currentTenureStatus: "UNKNOWN",
    employmentStatus: null,
    underlyingAgreement: null,
    responsibilities: {
      summary: null,
      teamSize: null,
      directReports: null,
      decisionMaking: null,
      budgetResponsibility: null,
      projectOwnership: null,
      skipped: false,
    },
    benefits: { status: "NOT_SURE", items: [], otherText: null },
    facilities: { status: "NOT_SURE", items: [], otherText: null },
  };
}

export function createEmptyCompensation(): CompensationInput {
  return {
    currency: "IDR",
    paymentFrequency: "MONTHLY",
    basis: "UNKNOWN",
    basicSalary: null,
    basicSalaryStatus: "ACTUAL",
    fixedAllowances: null,
    fixedAllowancesStatus: "UNKNOWN",
    variableItems: [],
    variableNotApplicable: false,
    annualPayments: [],
    annualNotApplicable: false,
    freelance: null,
    notes: null,
  };
}

export const SYNTHETIC_DEMO_DATA: {
  sampleNotice: string;
  title: string;
  profile: EmploymentProfile;
  compensation: CompensationInput;
  comparisonReferences: AssessmentRecord["comparisonReferences"];
} = {
  sampleNotice: "DATA DEMO SINTETIS — BUKAN BENCHMARK PASAR NYATA",
  title: "Demo Sintetis: Staff Administrasi (Bandung)",
  profile: {
    jobTitle: "Staff Administrasi",
    jobFamily: "ADMINISTRATION",
    industry: "Ritel & E-Commerce",
    city: "Bandung",
    province: "Jawa Barat",
    experienceYears: 4,
    experienceYearsStatus: "KNOWN",
    currentTenureMonths: 18,
    currentTenureStatus: "KNOWN",
    employmentStatus: "PKWT",
    underlyingAgreement: null,
    responsibilities: {
      summary: "Pengelolaan dokumen operasional, administrasi vendor, dan rekap absensi tim cabang.",
      teamSize: 8,
      directReports: 0,
      decisionMaking: "INDIVIDUAL",
      budgetResponsibility: false,
      projectOwnership: true,
      skipped: false,
    },
    benefits: {
      status: "SELECTED",
      items: ["BPJS_KESEHATAN", "BPJS_KETENAGAKERJAAN", "THR", "PAID_LEAVE"],
      otherText: null,
    },
    facilities: {
      status: "SELECTED",
      items: ["LAPTOP_COMPUTER", "WORKSPACE"],
      otherText: null,
    },
  },
  compensation: {
    currency: "IDR",
    paymentFrequency: "MONTHLY",
    basis: "GROSS",
    basicSalary: 7000000,
    basicSalaryStatus: "ACTUAL",
    fixedAllowances: 0,
    fixedAllowancesStatus: "ACTUAL",
    variableItems: [],
    variableNotApplicable: true,
    annualPayments: [
      {
        id: "demo-thr-1",
        category: "THR",
        label: "THR Lebaran",
        amount: null,
        valueStatus: "UNKNOWN",
      },
    ],
    annualNotApplicable: false,
    freelance: null,
    notes: "Contoh data sintetis untuk simulasi alur Salary Check.",
  },
  comparisonReferences: [
    {
      recordId: "demo-1",
      sourceType: "ACTUAL_EMPLOYEE_COMPENSATION",
      sourceGroup: "ACTUAL_COMPENSATION",
      jobTitle: "Admin Staff",
      jobFamily: "ADMINISTRATION",
      industry: "Ritel & E-Commerce",
      location: "Bandung",
      careerLevel: "L3",
      amount: 5500000,
      basis: "GROSS",
      period: "MONTHLY",
      metric: "FIXED_CASH",
      sourceDate: "2026-06",
      employerIdentifier: "Perusahaan Sintetis A",
    },
    {
      recordId: "demo-2",
      sourceType: "ACTUAL_EMPLOYEE_COMPENSATION",
      sourceGroup: "ACTUAL_COMPENSATION",
      jobTitle: "Administration Officer",
      jobFamily: "ADMINISTRATION",
      industry: "Ritel & E-Commerce",
      location: "Bandung",
      careerLevel: "L3",
      amount: 6000000,
      basis: "GROSS",
      period: "MONTHLY",
      metric: "FIXED_CASH",
      sourceDate: "2026-07",
      employerIdentifier: "Perusahaan Sintetis B",
    },
    {
      recordId: "demo-3",
      sourceType: "ACTUAL_EMPLOYEE_COMPENSATION",
      sourceGroup: "ACTUAL_COMPENSATION",
      jobTitle: "Staff Administrasi",
      jobFamily: "ADMINISTRATION",
      industry: "Ritel & E-Commerce",
      location: "Bandung",
      careerLevel: "L3",
      amount: 6500000,
      basis: "GROSS",
      period: "MONTHLY",
      metric: "FIXED_CASH",
      sourceDate: "2026-08",
      employerIdentifier: "Perusahaan Sintetis C",
    },
    {
      recordId: "demo-4",
      sourceType: "ACTUAL_EMPLOYEE_COMPENSATION",
      sourceGroup: "ACTUAL_COMPENSATION",
      jobTitle: "Senior Admin Staff",
      jobFamily: "ADMINISTRATION",
      industry: "Ritel & E-Commerce",
      location: "Bandung",
      careerLevel: "L3",
      amount: 7000000,
      basis: "GROSS",
      period: "MONTHLY",
      metric: "FIXED_CASH",
      sourceDate: "2026-09",
      employerIdentifier: "Perusahaan Sintetis D",
    },
    {
      recordId: "demo-5",
      sourceType: "ACTUAL_EMPLOYEE_COMPENSATION",
      sourceGroup: "ACTUAL_COMPENSATION",
      jobTitle: "Admin Coordinator",
      jobFamily: "ADMINISTRATION",
      industry: "Ritel & E-Commerce",
      location: "Jakarta",
      careerLevel: "L3",
      amount: 9000000,
      basis: "GROSS",
      period: "MONTHLY",
      metric: "FIXED_CASH",
      sourceDate: "2026-09",
      employerIdentifier: "Perusahaan Sintetis E",
    },
    {
      recordId: "demo-ad-1",
      sourceType: "JOB_ADVERTISEMENT",
      sourceGroup: "ADVERTISED_SALARY",
      jobTitle: "Staff Administrasi Operasional",
      jobFamily: "ADMINISTRATION",
      industry: "Ritel & E-Commerce",
      location: "Bandung",
      careerLevel: "L3",
      salaryMin: 6000000,
      salaryMax: 9000000,
      basis: "GROSS",
      period: "MONTHLY",
      metric: "FIXED_CASH",
      sourceDate: "2026-10",
      sourceName: "Portal Lowongan (Sintetis)",
    },
  ],
};
