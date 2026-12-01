import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import type {
  AssessmentRecord,
  ConsentRecord,
  EffectiveConsentMap,
  EmploymentProfile,
  SalaryReport,
  UserAccount,
} from "../shared/types.ts";
import type {
  WorkplaceAssessmentSession,
  WorkplaceAuditEntry,
  WorkplaceReport,
} from "../shared/workplaceTypes.ts";
import type {
  CareerAssessmentSession,
  CareerReport,
} from "../shared/careerTypes.ts";
import { createEmptyProfile } from "../shared/constants.ts";

export interface StoredUserRecord extends UserAccount {
  passwordHash: string | null;
}

export interface UserDataExportBundle {
  exportedAt: string;
  user: UserAccount;
  employmentProfile: EmploymentProfile;
  effectiveConsents: EffectiveConsentMap;
  consentHistory: ConsentRecord[];
  salaryAssessments: AssessmentRecord[];
  salaryReports: SalaryReport[];
  workplaceSessions: WorkplaceAssessmentSession[];
  workplaceReports: WorkplaceReport[];
  workplaceAuditLogs: WorkplaceAuditEntry[];
  careerSessions: CareerAssessmentSession[];
  careerReports: CareerReport[];
}

interface StoreData {
  users: StoredUserRecord[];
  profiles: Array<{ userId: string; profile: EmploymentProfile; updatedAt: string }>;
  assessments: AssessmentRecord[];
  reports: SalaryReport[];
  consents: ConsentRecord[];
  workplaceSessions: WorkplaceAssessmentSession[];
  workplaceReports: WorkplaceReport[];
  workplaceAuditLogs: WorkplaceAuditEntry[];
  careerSessions: CareerAssessmentSession[];
  careerReports: CareerReport[];
}

const DEFAULT_STORE: StoreData = {
  users: [],
  profiles: [],
  assessments: [],
  reports: [],
  consents: [],
  workplaceSessions: [],
  workplaceReports: [],
  workplaceAuditLogs: [],
  careerSessions: [],
  careerReports: [],
};

export interface PersistenceAdapter {
  readonly mode: "DEVELOPMENT_FILE_ADAPTER";
  readonly label: string;
  findUserByEmail(email: string): Promise<StoredUserRecord | null>;
  findUserById(userId: string): Promise<StoredUserRecord | null>;
  createUser(params: {
    email: string;
    displayName: string;
    passwordHash: string | null;
    isGuest: boolean;
  }): Promise<StoredUserRecord>;
  upgradeGuestUser(
    userId: string,
    params: { email: string; displayName: string; passwordHash: string }
  ): Promise<StoredUserRecord | null>;
  exportUserData(userId: string): Promise<UserDataExportBundle | null>;
  deleteUserAccountData(userId: string): Promise<boolean>;
  getProfile(userId: string): Promise<EmploymentProfile>;
  upsertProfile(userId: string, profile: EmploymentProfile): Promise<EmploymentProfile>;
  listAssessments(userId: string): Promise<AssessmentRecord[]>;
  getAssessmentForUser(assessmentId: string, userId: string): Promise<AssessmentRecord | null>;
  assessmentExists(assessmentId: string): Promise<boolean>;
  createAssessment(record: AssessmentRecord): Promise<AssessmentRecord>;
  updateAssessment(
    assessmentId: string,
    userId: string,
    patch: Partial<AssessmentRecord>
  ): Promise<AssessmentRecord | null>;
  deleteAssessment(assessmentId: string, userId: string): Promise<boolean>;
  saveReport(report: SalaryReport): Promise<SalaryReport>;
  listReportsForUser(assessmentId: string, userId: string): Promise<SalaryReport[]>;
  getNextReportVersion(assessmentId: string, userId: string): Promise<number>;
  listConsents(userId: string): Promise<ConsentRecord[]>;
  getEffectiveConsents(userId: string): Promise<EffectiveConsentMap>;
  saveConsent(consent: ConsentRecord): Promise<ConsentRecord>;

  // Workplace Check persistence (isolated from Salary Check)
  listWorkplaceSessions(userId: string): Promise<WorkplaceAssessmentSession[]>;
  workplaceSessionExists(sessionId: string): Promise<boolean>;
  getWorkplaceSessionForUser(
    sessionId: string,
    userId: string
  ): Promise<WorkplaceAssessmentSession | null>;
  createWorkplaceSession(
    session: WorkplaceAssessmentSession
  ): Promise<WorkplaceAssessmentSession>;
  updateWorkplaceSession(
    sessionId: string,
    userId: string,
    patch: Partial<WorkplaceAssessmentSession>
  ): Promise<WorkplaceAssessmentSession | null>;
  deleteWorkplaceSession(sessionId: string, userId: string): Promise<boolean>;
  findWorkplaceReportByIdempotency(
    assessmentId: string,
    userId: string,
    idempotencyKey: string
  ): Promise<WorkplaceReport | null>;
  getNextWorkplaceReportVersion(assessmentId: string, userId: string): Promise<number>;
  saveWorkplaceReport(report: WorkplaceReport): Promise<WorkplaceReport>;
  listWorkplaceReportsForUser(assessmentId: string, userId: string): Promise<WorkplaceReport[]>;
  appendWorkplaceAudit(entry: WorkplaceAuditEntry): Promise<void>;
  listWorkplaceAudits(assessmentId: string, userId: string): Promise<WorkplaceAuditEntry[]>;

  // Career Check persistence (isolated from Salary & Workplace)
  listCareerSessions(userId: string): Promise<CareerAssessmentSession[]>;
  careerSessionExists(sessionId: string): Promise<boolean>;
  getCareerSessionForUser(
    sessionId: string,
    userId: string
  ): Promise<CareerAssessmentSession | null>;
  createCareerSession(session: CareerAssessmentSession): Promise<CareerAssessmentSession>;
  updateCareerSession(
    sessionId: string,
    userId: string,
    patch: Partial<CareerAssessmentSession>
  ): Promise<CareerAssessmentSession | null>;
  deleteCareerSession(sessionId: string, userId: string): Promise<boolean>;
  findCareerReportByIdempotency(
    assessmentId: string,
    userId: string,
    idempotencyKey: string
  ): Promise<CareerReport | null>;
  getNextCareerReportVersion(assessmentId: string, userId: string): Promise<number>;
  saveCareerReport(report: CareerReport): Promise<CareerReport>;
  listCareerReportsForUser(assessmentId: string, userId: string): Promise<CareerReport[]>;
}

export function computeEffectiveConsentMap(records: ConsentRecord[]): EffectiveConsentMap {
  const effective: EffectiveConsentMap = {
    WORK_DATA_STORAGE: false,
    AI_INTERPRETATION: false,
    BENCHMARK_CONTRIBUTION: false,
  };
  // Sort ascending so latest record for each type wins
  const sorted = [...records].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const rec of sorted) {
    effective[rec.consentType] = Boolean(rec.granted);
  }
  return effective;
}

export class DevelopmentFileStorageAdapter implements PersistenceAdapter {
  readonly mode = "DEVELOPMENT_FILE_ADAPTER" as const;
  readonly label = "Development File Adapter (.data/dkaryawans-store.json)";
  private readonly filePath: string;
  private operationQueue: Promise<unknown> = Promise.resolve();

  constructor(filePath?: string) {
    this.filePath =
      filePath ?? (process.env.DATA_FILE_PATH
        ? path.resolve(process.cwd(), process.env.DATA_FILE_PATH)
        : path.resolve(process.cwd(), ".data", "dkaryawans-store.json"));
  }

  private runSerialized<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.operationQueue.then(fn, fn);
    this.operationQueue = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }

  private async readStore(): Promise<StoreData> {
    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      return {
        users: parsed.users ?? [],
        profiles: parsed.profiles ?? [],
        assessments: parsed.assessments ?? [],
        reports: parsed.reports ?? [],
        consents: parsed.consents ?? [],
        workplaceSessions: parsed.workplaceSessions ?? [],
        workplaceReports: parsed.workplaceReports ?? [],
        workplaceAuditLogs: parsed.workplaceAuditLogs ?? [],
        careerSessions: parsed.careerSessions ?? [],
        careerReports: parsed.careerReports ?? [],
      };
    } catch {
      return structuredClone(DEFAULT_STORE);
    }
  }

  private async writeStore(data: StoreData): Promise<void> {
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
    const tmpPath = `${this.filePath}.${crypto.randomUUID()}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), "utf8");
    await fs.rename(tmpPath, this.filePath);
  }

  async findUserByEmail(email: string): Promise<StoredUserRecord | null> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const norm = email.trim().toLowerCase();
      return store.users.find((u) => u.email.toLowerCase() === norm) ?? null;
    });
  }

  async findUserById(userId: string): Promise<StoredUserRecord | null> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      return store.users.find((u) => u.id === userId) ?? null;
    });
  }

  async createUser(params: {
    email: string;
    displayName: string;
    passwordHash: string | null;
    isGuest: boolean;
  }): Promise<StoredUserRecord> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const record: StoredUserRecord = {
        id: crypto.randomUUID(),
        email: params.email.trim().toLowerCase(),
        displayName: params.displayName.trim(),
        isGuest: params.isGuest,
        passwordHash: params.passwordHash,
        createdAt: new Date().toISOString(),
      };
      store.users.push(record);
      await this.writeStore(store);
      return record;
    });
  }

  async upgradeGuestUser(
    userId: string,
    params: { email: string; displayName: string; passwordHash: string }
  ): Promise<StoredUserRecord | null> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const idx = store.users.findIndex((u) => u.id === userId);
      if (idx < 0 || !store.users[idx].isGuest) return null;

      const updated: StoredUserRecord = {
        ...store.users[idx],
        email: params.email.trim().toLowerCase(),
        displayName: params.displayName.trim(),
        passwordHash: params.passwordHash,
        isGuest: false,
      };
      store.users[idx] = updated;
      await this.writeStore(store);
      return updated;
    });
  }

  async exportUserData(userId: string): Promise<UserDataExportBundle | null> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const foundUser = store.users.find((u) => u.id === userId);
      if (!foundUser) return null;

      const sanitizedUser: UserAccount = {
        id: foundUser.id,
        email: foundUser.email,
        displayName: foundUser.displayName,
        isGuest: foundUser.isGuest,
        createdAt: foundUser.createdAt,
      };

      const profileEntry = store.profiles.find((p) => p.userId === userId);
      const consentHistory = store.consents
        .filter((c) => c.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      return {
        exportedAt: new Date().toISOString(),
        user: sanitizedUser,
        employmentProfile: profileEntry ? profileEntry.profile : createEmptyProfile(),
        effectiveConsents: computeEffectiveConsentMap(consentHistory),
        consentHistory,
        salaryAssessments: store.assessments.filter((a) => a.userId === userId),
        salaryReports: store.reports.filter((r) => r.userId === userId),
        workplaceSessions: store.workplaceSessions.filter((w) => w.userId === userId),
        workplaceReports: store.workplaceReports.filter((r) => r.userId === userId),
        workplaceAuditLogs: store.workplaceAuditLogs.filter((l) => l.userId === userId),
        careerSessions: store.careerSessions.filter((c) => c.userId === userId),
        careerReports: store.careerReports.filter((r) => r.userId === userId),
      };
    });
  }

  async deleteUserAccountData(userId: string): Promise<boolean> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const exists = store.users.some((u) => u.id === userId);
      if (!exists) return false;

      store.users = store.users.filter((u) => u.id !== userId);
      store.profiles = store.profiles.filter((p) => p.userId !== userId);
      store.assessments = store.assessments.filter((a) => a.userId !== userId);
      store.reports = store.reports.filter((r) => r.userId !== userId);
      store.consents = store.consents.filter((c) => c.userId !== userId);
      store.workplaceSessions = store.workplaceSessions.filter((w) => w.userId !== userId);
      store.workplaceReports = store.workplaceReports.filter((r) => r.userId !== userId);
      store.workplaceAuditLogs = store.workplaceAuditLogs.filter((l) => l.userId !== userId);
      store.careerSessions = store.careerSessions.filter((c) => c.userId !== userId);
      store.careerReports = store.careerReports.filter((r) => r.userId !== userId);

      await this.writeStore(store);
      return true;
    });
  }

  async getProfile(userId: string): Promise<EmploymentProfile> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const found = store.profiles.find((p) => p.userId === userId);
      return found ? found.profile : createEmptyProfile();
    });
  }

  async upsertProfile(userId: string, profile: EmploymentProfile): Promise<EmploymentProfile> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const idx = store.profiles.findIndex((p) => p.userId === userId);
      const entry = { userId, profile, updatedAt: new Date().toISOString() };
      if (idx >= 0) {
        store.profiles[idx] = entry;
      } else {
        store.profiles.push(entry);
      }
      await this.writeStore(store);
      return profile;
    });
  }

  async listAssessments(userId: string): Promise<AssessmentRecord[]> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      return store.assessments
        .filter((a) => a.userId === userId)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    });
  }

  async assessmentExists(assessmentId: string): Promise<boolean> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      return store.assessments.some((a) => a.id === assessmentId);
    });
  }

  async getAssessmentForUser(
    assessmentId: string,
    userId: string
  ): Promise<AssessmentRecord | null> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const found = store.assessments.find((a) => a.id === assessmentId);
      if (!found || found.userId !== userId) return null;
      return found;
    });
  }

  async createAssessment(record: AssessmentRecord): Promise<AssessmentRecord> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      store.assessments.push(record);
      await this.writeStore(store);
      return record;
    });
  }

  async updateAssessment(
    assessmentId: string,
    userId: string,
    patch: Partial<AssessmentRecord>
  ): Promise<AssessmentRecord | null> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const idx = store.assessments.findIndex(
        (a) => a.id === assessmentId && a.userId === userId
      );
      if (idx < 0) return null;
      const updated: AssessmentRecord = {
        ...store.assessments[idx],
        ...patch,
        id: store.assessments[idx].id,
        userId: store.assessments[idx].userId,
        updatedAt: new Date().toISOString(),
      };
      store.assessments[idx] = updated;
      await this.writeStore(store);
      return updated;
    });
  }

  async deleteAssessment(assessmentId: string, userId: string): Promise<boolean> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const existsOwned = store.assessments.some(
        (a) => a.id === assessmentId && a.userId === userId
      );
      if (!existsOwned) return false;
      store.assessments = store.assessments.filter(
        (a) => !(a.id === assessmentId && a.userId === userId)
      );
      store.reports = store.reports.filter(
        (r) => !(r.assessmentId === assessmentId && r.userId === userId)
      );
      await this.writeStore(store);
      return true;
    });
  }

  async getNextReportVersion(assessmentId: string, userId: string): Promise<number> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const versions = store.reports
        .filter((r) => r.assessmentId === assessmentId && r.userId === userId)
        .map((r) => r.reportVersion);
      return versions.length === 0 ? 1 : Math.max(...versions) + 1;
    });
  }

  async saveReport(report: SalaryReport): Promise<SalaryReport> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      store.reports.push(report);
      await this.writeStore(store);
      return report;
    });
  }

  async listReportsForUser(assessmentId: string, userId: string): Promise<SalaryReport[]> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      return store.reports
        .filter((r) => r.assessmentId === assessmentId && r.userId === userId)
        .sort((a, b) => b.reportVersion - a.reportVersion);
    });
  }

  async listConsents(userId: string): Promise<ConsentRecord[]> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      return store.consents
        .filter((c) => c.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    });
  }

  async getEffectiveConsents(userId: string): Promise<EffectiveConsentMap> {
    const history = await this.listConsents(userId);
    return computeEffectiveConsentMap(history);
  }

  async saveConsent(consent: ConsentRecord): Promise<ConsentRecord> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      store.consents.push(consent);
      await this.writeStore(store);
      return consent;
    });
  }

  // Workplace Check Persistence
  async listWorkplaceSessions(userId: string): Promise<WorkplaceAssessmentSession[]> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      return store.workplaceSessions
        .filter((s) => s.userId === userId)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    });
  }

  async workplaceSessionExists(sessionId: string): Promise<boolean> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      return store.workplaceSessions.some((s) => s.id === sessionId);
    });
  }

  async getWorkplaceSessionForUser(
    sessionId: string,
    userId: string
  ): Promise<WorkplaceAssessmentSession | null> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const found = store.workplaceSessions.find((s) => s.id === sessionId);
      if (!found || found.userId !== userId) return null;
      return found;
    });
  }

  async createWorkplaceSession(
    session: WorkplaceAssessmentSession
  ): Promise<WorkplaceAssessmentSession> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      store.workplaceSessions.push(session);
      await this.writeStore(store);
      return session;
    });
  }

  async updateWorkplaceSession(
    sessionId: string,
    userId: string,
    patch: Partial<WorkplaceAssessmentSession>
  ): Promise<WorkplaceAssessmentSession | null> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const idx = store.workplaceSessions.findIndex(
        (s) => s.id === sessionId && s.userId === userId
      );
      if (idx < 0) return null;
      const updated: WorkplaceAssessmentSession = {
        ...store.workplaceSessions[idx],
        ...patch,
        id: store.workplaceSessions[idx].id,
        userId: store.workplaceSessions[idx].userId,
        updatedAt: new Date().toISOString(),
      };
      store.workplaceSessions[idx] = updated;
      await this.writeStore(store);
      return updated;
    });
  }

  async deleteWorkplaceSession(sessionId: string, userId: string): Promise<boolean> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const existsOwned = store.workplaceSessions.some(
        (s) => s.id === sessionId && s.userId === userId
      );
      if (!existsOwned) return false;
      store.workplaceSessions = store.workplaceSessions.filter(
        (s) => !(s.id === sessionId && s.userId === userId)
      );
      store.workplaceReports = store.workplaceReports.filter(
        (r) => !(r.assessmentId === sessionId && r.userId === userId)
      );
      store.workplaceAuditLogs = store.workplaceAuditLogs.filter(
        (l) => !(l.assessmentId === sessionId && l.userId === userId)
      );
      await this.writeStore(store);
      return true;
    });
  }

  async findWorkplaceReportByIdempotency(
    assessmentId: string,
    userId: string,
    idempotencyKey: string
  ): Promise<WorkplaceReport | null> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      return (
        store.workplaceReports.find(
          (r) =>
            r.assessmentId === assessmentId &&
            r.userId === userId &&
            r.idempotencyKey === idempotencyKey
        ) ?? null
      );
    });
  }

  async getNextWorkplaceReportVersion(
    assessmentId: string,
    userId: string
  ): Promise<number> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const versions = store.workplaceReports
        .filter((r) => r.assessmentId === assessmentId && r.userId === userId)
        .map((r) => r.reportVersion);
      return versions.length === 0 ? 1 : Math.max(...versions) + 1;
    });
  }

  async saveWorkplaceReport(report: WorkplaceReport): Promise<WorkplaceReport> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      store.workplaceReports.push(report);
      await this.writeStore(store);
      return report;
    });
  }

  async listWorkplaceReportsForUser(
    assessmentId: string,
    userId: string
  ): Promise<WorkplaceReport[]> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      return store.workplaceReports
        .filter((r) => r.assessmentId === assessmentId && r.userId === userId)
        .sort((a, b) => b.reportVersion - a.reportVersion);
    });
  }

  async appendWorkplaceAudit(entry: WorkplaceAuditEntry): Promise<void> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      store.workplaceAuditLogs.push(entry);
      await this.writeStore(store);
    });
  }

  async listWorkplaceAudits(
    assessmentId: string,
    userId: string
  ): Promise<WorkplaceAuditEntry[]> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      return store.workplaceAuditLogs
        .filter((l) => l.assessmentId === assessmentId && l.userId === userId)
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    });
  }

  // Career Check Persistence
  async listCareerSessions(userId: string): Promise<CareerAssessmentSession[]> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      return store.careerSessions
        .filter((s) => s.userId === userId)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    });
  }

  async careerSessionExists(sessionId: string): Promise<boolean> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      return store.careerSessions.some((s) => s.id === sessionId);
    });
  }

  async getCareerSessionForUser(
    sessionId: string,
    userId: string
  ): Promise<CareerAssessmentSession | null> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const found = store.careerSessions.find((s) => s.id === sessionId);
      if (!found || found.userId !== userId) return null;
      return found;
    });
  }

  async createCareerSession(
    session: CareerAssessmentSession
  ): Promise<CareerAssessmentSession> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      store.careerSessions.push(session);
      await this.writeStore(store);
      return session;
    });
  }

  async updateCareerSession(
    sessionId: string,
    userId: string,
    patch: Partial<CareerAssessmentSession>
  ): Promise<CareerAssessmentSession | null> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const idx = store.careerSessions.findIndex(
        (s) => s.id === sessionId && s.userId === userId
      );
      if (idx < 0) return null;
      const updated: CareerAssessmentSession = {
        ...store.careerSessions[idx],
        ...patch,
        id: store.careerSessions[idx].id,
        userId: store.careerSessions[idx].userId,
        updatedAt: new Date().toISOString(),
      };
      store.careerSessions[idx] = updated;
      await this.writeStore(store);
      return updated;
    });
  }

  async deleteCareerSession(sessionId: string, userId: string): Promise<boolean> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const existsOwned = store.careerSessions.some(
        (s) => s.id === sessionId && s.userId === userId
      );
      if (!existsOwned) return false;
      store.careerSessions = store.careerSessions.filter(
        (s) => !(s.id === sessionId && s.userId === userId)
      );
      store.careerReports = store.careerReports.filter(
        (r) => !(r.assessmentId === sessionId && r.userId === userId)
      );
      await this.writeStore(store);
      return true;
    });
  }

  async findCareerReportByIdempotency(
    assessmentId: string,
    userId: string,
    idempotencyKey: string
  ): Promise<CareerReport | null> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      return (
        store.careerReports.find(
          (r) =>
            r.assessmentId === assessmentId &&
            r.userId === userId &&
            r.idempotencyKey === idempotencyKey
        ) ?? null
      );
    });
  }

  async getNextCareerReportVersion(assessmentId: string, userId: string): Promise<number> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      const versions = store.careerReports
        .filter((r) => r.assessmentId === assessmentId && r.userId === userId)
        .map((r) => r.reportVersion);
      return versions.length === 0 ? 1 : Math.max(...versions) + 1;
    });
  }

  async saveCareerReport(report: CareerReport): Promise<CareerReport> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      store.careerReports.push(report);
      await this.writeStore(store);
      return report;
    });
  }

  async listCareerReportsForUser(assessmentId: string, userId: string): Promise<CareerReport[]> {
    return this.runSerialized(async () => {
      const store = await this.readStore();
      return store.careerReports
        .filter((r) => r.assessmentId === assessmentId && r.userId === userId)
        .sort((a, b) => b.reportVersion - a.reportVersion);
    });
  }
}
