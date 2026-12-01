import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import {
  assessmentUpdateSchema,
  authDeleteAccountSchema,
  authLoginSchema,
  authRegisterSchema,
  authUpgradeGuestSchema,
  consentSchema,
  employmentProfileSchema,
} from "../shared/schemas.ts";
import {
  SYNTHETIC_DEMO_DATA,
  createEmptyCompensation,
  createEmptyProfile,
} from "../shared/constants.ts";
import type {
  AssessmentRecord,
  ConsentRecord,
  SalaryReport,
} from "../shared/types.ts";
import {
  type AuthenticatedRequest,
  assertAuthConfig,
  hashPassword,
  isSessionSecretConfigured,
  requireAuth,
  revokeToken,
  signSessionToken,
  verifyPassword,
} from "./auth.ts";
import {
  DevelopmentFileStorageAdapter,
  type PersistenceAdapter,
} from "./storage.ts";
import {
  ORCHESTRATOR_VERSION,
  runSalaryIntelligenceOrchestrator,
} from "./engines/orchestrator.ts";
import { runInputEngine } from "./engines/inputEngine.ts";
import type { GeminiClientLike } from "./engines/interpretationEngine.ts";
import { WORKPLACE_QUESTIONNAIRE_VERSION } from "../shared/workplaceConstants.ts";
import {
  workplaceSessionUpdateSchema,
  workplaceSubmitSchema,
} from "../shared/workplaceSchemas.ts";
import type {
  WorkplaceAssessmentSession,
  WorkplaceReport,
  WorkplaceResponseItem,
} from "../shared/workplaceTypes.ts";
import {
  WORKPLACE_ORCHESTRATOR_VERSION,
  runWorkplaceOrchestrator,
} from "./workplace-engines/orchestrator.ts";
import { CAREER_QUESTIONNAIRE_VERSION, isArchivedCareerVersion } from "../shared/careerConstants.ts";
import { resolveCareerSessionUpdate } from "./career-engines/careerV14Session.ts";
import { runCareerV14Report } from "./career-engines/careerV14Orchestrator.ts";
import { CAREER_PROVISIONAL_CONFIG } from "../shared/careerProvisionalConfig.ts";
import {
  careerSessionUpdateSchema,
  careerSubmitSchema,
} from "../shared/careerSchemas.ts";
import type {
  CareerAssessmentSession,
  CareerQuestionSlotDef,
  CareerReport,
  CareerResponseItem,
  ExternalCareerEvidenceRecord,
} from "../shared/careerTypes.ts";
import {
  CAREER_ORCHESTRATOR_VERSION,
} from "./career-engines/careerOrchestrator.ts";
import { evaluateMyWorkLifeCompletion } from "../shared/myWorkLifeEvaluator.ts";

interface RateBucket {
  count: number;
  resetAt: number;
}

function createRateLimiter(maxRequests: number, windowMs: number, disabled?: boolean) {
  const buckets = new Map<string, RateBucket>();

  return (req: Request, res: Response, next: NextFunction): void => {
    if (disabled) {
      next();
      return;
    }
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || "unknown";
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (existing.count >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      res.status(429).json({
        error: "Terlalu banyak permintaan dalam waktu singkat. Silakan tunggu sebentar.",
      });
      return;
    }

    existing.count += 1;
    next();
  };
}

function parseAllowedOrigins(): Set<string> {
  const configured = (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (process.env.APP_URL?.trim()) {
    configured.push(process.env.APP_URL.trim());
  }

  if (process.env.NODE_ENV !== "production") {
    configured.push("http://localhost:3000", "http://127.0.0.1:3000");
  }

  return new Set(configured);
}

export function createApiApp(options?: {
  storage?: PersistenceAdapter;
  geminiClient?: GeminiClientLike | null;
  disableRateLimit?: boolean;
  rateLimitMaxAuth?: number;
  rateLimitMaxAi?: number;
  allowSourceZipEndpoint?: boolean;
  approvedQuestionsOverride?: CareerQuestionSlotDef[];
  /** Uji gerbang: paksa status persetujuan bank soal (default mengikuti CAREER_PROVISIONAL_CONFIG). */
  approvedQuestionBankOverride?: boolean;
  externalEvidenceOverride?: ExternalCareerEvidenceRecord[];
}) {
  assertAuthConfig();

  const app = express();
  const storage = options?.storage ?? new DevelopmentFileStorageAdapter();
  const allowedOrigins = parseAllowedOrigins();

  const authRateLimiter = createRateLimiter(
    options?.rateLimitMaxAuth ?? 60,
    60_000,
    options?.disableRateLimit
  );
  const aiRateLimiter = createRateLimiter(
    options?.rateLimitMaxAi ?? 40,
    60_000,
    options?.disableRateLimit
  );

  app.disable("x-powered-by");

  // Correlation ID + Baseline Security Headers + Strict CORS Allowlist
  app.use((req, res, next) => {
    const incomingId = req.headers["x-request-id"];
    const requestId =
      typeof incomingId === "string" && /^[a-zA-Z0-9_-]{8,64}$/.test(incomingId)
        ? incomingId
        : crypto.randomUUID();
    res.setHeader("X-Request-Id", requestId);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");

    if (req.path.startsWith("/api")) {
      res.setHeader("Cache-Control", "no-store");
    }

    const origin = req.headers.origin;
    if (origin) {
      if (allowedOrigins.has(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Vary", "Origin");
        res.setHeader(
          "Access-Control-Allow-Headers",
          "Content-Type, Authorization, X-Request-Id"
        );
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
      } else if (req.method === "OPTIONS" && req.path.startsWith("/api")) {
        res.status(403).json({ error: "Origin tidak diizinkan." });
        return;
      }
    }

    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }

    next();
  });

  // Per-route strict payload size limits
  app.use("/api/auth", express.json({ limit: "32kb" }));
  app.use("/api/consents", express.json({ limit: "16kb" }));
  app.use("/api/profile", express.json({ limit: "64kb" }));
  app.use("/api/assessments", express.json({ limit: "512kb" }));
  app.use("/api/workplace", express.json({ limit: "256kb" }));
  app.use("/api/career", express.json({ limit: "256kb" }));
  app.use("/api", express.json({ limit: "64kb" }));

  // Honest Health & Readiness Endpoint (never leaks secrets)
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      persistenceMode: "FILE_DEV_ONLY",
      storageMode: storage.mode,
      storageLabel: storage.label,
      productionReadyPersistence: false,
      supabaseConfigured: Boolean(
        process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_ANON_KEY?.trim()
      ),
      supabaseConnected: false,
      authSecretConfigured: isSessionSecretConfigured(),
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      careerV2ApprovedBankAvailable: CAREER_PROVISIONAL_CONFIG.approvedQuestionBankAvailable,
      careerExternalOutlookConfigured: CAREER_PROVISIONAL_CONFIG.externalOutlookDataConfigured,
      orchestratorVersion: ORCHESTRATOR_VERSION,
      workplaceOrchestratorVersion: WORKPLACE_ORCHESTRATOR_VERSION,
      careerOrchestratorVersion: CAREER_ORCHESTRATOR_VERSION,
    });
  });

  // Clean source code ZIP download (non-production / explicit dev opt-in only)
  app.get("/api/source-code.zip", (_req, res) => {
    const allowZip =
      options?.allowSourceZipEndpoint ?? process.env.NODE_ENV !== "production";
    if (!allowZip) {
      res.status(404).json({
        error: "Endpoint arsip source code hanya tersedia pada lingkungan pengembangan.",
      });
      return;
    }

    const zipPath = path.resolve(process.cwd(), ".exports", "dkaryawans-source-code.zip");
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ error: "Arsip source code belum tersedia." });
      return;
    }
    res.download(zipPath, "dkaryawans-source-code.zip");
  });

  // =========================================================================
  // Auth & Account Lifecycle Routes
  // =========================================================================
  app.post("/api/auth/guest", authRateLimiter, async (_req, res) => {
    try {
      const guestCode = crypto.randomBytes(4).toString("hex");
      const user = await storage.createUser({
        email: `guest-${guestCode}@local.dkaryawans`,
        displayName: "Pengguna Sesi Lokal",
        passwordHash: null,
        isGuest: true,
      });
      const token = signSessionToken(user);
      res.status(201).json({
        token,
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          isGuest: user.isGuest,
          createdAt: user.createdAt,
        },
      });
    } catch {
      res.status(500).json({ error: "Gagal membuat sesi lokal." });
    }
  });

  app.post("/api/auth/register", authRateLimiter, async (req, res) => {
    const parsed = authRegisterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Data pendaftaran tidak valid.",
        details: parsed.error.flatten(),
      });
      return;
    }

    const existing = await storage.findUserByEmail(parsed.data.email);
    if (existing) {
      res.status(409).json({ error: "Email sudah terdaftar. Silakan masuk." });
      return;
    }

    const user = await storage.createUser({
      email: parsed.data.email,
      displayName: parsed.data.displayName,
      passwordHash: hashPassword(parsed.data.password),
      isGuest: false,
    });
    const token = signSessionToken(user);

    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        isGuest: user.isGuest,
        createdAt: user.createdAt,
      },
    });
  });

  app.post("/api/auth/login", authRateLimiter, async (req, res) => {
    const parsed = authLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Email atau kata sandi tidak valid." });
      return;
    }

    const user = await storage.findUserByEmail(parsed.data.email);
    if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
      res.status(401).json({ error: "Email atau kata sandi salah." });
      return;
    }

    const token = signSessionToken(user);
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        isGuest: user.isGuest,
        createdAt: user.createdAt,
      },
    });
  });

  app.post("/api/auth/logout", requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.tokenPayload) {
      revokeToken(req.tokenPayload.jti, req.tokenPayload.exp);
    }
    res.json({ loggedOut: true });
  });

  app.post(
    "/api/auth/upgrade-guest",
    requireAuth,
    authRateLimiter,
    async (req: AuthenticatedRequest, res) => {
      if (!req.user?.isGuest) {
        res.status(400).json({ error: "Akun ini sudah berstatus terdaftar." });
        return;
      }

      const parsed = authUpgradeGuestSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: "Data konversi akun tidak valid.",
          details: parsed.error.flatten(),
        });
        return;
      }

      const collision = await storage.findUserByEmail(parsed.data.email);
      if (collision && collision.id !== req.user.id) {
        res.status(409).json({ error: "Email tersebut sudah digunakan oleh akun lain." });
        return;
      }

      const upgraded = await storage.upgradeGuestUser(req.user.id, {
        email: parsed.data.email,
        displayName: parsed.data.displayName,
        passwordHash: hashPassword(parsed.data.password),
      });

      if (!upgraded) {
        res.status(404).json({ error: "Sesi tamu tidak ditemukan atau sudah dikonversi." });
        return;
      }

      if (req.tokenPayload) {
        revokeToken(req.tokenPayload.jti, req.tokenPayload.exp);
      }

      const token = signSessionToken(upgraded);
      res.json({
        token,
        user: {
          id: upgraded.id,
          email: upgraded.email,
          displayName: upgraded.displayName,
          isGuest: upgraded.isGuest,
          createdAt: upgraded.createdAt,
        },
      });
    }
  );

  app.get("/api/auth/export", requireAuth, async (req: AuthenticatedRequest, res) => {
    const bundle = await storage.exportUserData(req.user!.id);
    if (!bundle) {
      res.status(404).json({ error: "Data akun tidak ditemukan." });
      return;
    }
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="dkaryawans-data-export.json"'
    );
    res.json(bundle);
  });

  app.delete("/api/auth/account", requireAuth, async (req: AuthenticatedRequest, res) => {
    const parsed = authDeleteAccountSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Ketik persis "HAPUS AKUN SAYA" untuk mengonfirmasi penghapusan akun.',
      });
      return;
    }

    const deleted = await storage.deleteUserAccountData(req.user!.id);
    if (!deleted) {
      res.status(404).json({ error: "Akun tidak ditemukan." });
      return;
    }

    if (req.tokenPayload) {
      revokeToken(req.tokenPayload.jti, req.tokenPayload.exp);
    }

    res.json({ deleted: true });
  });

  app.get("/api/auth/me", requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user });
  });

  // Employment profile default for user
  app.get("/api/profile", requireAuth, async (req: AuthenticatedRequest, res) => {
    const profile = await storage.getProfile(req.user!.id);
    res.json({ profile });
  });

  app.put("/api/profile", requireAuth, async (req: AuthenticatedRequest, res) => {
    const parsed = employmentProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Format profil pekerjaan tidak valid.",
        details: parsed.error.flatten(),
      });
      return;
    }
    const saved = await storage.upsertProfile(req.user!.id, parsed.data);
    res.json({ profile: saved });
  });

  // =========================================================================
  // Salary Check Routes (Module 01)
  // =========================================================================
  app.get("/api/assessments", requireAuth, async (req: AuthenticatedRequest, res) => {
    const items = await storage.listAssessments(req.user!.id);
    res.json({ assessments: items });
  });

  app.post("/api/assessments", requireAuth, async (req: AuthenticatedRequest, res) => {
    const userId = req.user!.id;
    const defaultProfile = await storage.getProfile(userId);
    const now = new Date().toISOString();

    const bodyParsed = assessmentUpdateSchema.safeParse(req.body ?? {});
    if (!bodyParsed.success) {
      res.status(400).json({
        error: "Payload assessment tidak valid.",
        details: bodyParsed.error.flatten(),
      });
      return;
    }

    const record: AssessmentRecord = {
      id: crypto.randomUUID(),
      userId,
      assessmentType: "SALARY_CHECK",
      status: "DRAFT",
      title: bodyParsed.data.title ?? "Salary Check Baru",
      isSyntheticDemo: false,
      profile: bodyParsed.data.profile ?? defaultProfile ?? createEmptyProfile(),
      compensation: bodyParsed.data.compensation ?? createEmptyCompensation(),
      comparisonReferences: bodyParsed.data.comparisonReferences ?? [],
      latestReportId: null,
      latestPositionLabel: null,
      latestReliabilityLevel: null,
      createdAt: now,
      updatedAt: now,
    };

    const created = await storage.createAssessment(record);
    res.status(201).json({ assessment: created });
  });

  app.post("/api/assessments/demo", requireAuth, async (req: AuthenticatedRequest, res) => {
    const userId = req.user!.id;
    const now = new Date().toISOString();

    const record: AssessmentRecord = {
      id: crypto.randomUUID(),
      userId,
      assessmentType: "SALARY_CHECK",
      status: "DRAFT",
      title: SYNTHETIC_DEMO_DATA.title,
      isSyntheticDemo: true,
      profile: structuredClone(SYNTHETIC_DEMO_DATA.profile),
      compensation: structuredClone(SYNTHETIC_DEMO_DATA.compensation),
      comparisonReferences: structuredClone(SYNTHETIC_DEMO_DATA.comparisonReferences),
      latestReportId: null,
      latestPositionLabel: null,
      latestReliabilityLevel: null,
      createdAt: now,
      updatedAt: now,
    };

    const created = await storage.createAssessment(record);
    res.status(201).json({ assessment: created });
  });

  app.get("/api/assessments/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
    const assessment = await storage.getAssessmentForUser(req.params.id, req.user!.id);
    if (!assessment) {
      const exists = await storage.assessmentExists(req.params.id);
      res.status(exists ? 403 : 404).json({
        error: exists
          ? "Kamu tidak memiliki akses ke assessment ini."
          : "Assessment tidak ditemukan.",
      });
      return;
    }
    const reports = await storage.listReportsForUser(assessment.id, req.user!.id);
    res.json({ assessment, reports });
  });

  app.put("/api/assessments/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
    const existing = await storage.getAssessmentForUser(req.params.id, req.user!.id);
    if (!existing) {
      const exists = await storage.assessmentExists(req.params.id);
      res.status(exists ? 403 : 404).json({
        error: exists
          ? "Kamu tidak memiliki akses ke assessment ini."
          : "Assessment tidak ditemukan.",
      });
      return;
    }

    const parsed = assessmentUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Validasi data assessment gagal.",
        details: parsed.error.flatten(),
      });
      return;
    }

    const derivedTitle =
      parsed.data.title ??
      (parsed.data.profile?.jobTitle
        ? `Salary Check · ${parsed.data.profile.jobTitle}`
        : existing.title);

    if (parsed.data.profile) {
      await storage.upsertProfile(req.user!.id, parsed.data.profile);
    }

    const updated = await storage.updateAssessment(existing.id, req.user!.id, {
      ...parsed.data,
      title: derivedTitle,
    });
    res.json({ assessment: updated });
  });

  app.delete("/api/assessments/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
    const existing = await storage.getAssessmentForUser(req.params.id, req.user!.id);
    if (!existing) {
      const exists = await storage.assessmentExists(req.params.id);
      res.status(exists ? 403 : 404).json({
        error: exists
          ? "Kamu tidak memiliki akses ke assessment ini."
          : "Assessment tidak ditemukan.",
      });
      return;
    }

    await storage.deleteAssessment(existing.id, req.user!.id);
    res.json({ deleted: true, assessmentId: existing.id });
  });

  app.post("/api/assessments/:id/review", requireAuth, async (req: AuthenticatedRequest, res) => {
    const existing = await storage.getAssessmentForUser(req.params.id, req.user!.id);
    if (!existing) {
      const exists = await storage.assessmentExists(req.params.id);
      res.status(exists ? 403 : 404).json({
        error: exists
          ? "Kamu tidak memiliki akses ke assessment ini."
          : "Assessment tidak ditemukan.",
      });
      return;
    }

    const inputReview = runInputEngine({
      assessmentId: existing.id,
      profile: existing.profile,
      compensation: existing.compensation,
      comparisonReferences: existing.comparisonReferences,
    });

    res.json({ inputReview });
  });

  app.post(
    "/api/assessments/:id/analyze",
    requireAuth,
    aiRateLimiter,
    async (req: AuthenticatedRequest, res) => {
      const existing = await storage.getAssessmentForUser(req.params.id, req.user!.id);
      if (!existing) {
        const exists = await storage.assessmentExists(req.params.id);
        res.status(exists ? 403 : 404).json({
          error: exists
            ? "Kamu tidak memiliki akses ke assessment ini."
            : "Assessment tidak ditemukan.",
        });
        return;
      }

      const effectiveConsents = await storage.getEffectiveConsents(req.user!.id);
      const pipeline = await runSalaryIntelligenceOrchestrator({
        assessmentId: existing.id,
        profile: existing.profile,
        compensation: existing.compensation,
        comparisonReferences: existing.comparisonReferences,
        geminiClient: options?.geminiClient,
        aiConsentGranted: effectiveConsents.AI_INTERPRETATION,
      });

      if (pipeline.blocked) {
        res.status(422).json({
          error: pipeline.blockReason || "Data kompensasi utama belum lengkap untuk dianalisis.",
          pipeline,
        });
        return;
      }

      const version = await storage.getNextReportVersion(existing.id, req.user!.id);
      const report: SalaryReport = {
        id: crypto.randomUUID(),
        assessmentId: existing.id,
        userId: req.user!.id,
        reportVersion: version,
        createdAt: new Date().toISOString(),
        isSyntheticDemo: existing.isSyntheticDemo,
        pipeline,
      };

      await storage.saveReport(report);
      const updatedAssessment = await storage.updateAssessment(existing.id, req.user!.id, {
        status: "COMPLETED",
        latestReportId: report.id,
        latestPositionLabel: pipeline.calculation.output.primaryPositionLabel,
        latestReliabilityLevel: pipeline.reliability.output.level,
      });

      res.status(201).json({
        report,
        assessment: updatedAssessment,
      });
    }
  );

  app.get("/api/assessments/:id/reports", requireAuth, async (req: AuthenticatedRequest, res) => {
    const existing = await storage.getAssessmentForUser(req.params.id, req.user!.id);
    if (!existing) {
      const exists = await storage.assessmentExists(req.params.id);
      res.status(exists ? 403 : 404).json({
        error: exists
          ? "Kamu tidak memiliki akses ke assessment ini."
          : "Assessment tidak ditemukan.",
      });
      return;
    }
    const reports = await storage.listReportsForUser(existing.id, req.user!.id);
    res.json({ reports });
  });

  // =========================================================================
  // Explicit Consent Management
  // =========================================================================
  app.get("/api/consents", requireAuth, async (req: AuthenticatedRequest, res) => {
    const [consents, effective] = await Promise.all([
      storage.listConsents(req.user!.id),
      storage.getEffectiveConsents(req.user!.id),
    ]);
    res.json({ consents, effective });
  });

  app.post("/api/consents", requireAuth, async (req: AuthenticatedRequest, res) => {
    const parsed = consentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Data persetujuan tidak valid." });
      return;
    }

    const record: ConsentRecord = {
      id: crypto.randomUUID(),
      userId: req.user!.id,
      consentType: parsed.data.consentType,
      granted: parsed.data.granted,
      consentVersion: parsed.data.consentVersion,
      createdAt: new Date().toISOString(),
    };
    const saved = await storage.saveConsent(record);
    const effective = await storage.getEffectiveConsents(req.user!.id);
    res.status(201).json({ consent: saved, effective });
  });

  // =========================================================================
  // Workplace Check Routes (Module 02)
  // =========================================================================
  app.get("/api/workplace/sessions", requireAuth, async (req: AuthenticatedRequest, res) => {
    const sessions = await storage.listWorkplaceSessions(req.user!.id);
    res.json({ sessions });
  });

  app.post("/api/workplace/sessions", requireAuth, async (req: AuthenticatedRequest, res) => {
    const now = new Date().toISOString();
    const rawTitle =
      typeof req.body?.title === "string" && req.body.title.trim().length > 0
        ? req.body.title.trim().slice(0, 120)
        : "Workplace Check · Refleksi 3 Bulan";

    const session: WorkplaceAssessmentSession = {
      id: crypto.randomUUID(),
      userId: req.user!.id,
      questionnaireVersion: WORKPLACE_QUESTIONNAIRE_VERSION,
      status: "DRAFT",
      title: rawTitle,
      responses: [],
      currentQuestionIndex: 0,
      latestReportId: null,
      latestReliabilityStatus: null,
      createdAt: now,
      updatedAt: now,
    };

    const saved = await storage.createWorkplaceSession(session);
    await storage.appendWorkplaceAudit({
      id: crypto.randomUUID(),
      assessmentId: saved.id,
      userId: req.user!.id,
      action: "SESSION_CREATED",
      detail: `Sesi Workplace Check dibuat (versi ${saved.questionnaireVersion}).`,
      timestamp: now,
    });
    res.status(201).json({ session: saved });
  });

  app.get("/api/workplace/sessions/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
    const existing = await storage.getWorkplaceSessionForUser(req.params.id, req.user!.id);
    if (!existing) {
      const exists = await storage.workplaceSessionExists(req.params.id);
      res.status(exists ? 403 : 404).json({
        error: exists
          ? "Kamu tidak memiliki akses ke sesi Workplace Check ini."
          : "Sesi Workplace Check tidak ditemukan.",
      });
      return;
    }

    const [reports, auditLogs] = await Promise.all([
      storage.listWorkplaceReportsForUser(existing.id, req.user!.id),
      storage.listWorkplaceAudits(existing.id, req.user!.id),
    ]);
    res.json({ session: existing, reports, auditLogs });
  });

  app.put("/api/workplace/sessions/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
    const existing = await storage.getWorkplaceSessionForUser(req.params.id, req.user!.id);
    if (!existing) {
      const exists = await storage.workplaceSessionExists(req.params.id);
      res.status(exists ? 403 : 404).json({
        error: exists
          ? "Kamu tidak memiliki akses ke sesi Workplace Check ini."
          : "Sesi Workplace Check tidak ditemukan.",
      });
      return;
    }

    const parsed = workplaceSessionUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Data pembaruan Workplace Check tidak valid.",
        details: parsed.error.flatten(),
      });
      return;
    }

    const now = new Date().toISOString();
    const normalizedResponses: WorkplaceResponseItem[] | undefined =
      parsed.data.responses?.map((r) => ({
        questionId: r.questionId,
        option: r.option,
        specialState: r.specialState,
        updatedAt: r.updatedAt ?? now,
      }));

    const nextStatus =
      existing.status === "DRAFT" &&
      ((normalizedResponses && normalizedResponses.length > 0) ||
        (parsed.data.currentQuestionIndex ?? 0) > 0)
        ? "IN_PROGRESS"
        : existing.status;

    const updated = await storage.updateWorkplaceSession(existing.id, req.user!.id, {
      title: parsed.data.title ?? existing.title,
      currentQuestionIndex:
        parsed.data.currentQuestionIndex ?? existing.currentQuestionIndex,
      responses: normalizedResponses ?? existing.responses,
      status: nextStatus,
    });

    await storage.appendWorkplaceAudit({
      id: crypto.randomUUID(),
      assessmentId: existing.id,
      userId: req.user!.id,
      action: "RESPONSE_SAVED",
      detail: `Tersimpan ${updated?.responses.length ?? 0} respons (index ${updated?.currentQuestionIndex ?? 0}).`,
      timestamp: now,
    });

    res.json({ session: updated });
  });

  app.delete(
    "/api/workplace/sessions/:id",
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const existing = await storage.getWorkplaceSessionForUser(req.params.id, req.user!.id);
      if (!existing) {
        const exists = await storage.workplaceSessionExists(req.params.id);
        res.status(exists ? 403 : 404).json({
          error: exists
            ? "Kamu tidak memiliki akses ke sesi Workplace Check ini."
            : "Sesi Workplace Check tidak ditemukan.",
        });
        return;
      }

      await storage.deleteWorkplaceSession(existing.id, req.user!.id);
      res.json({ deleted: true, sessionId: existing.id });
    }
  );

  app.post(
    "/api/workplace/sessions/:id/submit",
    requireAuth,
    aiRateLimiter,
    async (req: AuthenticatedRequest, res) => {
      const existing = await storage.getWorkplaceSessionForUser(req.params.id, req.user!.id);
      if (!existing) {
        const exists = await storage.workplaceSessionExists(req.params.id);
        res.status(exists ? 403 : 404).json({
          error: exists
            ? "Kamu tidak memiliki akses ke sesi Workplace Check ini."
            : "Sesi Workplace Check tidak ditemukan.",
        });
        return;
      }

      const parsed = workplaceSubmitSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "idempotencyKey wajib diisi untuk submit asesmen." });
        return;
      }

      const idempotentHitReport = await storage.findWorkplaceReportByIdempotency(
        existing.id,
        req.user!.id,
        parsed.data.idempotencyKey
      );
      if (idempotentHitReport) {
        res.json({
          report: idempotentHitReport,
          session: existing,
          idempotentHit: true,
        });
        return;
      }

      const now = new Date().toISOString();
      await storage.appendWorkplaceAudit({
        id: crypto.randomUUID(),
        assessmentId: existing.id,
        userId: req.user!.id,
        action: "PROCESSING_ATTEMPT",
        detail: `Memulai pemrosesan Workplace Check (key ${parsed.data.idempotencyKey}).`,
        timestamp: now,
      });

      const [nextVersion, effectiveConsents] = await Promise.all([
        storage.getNextWorkplaceReportVersion(existing.id, req.user!.id),
        storage.getEffectiveConsents(req.user!.id),
      ]);

      const outcome = await runWorkplaceOrchestrator({
        assessmentId: existing.id,
        userId: req.user!.id,
        questionnaireVersion: existing.questionnaireVersion,
        responses: existing.responses,
        ownershipVerified: true,
        reportVersion: nextVersion,
        idempotencyKey: parsed.data.idempotencyKey,
        geminiClient: options?.geminiClient,
        aiConsentGranted: effectiveConsents.AI_INTERPRETATION,
      });

      if (outcome.blocked) {
        const updated = await storage.updateWorkplaceSession(existing.id, req.user!.id, {
          status: "NEEDS_REVIEW",
        });
        await storage.appendWorkplaceAudit({
          id: crypto.randomUUID(),
          assessmentId: existing.id,
          userId: req.user!.id,
          action: "PROCESSING_FAILED",
          detail: outcome.blockReason ?? "Validasi atau Reliability Gate menolak hasil.",
          timestamp: new Date().toISOString(),
        });
        res.status(422).json({
          error: outcome.blockReason ?? "Asesmen gagal melewati validasi.",
          report: outcome.report,
          session: updated,
        });
        return;
      }

      await storage.saveWorkplaceReport(outcome.report);
      const finalStatus =
        outcome.report.scoring.result.overallStatus === "COMPLETE"
          ? "COMPLETED"
          : "PARTIALLY_COMPLETED";

      const updatedSession = await storage.updateWorkplaceSession(existing.id, req.user!.id, {
        status: finalStatus,
        latestReportId: outcome.report.id,
        latestReliabilityStatus: outcome.report.reliability.result.status,
      });

      await storage.appendWorkplaceAudit({
        id: crypto.randomUUID(),
        assessmentId: existing.id,
        userId: req.user!.id,
        action: "REPORT_GENERATED",
        detail: `Laporan v${outcome.report.reportVersion} selesai (${outcome.report.reliability.result.status}).`,
        timestamp: new Date().toISOString(),
      });

      res.json({
        report: outcome.report,
        session: updatedSession,
        idempotentHit: false,
      });
    }
  );

  // =========================================================================
  // Career Check Routes (Module 03)
  // =========================================================================
  app.get("/api/career/sessions", requireAuth, async (req: AuthenticatedRequest, res) => {
    const sessions = await storage.listCareerSessions(req.user!.id);
    res.json({ sessions });
  });

  app.post("/api/career/sessions", requireAuth, async (req: AuthenticatedRequest, res) => {
    const now = new Date().toISOString();
    const rawTitle =
      typeof req.body?.title === "string" && req.body.title.trim().length > 0
        ? req.body.title.trim().slice(0, 120)
        : "Career Check · Perkembangan & Ketahanan Karier (6 Dimensi)";

    const session: CareerAssessmentSession = {
      id: crypto.randomUUID(),
      userId: req.user!.id,
      questionnaireVersion: CAREER_QUESTIONNAIRE_VERSION,
      status: "DRAFT",
      title: rawTitle,
      workStatusId: null,
      eligibility: null,
      referenceActivity: null,
      responses: [],
      currentQuestionIndex: 0,
      latestReportId: null,
      latestReliabilityStatus: null,
      createdAt: now,
      updatedAt: now,
    };

    const saved = await storage.createCareerSession(session);
    res.status(201).json({ session: saved });
  });

  app.get("/api/career/sessions/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
    const existing = await storage.getCareerSessionForUser(req.params.id, req.user!.id);
    if (!existing) {
      const exists = await storage.careerSessionExists(req.params.id);
      res.status(exists ? 403 : 404).json({
        error: exists
          ? "Kamu tidak memiliki akses ke sesi Career Check ini."
          : "Sesi Career Check tidak ditemukan.",
      });
      return;
    }

    const reports = await storage.listCareerReportsForUser(existing.id, req.user!.id);
    res.json({ session: existing, reports });
  });

  app.put("/api/career/sessions/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
    const existing = await storage.getCareerSessionForUser(req.params.id, req.user!.id);
    if (!existing) {
      const exists = await storage.careerSessionExists(req.params.id);
      res.status(exists ? 403 : 404).json({
        error: exists
          ? "Kamu tidak memiliki akses ke sesi Career Check ini."
          : "Sesi Career Check tidak ditemukan.",
      });
      return;
    }

    if (isArchivedCareerVersion(existing.questionnaireVersion)) {
      res.status(409).json({
        error:
          "Sesi arsip (instrumen lama) bersifat baca-saja dan tidak dapat diubah. Mulai Career Check baru untuk menjawab instrumen V1.4.",
        code: "ARCHIVED_INSTRUMENT",
      });
      return;
    }

    const parsed = careerSessionUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Data pembaruan Career Check tidak valid.",
        details: parsed.error.flatten(),
      });
      return;
    }

    // --- Validasi populasi, aktivitas acuan, dan ID butir (fungsi murni, diuji langsung) ---
    const resolved = resolveCareerSessionUpdate(existing, parsed.data);
    if (!resolved.ok) {
      res.status(resolved.status).json({ error: resolved.error, code: resolved.code });
      return;
    }
    const { workStatusId, eligibility, referenceActivity } = resolved;
    const normalizedResponses: CareerResponseItem[] | undefined = resolved.responses;

    const nextStatus =
      existing.status === "DRAFT" &&
      ((normalizedResponses && normalizedResponses.length > 0) ||
        (parsed.data.currentQuestionIndex ?? 0) > 0)
        ? "IN_PROGRESS"
        : existing.status;

    const updated = await storage.updateCareerSession(existing.id, req.user!.id, {
      title: parsed.data.title ?? existing.title,
      currentQuestionIndex:
        parsed.data.currentQuestionIndex ?? existing.currentQuestionIndex,
      responses: normalizedResponses ?? existing.responses,
      workStatusId,
      eligibility,
      referenceActivity,
      status: nextStatus,
    });

    res.json({ session: updated });
  });

  app.delete("/api/career/sessions/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
    const existing = await storage.getCareerSessionForUser(req.params.id, req.user!.id);
    if (!existing) {
      const exists = await storage.careerSessionExists(req.params.id);
      res.status(exists ? 403 : 404).json({
        error: exists
          ? "Kamu tidak memiliki akses ke sesi Career Check ini."
          : "Sesi Career Check tidak ditemukan.",
      });
      return;
    }

    await storage.deleteCareerSession(existing.id, req.user!.id);
    res.json({ deleted: true, sessionId: existing.id });
  });

  app.post(
    "/api/career/sessions/:id/submit",
    requireAuth,
    aiRateLimiter,
    async (req: AuthenticatedRequest, res) => {
      const existing = await storage.getCareerSessionForUser(req.params.id, req.user!.id);
      if (!existing) {
        const exists = await storage.careerSessionExists(req.params.id);
        res.status(exists ? 403 : 404).json({
          error: exists
            ? "Kamu tidak memiliki akses ke sesi Career Check ini."
            : "Sesi Career Check tidak ditemukan.",
        });
        return;
      }

      const parsed = careerSubmitSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "idempotencyKey wajib diisi untuk submit asesmen." });
        return;
      }

      const idempotentHitReport = await storage.findCareerReportByIdempotency(
        existing.id,
        req.user!.id,
        parsed.data.idempotencyKey
      );
      if (idempotentHitReport) {
        res.json({
          report: idempotentHitReport,
          session: existing,
          idempotentHit: true,
        });
        return;
      }

      if (isArchivedCareerVersion(existing.questionnaireVersion)) {
        res.status(422).json({
          error: "Instrumen lama bersifat arsip baca-saja. Mulai Career Check baru untuk instrumen V1.4.",
          code: "ARCHIVED_INSTRUMENT",
        });
        return;
      }

      // Gate persetujuan bank soal tetap ada: bila dicabut, jalur submit kembali 422 BLOCKED_PENDING_APPROVAL.
      if (!(options?.approvedQuestionBankOverride ?? CAREER_PROVISIONAL_CONFIG.approvedQuestionBankAvailable)) {
        const blockedSession = await storage.updateCareerSession(existing.id, req.user!.id, {
          status: "BLOCKED_PENDING_APPROVAL",
        });
        res.status(422).json({
          error: "Pengiriman Career Check diblokir sampai bank soal disetujui.",
          code: "BLOCKED_PENDING_APPROVAL",
          session: blockedSession,
        });
        return;
      }

      const nextVersion = await storage.getNextCareerReportVersion(existing.id, req.user!.id);
      const outcome = runCareerV14Report({
        assessmentId: existing.id,
        userId: req.user!.id,
        responses: existing.responses,
        eligibility: existing.eligibility,
        referenceActivity: existing.referenceActivity,
        reportVersion: nextVersion,
        idempotencyKey: parsed.data.idempotencyKey,
      });

      if (outcome.blocked) {
        res.status(422).json({
          error: outcome.blockReason,
          code: outcome.blockCode,
          session: existing,
        });
        return;
      }

      await storage.saveCareerReport(outcome.report);
      const finalStatus =
        outcome.report.scoring.overallStatus === "COMPLETE"
          ? "COMPLETED"
          : "PARTIALLY_COMPLETED";

      const updatedSession = await storage.updateCareerSession(existing.id, req.user!.id, {
        status: finalStatus,
        latestReportId: outcome.report.id,
        latestReliabilityStatus: outcome.report.reliability.status,
      });

      res.json({
        report: outcome.report,
        session: updatedSession,
        idempotentHit: false,
      });
    }
  );

  // =========================================================================
  // Unified My Work Life Report Endpoint (Canonical Evaluator)
  // =========================================================================
  app.get("/api/my-work-life-report", requireAuth, async (req: AuthenticatedRequest, res) => {
    const userId = req.user!.id;
    const [salaryList, workplaceList, careerList] = await Promise.all([
      storage.listAssessments(userId),
      storage.listWorkplaceSessions(userId),
      storage.listCareerSessions(userId),
    ]);

    const salaryReportsByAssessmentId: Record<string, SalaryReport[]> = {};
    const workplaceReportsBySessionId: Record<string, WorkplaceReport[]> = {};
    const careerReportsBySessionId: Record<string, CareerReport[]> = {};

    await Promise.all([
      ...salaryList.map(async (a) => {
        salaryReportsByAssessmentId[a.id] = await storage.listReportsForUser(a.id, userId);
      }),
      ...workplaceList.map(async (w) => {
        workplaceReportsBySessionId[w.id] = await storage.listWorkplaceReportsForUser(
          w.id,
          userId
        );
      }),
      ...careerList.map(async (c) => {
        careerReportsBySessionId[c.id] = await storage.listCareerReportsForUser(c.id, userId);
      }),
    ]);

    const evaluation = evaluateMyWorkLifeCompletion({
      assessments: salaryList,
      workplaceSessions: workplaceList,
      careerSessions: careerList,
      salaryReportsByAssessmentId,
      workplaceReportsBySessionId,
      careerReportsBySessionId,
    });

    const salaryReport = evaluation.selectedSalarySession
      ? salaryReportsByAssessmentId[evaluation.selectedSalarySession.id]?.[0] ?? null
      : null;
    const workplaceReport = evaluation.selectedWorkplaceSession
      ? workplaceReportsBySessionId[evaluation.selectedWorkplaceSession.id]?.[0] ?? null
      : null;
    const careerReport = evaluation.selectedCareerSession
      ? careerReportsBySessionId[evaluation.selectedCareerSession.id]?.[0] ?? null
      : null;
    const legacyCareerReport = evaluation.legacyCareerArchiveSession
      ? careerReportsBySessionId[evaluation.legacyCareerArchiveSession.id]?.[0] ?? null
      : null;

    res.json({
      completedCount: evaluation.completedCount,
      totalModules: evaluation.totalModules,
      isComplete: evaluation.isComplete,
      completedModules: evaluation.completedModules,
      moduleSummaries: evaluation.moduleSummaries,
      salary:
        evaluation.selectedSalarySession && salaryReport
          ? { session: evaluation.selectedSalarySession, report: salaryReport }
          : null,
      workplace:
        evaluation.selectedWorkplaceSession && workplaceReport
          ? { session: evaluation.selectedWorkplaceSession, report: workplaceReport }
          : null,
      career:
        evaluation.selectedCareerSession && careerReport
          ? { session: evaluation.selectedCareerSession, report: careerReport }
          : null,
      legacyCareerArchive:
        evaluation.legacyCareerArchiveSession && legacyCareerReport
          ? {
              session: evaluation.legacyCareerArchiveSession,
              report: { ...legacyCareerReport, legacyReadOnly: true },
            }
          : null,
      generatedAt: new Date().toISOString(),
    });
  });

  // Clean JSON 404 for unknown /api routes
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Endpoint API tidak ditemukan." });
  });

  // Safe Express error handler (never leaks stack traces or internal paths)
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const requestId = res.getHeader("X-Request-Id");
    const status =
      typeof (err as { status?: number })?.status === "number"
        ? (err as { status: number }).status
        : (err as { type?: string })?.type === "entity.too.large"
          ? 413
          : err instanceof SyntaxError
            ? 400
            : 500;

    console.error(
      JSON.stringify({
        event: "api_error",
        requestId,
        method: req.method,
        path: req.path,
        status,
        code: (err as { type?: string })?.type ?? "INTERNAL_ERROR",
      })
    );

    if (status === 413) {
      res.status(413).json({ error: "Ukuran payload melebihi batas yang diizinkan." });
      return;
    }
    if (status === 400) {
      res.status(400).json({ error: "Format JSON permintaan tidak valid." });
      return;
    }
    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: "Terjadi kesalahan pada server. Silakan coba beberapa saat lagi.",
    });
  });

  return app;
}
