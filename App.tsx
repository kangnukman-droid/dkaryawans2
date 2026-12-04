import React, { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import type {
  AssessmentRecord,
  ComparisonReference,
  CompensationInput,
  ConsentRecord,
  ConsentType,
  EffectiveConsentMap,
  EmploymentProfile,
  SalaryReport,
  UserAccount,
} from "./shared/types.ts";
import type {
  WorkplaceAssessmentSession,
  WorkplaceAuditEntry,
  WorkplaceReport,
  WorkplaceResponseItem,
} from "./shared/workplaceTypes.ts";
import type {
  CareerAssessmentSession,
  CareerReport,
  CareerResponseItem,
} from "./shared/careerTypes.ts";
import { isArchivedCareerVersion } from "./shared/careerConstants.ts";
import { api, type HealthResponse } from "./client/api.ts";
import {
  careerApi,
  integratedReportApi,
  workplaceApi,
  type MyWorkLifeReportResponse,
} from "./client/integratedApi.ts";
import {
  type AppRoute,
  AppSidebar,
  AuthModal,
  MobileBottomNav,
  MobileHeader,
  type ModuleNavTarget,
} from "./client/components/TopBarAndNav.tsx";
import { WelcomeView } from "./client/components/WelcomeView.tsx";
import { WelcomeScreen } from "./client/components/WelcomeScreen.tsx";
import { BackgroundMusicControl } from "./client/components/BackgroundMusicControl.tsx";
import { DashboardView } from "./client/components/DashboardView.tsx";
import { SalaryIntroView } from "./client/components/SalaryIntroView.tsx";
import { WizardProgressBar } from "./client/components/WizardProgressBar.tsx";
import { StepEmploymentProfile } from "./client/components/StepEmploymentProfile.tsx";
import { StepCompensation } from "./client/components/StepCompensation.tsx";
import { StepComparisonReferences } from "./client/components/StepComparisonReferences.tsx";
import { StepDataReview } from "./client/components/StepDataReview.tsx";
import { SalaryReportView } from "./client/components/SalaryReportView.tsx";
import { HistoryView, PrivacyView } from "./client/components/HistoryAndPrivacyViews.tsx";
import {
  WorkplaceCheckFlow,
  type WorkplaceStage,
} from "./client/components/workplace/WorkplaceCheckFlow.tsx";
import {
  CareerCheckFlow,
  type CareerStage,
} from "./client/components/career/CareerCheckFlow.tsx";
import { MyWorkLifeReportView } from "./client/components/MyWorkLifeReportView.tsx";

const DEFAULT_CONSENT_MAP: EffectiveConsentMap = {
  WORK_DATA_STORAGE: false,
  AI_INTERPRETATION: false,
  BENCHMARK_CONTRIBUTION: false,
};

const INTRO_SEEN_KEY = "dkaryawans:intro-seen";

function readInitialRoute(): AppRoute {
  try {
    return window.sessionStorage.getItem(INTRO_SEEN_KEY) === "true" ? "WELCOME" : "SPLASH";
  } catch {
    return "WELCOME";
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(readInitialRoute);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [assessments, setAssessments] = useState<AssessmentRecord[]>([]);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [effectiveConsents, setEffectiveConsents] =
    useState<EffectiveConsentMap>(DEFAULT_CONSENT_MAP);

  // Salary Check state
  const [activeAssessment, setActiveAssessment] = useState<AssessmentRecord | null>(null);
  const [reports, setReports] = useState<SalaryReport[]>([]);
  const [activeReport, setActiveReport] = useState<SalaryReport | null>(null);

  // Workplace Check state
  const [workplaceSessions, setWorkplaceSessions] = useState<WorkplaceAssessmentSession[]>([]);
  const [activeWorkplaceSession, setActiveWorkplaceSession] =
    useState<WorkplaceAssessmentSession | null>(null);
  const [workplaceReports, setWorkplaceReports] = useState<WorkplaceReport[]>([]);
  const [activeWorkplaceReport, setActiveWorkplaceReport] = useState<WorkplaceReport | null>(null);
  const [workplaceAuditLogs, setWorkplaceAuditLogs] = useState<WorkplaceAuditEntry[]>([]);
  const [workplaceStage, setWorkplaceStage] = useState<WorkplaceStage>("INTRO");
  const [workplaceSavingState, setWorkplaceSavingState] = useState<
    "IDLE" | "SAVING" | "SAVED" | "ERROR"
  >("IDLE");
  const [workplaceSubmitting, setWorkplaceSubmitting] = useState(false);
  const [workplaceError, setWorkplaceError] = useState<string | null>(null);

  // Career Check state
  const [careerSessions, setCareerSessions] = useState<CareerAssessmentSession[]>([]);
  const [activeCareerSession, setActiveCareerSession] =
    useState<CareerAssessmentSession | null>(null);
  const [careerReports, setCareerReports] = useState<CareerReport[]>([]);
  const [activeCareerReport, setActiveCareerReport] = useState<CareerReport | null>(null);
  const [careerStage, setCareerStage] = useState<CareerStage>("INTRO");
  const [careerSavingState, setCareerSavingState] = useState<
    "IDLE" | "SAVING" | "SAVED" | "ERROR"
  >("IDLE");
  const [careerSubmitting, setCareerSubmitting] = useState(false);
  const [careerError, setCareerError] = useState<string | null>(null);

  // Integrated My Work Life Report state
  const [myWorkLifeReport, setMyWorkLifeReport] = useState<MyWorkLifeReportResponse | null>(null);
  const [loadingMyWorkLife, setLoadingMyWorkLife] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [savingState, setSavingState] = useState<"IDLE" | "SAVING" | "SAVED" | "ERROR">("IDLE");
  const [analyzing, setAnalyzing] = useState(false);
  const [busyDemo, setBusyDemo] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const workplaceSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const careerSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshUserWorkspace = useCallback(async () => {
    const [assRes, conRes, wpRes, crRes, unifiedRes] = await Promise.all([
      api.listAssessments(),
      api.listConsents(),
      workplaceApi.listSessions(),
      careerApi.listSessions(),
      integratedReportApi.getMyWorkLifeReport(),
    ]);
    setAssessments(assRes.assessments);
    setConsents(conRes.consents);
    setEffectiveConsents(conRes.effective ?? DEFAULT_CONSENT_MAP);
    setWorkplaceSessions(wpRes.sessions);
    setCareerSessions(crRes.sessions);
    setMyWorkLifeReport(unifiedRes);
  }, []);

  const ensureSession = useCallback(async () => {
    if (api.getToken()) return;
    const auth = await api.startGuestSession();
    api.setToken(auth.token);
    setUser(auth.user);
    await refreshUserWorkspace();
  }, [refreshUserWorkspace]);

  useEffect(() => {
    api
      .health()
      .then(setHealth)
      .catch(() => {});

    ensureSession().catch((err) => {
      setGlobalError(err instanceof Error ? err.message : "Gagal menginisialisasi sesi.");
    });
  }, [ensureSession]);

  function clearActiveModuleSelections() {
    setActiveAssessment(null);
    setActiveReport(null);
    setReports([]);
    setActiveWorkplaceSession(null);
    setWorkplaceReports([]);
    setActiveWorkplaceReport(null);
    setWorkplaceAuditLogs([]);
    setActiveCareerSession(null);
    setCareerReports([]);
    setActiveCareerReport(null);
  }

  async function handleLogin(email: string, password: string) {
    const auth = await api.login({ email, password });
    api.setToken(auth.token);
    setUser(auth.user);
    clearActiveModuleSelections();
    await refreshUserWorkspace();
    setRoute("DASHBOARD");
  }

  async function handleRegister(email: string, password: string, displayName: string) {
    const auth = await api.register({ email, password, displayName });
    api.setToken(auth.token);
    setUser(auth.user);
    clearActiveModuleSelections();
    await refreshUserWorkspace();
    setRoute("DASHBOARD");
  }

  async function handleStartGuest() {
    const auth = await api.startGuestSession();
    api.setToken(auth.token);
    setUser(auth.user);
    clearActiveModuleSelections();
    await refreshUserWorkspace();
    setRoute("DASHBOARD");
  }

  async function handleUpgradeGuest(payload: {
    email: string;
    password: string;
    displayName: string;
  }) {
    const auth = await api.upgradeGuest(payload);
    api.setToken(auth.token);
    setUser(auth.user);
    await refreshUserWorkspace();
  }

  async function handleExportData() {
    setGlobalError(null);
    try {
      await ensureSession();
      const bundle = await api.exportAccountData();
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "dkaryawans-data-export.json";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Gagal mengekspor data akun.");
    }
  }

  async function handleLogout() {
    setGlobalError(null);
    try {
      if (api.getToken()) {
        await api.logout().catch(() => {});
      }
      api.setToken(null);
      setUser(null);
      clearActiveModuleSelections();
      setAssessments([]);
      setWorkplaceSessions([]);
      setCareerSessions([]);
      setConsents([]);
      setEffectiveConsents(DEFAULT_CONSENT_MAP);
      setMyWorkLifeReport(null);
      await handleStartGuest();
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Gagal keluar dari sesi.");
    }
  }

  async function handleDeleteAccount(confirmPhrase: "HAPUS AKUN SAYA") {
    await api.deleteAccount(confirmPhrase);
    api.setToken(null);
    setUser(null);
    clearActiveModuleSelections();
    setAssessments([]);
    setWorkplaceSessions([]);
    setCareerSessions([]);
    setConsents([]);
    setEffectiveConsents(DEFAULT_CONSENT_MAP);
    setMyWorkLifeReport(null);
    await handleStartGuest();
    setRoute("WELCOME");
  }

  // -------------------------------------------------------------------------
  // Salary Check Handlers
  // -------------------------------------------------------------------------
  async function handleStartNewSalaryCheck() {
    setGlobalError(null);
    try {
      await ensureSession();
      const { assessment } = await api.createAssessment();
      setActiveAssessment(assessment);
      setReports([]);
      setActiveReport(null);
      setAssessments((prev) => [assessment, ...prev]);
      setRoute("INTRO");
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Gagal memulai Salary Check.");
    }
  }

  async function handleStartSyntheticDemo() {
    setGlobalError(null);
    setBusyDemo(true);
    try {
      await ensureSession();
      const { assessment } = await api.createDemoAssessment();
      setActiveAssessment(assessment);
      setAssessments((prev) => [assessment, ...prev]);
      setRoute("PROCESSING");
      const { report, assessment: updated } = await api.analyzeAssessment(assessment.id);
      setActiveAssessment(updated);
      setReports([report]);
      setActiveReport(report);
      setAssessments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setRoute("RESULT");
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Gagal menjalankan demo sintetis.");
      setRoute("WELCOME");
    } finally {
      setBusyDemo(false);
    }
  }

  async function handleOpenAssessment(item: AssessmentRecord) {
    setGlobalError(null);
    try {
      const detail = await api.getAssessment(item.id);
      setActiveAssessment(detail.assessment);
      setReports(detail.reports);
      if (detail.assessment.status === "COMPLETED" && detail.reports.length > 0) {
        setActiveReport(detail.reports[0]);
        setRoute("RESULT");
      } else {
        setActiveReport(null);
        setRoute("WIZARD_PROFILE");
      }
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Gagal membuka asesmen.");
    }
  }

  async function handleDeleteAssessment(id: string) {
    setGlobalError(null);
    try {
      await api.deleteAssessment(id);
      setAssessments((prev) => prev.filter((a) => a.id !== id));
      if (activeAssessment?.id === id) {
        setActiveAssessment(null);
        setActiveReport(null);
        setReports([]);
        if (route === "RESULT" || route.startsWith("WIZARD_")) {
          setRoute("DASHBOARD");
        }
      }
      const unified = await integratedReportApi.getMyWorkLifeReport();
      setMyWorkLifeReport(unified);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Gagal menghapus asesmen.");
    }
  }

  const persistDraftNow = useCallback(async (draft: AssessmentRecord) => {
    setSavingState("SAVING");
    try {
      const { assessment: updated } = await api.updateAssessment(draft.id, {
        title: draft.title,
        profile: draft.profile,
        compensation: draft.compensation,
        comparisonReferences: draft.comparisonReferences,
      });
      setAssessments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setSavingState("SAVED");
    } catch {
      setSavingState("ERROR");
    }
  }, []);

  function updateDraftLocal(patch: {
    profile?: EmploymentProfile;
    compensation?: CompensationInput;
    comparisonReferences?: ComparisonReference[];
  }) {
    if (!activeAssessment) return;
    const nextTitle = patch.profile?.jobTitle
      ? `Salary Check · ${patch.profile.jobTitle}`
      : activeAssessment.title;
    const nextDraft: AssessmentRecord = {
      ...activeAssessment,
      ...patch,
      title: nextTitle,
    };
    setActiveAssessment(nextDraft);
    setSavingState("SAVING");

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      persistDraftNow(nextDraft);
    }, 500);
  }

  async function goToWizardStep(nextRoute: AppRoute) {
    if (activeAssessment) {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      await persistDraftNow(activeAssessment);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleAnalyze() {
    if (!activeAssessment) return;
    setGlobalError(null);
    setAnalyzing(true);
    try {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      await persistDraftNow(activeAssessment);
      setRoute("PROCESSING");
      const { report, assessment: updated } = await api.analyzeAssessment(activeAssessment.id);
      const { reports: allReports } = await api.listReports(activeAssessment.id);
      setActiveAssessment(updated);
      setReports(allReports);
      setActiveReport(report);
      setAssessments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      const unified = await integratedReportApi.getMyWorkLifeReport();
      setMyWorkLifeReport(unified);
      setRoute("RESULT");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Gagal menganalisis data.");
      setRoute("WIZARD_REVIEW");
    } finally {
      setAnalyzing(false);
    }
  }

  // -------------------------------------------------------------------------
  // Workplace Check Handlers
  // -------------------------------------------------------------------------
  async function handleStartNewWorkplaceCheck() {
    setGlobalError(null);
    setWorkplaceError(null);
    try {
      await ensureSession();
      const { session } = await workplaceApi.createSession();
      setActiveWorkplaceSession(session);
      setWorkplaceReports([]);
      setActiveWorkplaceReport(null);
      setWorkplaceAuditLogs([]);
      setWorkplaceSessions((prev) => [session, ...prev]);
      setWorkplaceStage("INTRO");
      setWorkplaceSavingState("IDLE");
      setRoute("WORKPLACE_FLOW");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Gagal memulai Workplace Check.");
    }
  }

  async function handleOpenWorkplaceSession(item: WorkplaceAssessmentSession) {
    setGlobalError(null);
    setWorkplaceError(null);
    try {
      const detail = await workplaceApi.getSession(item.id);
      setActiveWorkplaceSession(detail.session);
      setWorkplaceReports(detail.reports);
      setWorkplaceAuditLogs(detail.auditLogs);
      if (
        (detail.session.status === "COMPLETED" ||
          detail.session.status === "PARTIALLY_COMPLETED") &&
        detail.reports.length > 0
      ) {
        setActiveWorkplaceReport(detail.reports[0]);
        setWorkplaceStage("RESULT");
      } else {
        setActiveWorkplaceReport(null);
        setWorkplaceStage(detail.session.responses.length > 0 ? "QUESTIONS" : "INTRO");
      }
      setRoute("WORKPLACE_FLOW");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Gagal membuka sesi Workplace Check.");
    }
  }

  const persistWorkplaceDraftNow = useCallback(
    async (sessionId: string, responses: WorkplaceResponseItem[], currentQuestionIndex: number) => {
      setWorkplaceSavingState("SAVING");
      try {
        const { session: updated } = await workplaceApi.updateSession(sessionId, {
          responses,
          currentQuestionIndex,
        });
        setWorkplaceSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        setWorkplaceSavingState("SAVED");
      } catch {
        setWorkplaceSavingState("ERROR");
      }
    },
    []
  );

  async function handleUpdateWorkplaceResponses(
    responses: WorkplaceResponseItem[],
    currentQuestionIndex: number
  ) {
    if (!activeWorkplaceSession) return;
    const nextLocal: WorkplaceAssessmentSession = {
      ...activeWorkplaceSession,
      responses,
      currentQuestionIndex,
    };
    setActiveWorkplaceSession(nextLocal);
    setWorkplaceSavingState("SAVING");

    if (workplaceSaveTimerRef.current) clearTimeout(workplaceSaveTimerRef.current);
    workplaceSaveTimerRef.current = setTimeout(() => {
      persistWorkplaceDraftNow(nextLocal.id, responses, currentQuestionIndex);
    }, 300);
  }

  async function handleSubmitWorkplace(idempotencyKey: string) {
    if (!activeWorkplaceSession) return;
    setWorkplaceError(null);
    setWorkplaceSubmitting(true);
    try {
      if (workplaceSaveTimerRef.current) {
        clearTimeout(workplaceSaveTimerRef.current);
        workplaceSaveTimerRef.current = null;
      }
      await persistWorkplaceDraftNow(
        activeWorkplaceSession.id,
        activeWorkplaceSession.responses,
        activeWorkplaceSession.currentQuestionIndex
      );
      setWorkplaceStage("PROCESSING");
      const { report, session: updated } = await workplaceApi.submitSession(
        activeWorkplaceSession.id,
        idempotencyKey
      );
      const detail = await workplaceApi.getSession(updated.id);
      setActiveWorkplaceSession(detail.session);
      setWorkplaceReports(detail.reports);
      setWorkplaceAuditLogs(detail.auditLogs);
      setActiveWorkplaceReport(report);
      setWorkplaceSessions((prev) =>
        prev.map((s) => (s.id === detail.session.id ? detail.session : s))
      );
      const unified = await integratedReportApi.getMyWorkLifeReport();
      setMyWorkLifeReport(unified);
      setWorkplaceStage("RESULT");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setWorkplaceError(
        err instanceof Error ? err.message : "Gagal memproses Workplace Check."
      );
      setWorkplaceStage("REVIEW");
      throw err;
    } finally {
      setWorkplaceSubmitting(false);
    }
  }

  async function handleDeleteWorkplaceSession(id: string) {
    setGlobalError(null);
    try {
      await workplaceApi.deleteSession(id);
      setWorkplaceSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeWorkplaceSession?.id === id) {
        setActiveWorkplaceSession(null);
        setWorkplaceReports([]);
        setActiveWorkplaceReport(null);
        setWorkplaceAuditLogs([]);
        if (route === "WORKPLACE_FLOW") setRoute("DASHBOARD");
      }
      const unified = await integratedReportApi.getMyWorkLifeReport();
      setMyWorkLifeReport(unified);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Gagal menghapus sesi Workplace Check.");
    }
  }

  // -------------------------------------------------------------------------
  // Career Check Handlers
  // -------------------------------------------------------------------------
  async function handleStartNewCareerCheck() {
    setGlobalError(null);
    setCareerError(null);
    try {
      await ensureSession();
      const { session } = await careerApi.createSession();
      setActiveCareerSession(session);
      setCareerReports([]);
      setActiveCareerReport(null);
      setCareerSessions((prev) => [session, ...prev]);
      setCareerStage("INTRO");
      setCareerSavingState("IDLE");
      setRoute("CAREER_FLOW");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Gagal memulai Career Check.");
    }
  }

  async function handleOpenCareerSession(item: CareerAssessmentSession) {
    setGlobalError(null);
    setCareerError(null);
    try {
      const detail = await careerApi.getSession(item.id);
      setActiveCareerSession(detail.session);
      setCareerReports(detail.reports);
      const isLegacy = isArchivedCareerVersion(detail.session.questionnaireVersion);
      if (
        (detail.session.status === "COMPLETED" ||
          detail.session.status === "PARTIALLY_COMPLETED" ||
          isLegacy) &&
        detail.reports.length > 0
      ) {
        setActiveCareerReport(detail.reports[0]);
        setCareerStage("RESULT");
      } else {
        setActiveCareerReport(null);
        setCareerStage(detail.session.responses.length > 0 ? "QUESTIONS" : "INTRO");
      }
      setRoute("CAREER_FLOW");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Gagal membuka sesi Career Check.");
    }
  }

  const persistCareerDraftNow = useCallback(
    async (sessionId: string, responses: CareerResponseItem[], currentQuestionIndex: number) => {
      setCareerSavingState("SAVING");
      try {
        const { session: updated } = await careerApi.updateSession(sessionId, {
          responses,
          currentQuestionIndex,
        });
        setCareerSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        setCareerSavingState("SAVED");
      } catch {
        setCareerSavingState("ERROR");
      }
    },
    []
  );

  async function handleUpdateCareerResponses(
    responses: CareerResponseItem[],
    currentQuestionIndex: number
  ) {
    if (!activeCareerSession) return;
    if (isArchivedCareerVersion(activeCareerSession.questionnaireVersion)) return;

    const nextLocal: CareerAssessmentSession = {
      ...activeCareerSession,
      responses,
      currentQuestionIndex,
    };
    setActiveCareerSession(nextLocal);
    setCareerSavingState("SAVING");

    if (careerSaveTimerRef.current) clearTimeout(careerSaveTimerRef.current);
    careerSaveTimerRef.current = setTimeout(() => {
      persistCareerDraftNow(nextLocal.id, responses, currentQuestionIndex);
    }, 300);
  }

  // Konteks asesmen: status kerja (validasi populasi) dan aktivitas acuan. Menyimpan ke server lebih dulu;
  // server menolak penggantian aktivitas acuan setelah ada jawaban (hasil tidak boleh tercampur).
  async function handleUpdateCareerContext(payload: {
    workStatusId?: string;
    referenceActivityId?: string;
  }) {
    if (!activeCareerSession) return;
    setCareerError(null);
    try {
      const { session: updated } = await careerApi.updateSession(activeCareerSession.id, payload);
      setActiveCareerSession(updated);
      setCareerSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    } catch (err) {
      setCareerError(err instanceof Error ? err.message : "Gagal menyimpan konteks Career Check.");
    }
  }

  async function handleSubmitCareer(idempotencyKey: string) {
    if (!activeCareerSession) return;
    setCareerError(null);
    setCareerSubmitting(true);
    try {
      if (careerSaveTimerRef.current) {
        clearTimeout(careerSaveTimerRef.current);
        careerSaveTimerRef.current = null;
      }
      await persistCareerDraftNow(
        activeCareerSession.id,
        activeCareerSession.responses,
        activeCareerSession.currentQuestionIndex
      );
      setCareerStage("PROCESSING");
      const { report, session: updated } = await careerApi.submitSession(
        activeCareerSession.id,
        idempotencyKey
      );
      const detail = await careerApi.getSession(updated.id);
      setActiveCareerSession(detail.session);
      setCareerReports(detail.reports);
      setActiveCareerReport(report);
      setCareerSessions((prev) =>
        prev.map((s) => (s.id === detail.session.id ? detail.session : s))
      );
      const unified = await integratedReportApi.getMyWorkLifeReport();
      setMyWorkLifeReport(unified);
      setCareerStage("RESULT");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setCareerError(err instanceof Error ? err.message : "Gagal memproses Career Check.");
      setCareerStage("REVIEW");
      throw err;
    } finally {
      setCareerSubmitting(false);
    }
  }

  async function handleDeleteCareerSession(id: string) {
    setGlobalError(null);
    try {
      await careerApi.deleteSession(id);
      setCareerSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeCareerSession?.id === id) {
        setActiveCareerSession(null);
        setCareerReports([]);
        setActiveCareerReport(null);
        if (route === "CAREER_FLOW") setRoute("DASHBOARD");
      }
      const unified = await integratedReportApi.getMyWorkLifeReport();
      setMyWorkLifeReport(unified);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Gagal menghapus sesi Career Check.");
    }
  }

  // -------------------------------------------------------------------------
  // My Work Life Report Handler
  // -------------------------------------------------------------------------
  async function handleOpenMyWorkLifeReport() {
    setGlobalError(null);
    setLoadingMyWorkLife(true);
    try {
      await ensureSession();
      const unified = await integratedReportApi.getMyWorkLifeReport();
      setMyWorkLifeReport(unified);
      setRoute("MY_WORK_LIFE_REPORT");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : "Gagal memuat My Work Life Report."
      );
    } finally {
      setLoadingMyWorkLife(false);
    }
  }

  async function handleToggleConsent(consentType: ConsentType, granted: boolean) {
    await ensureSession();
    const { consent, effective } = await api.saveConsent({
      consentType,
      granted,
      consentVersion: "1.0",
    });
    setConsents((prev) => [consent, ...prev]);
    if (effective) {
      setEffectiveConsents(effective);
    }
  }

  // Shell navigation (sidebar / mobile tabs). Presentation wiring only.
  function handleShellNavigate(r: AppRoute) {
    setGlobalError(null);
    setRoute(r);
  }

  // Sidebar module entries: resume the module's session that is already open in this
  // browser session; otherwise start a new one exactly like the existing "Mulai" buttons.
  function handleNavigateModule(target: ModuleNavTarget) {
    setGlobalError(null);
    if (target === "SALARY") {
      if (activeAssessment) {
        setRoute(activeReport ? "RESULT" : "WIZARD_PROFILE");
      } else {
        void handleStartNewSalaryCheck();
      }
    } else if (target === "WORKPLACE") {
      if (activeWorkplaceSession) {
        setRoute("WORKPLACE_FLOW");
      } else {
        void handleStartNewWorkplaceCheck();
      }
    } else if (activeCareerSession) {
      setRoute("CAREER_FLOW");
    } else {
      void handleStartNewCareerCheck();
    }
  }

  const isWizard =
    route === "WIZARD_PROFILE" ||
    route === "WIZARD_COMPENSATION" ||
    route === "WIZARD_REFERENCES" ||
    route === "WIZARD_REVIEW";

  if (route === "SPLASH") {
    return (
      <WelcomeScreen
        onContinue={() => {
          try {
            window.sessionStorage.setItem(INTRO_SEEN_KEY, "true");
          } catch {
            // storage unavailable: splash stays a one-visit-only screen per tab session
          }
          setRoute("WELCOME");
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#fff7ec] text-slate-900 lg:pl-[272px]">
      <AppSidebar
        currentRoute={route}
        onNavigate={handleShellNavigate}
        onNavigateModule={handleNavigateModule}
        onOpenMyWorkLifeReport={handleOpenMyWorkLifeReport}
        user={user}
        onOpenAuthModal={() => setAuthModalOpen(true)}
      />
      <MobileHeader
        currentRoute={route}
        onNavigate={handleShellNavigate}
        user={user}
        onOpenAuthModal={() => setAuthModalOpen(true)}
      />
      <BackgroundMusicControl />

      <div className="flex min-h-screen flex-col pb-20 lg:pb-0">
      {globalError && (
        <div className="mx-auto max-w-6xl w-full px-4 sm:px-6 pt-4">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span>{globalError}</span>
            <button
              type="button"
              onClick={() => setGlobalError(null)}
              className="text-xs font-semibold underline cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {route === "WELCOME" && (
          <WelcomeView
            onStartSalaryCheck={handleStartNewSalaryCheck}
            onStartSyntheticDemo={handleStartSyntheticDemo}
            onStartWorkplaceCheck={handleStartNewWorkplaceCheck}
            onStartCareerCheck={handleStartNewCareerCheck}
            onGoDashboard={() => setRoute("DASHBOARD")}
            onOpenMyWorkLifeReport={handleOpenMyWorkLifeReport}
            busyDemo={busyDemo}
          />
        )}

        {route === "DASHBOARD" && (
          <DashboardView
            assessments={assessments}
            workplaceSessions={workplaceSessions}
            careerSessions={careerSessions}
            onStartSalaryCheck={handleStartNewSalaryCheck}
            onStartWorkplaceCheck={handleStartNewWorkplaceCheck}
            onStartCareerCheck={handleStartNewCareerCheck}
            onOpenMyWorkLifeReport={handleOpenMyWorkLifeReport}
            onOpenAssessment={handleOpenAssessment}
            onDeleteAssessment={handleDeleteAssessment}
            onOpenWorkplaceSession={handleOpenWorkplaceSession}
            onDeleteWorkplaceSession={handleDeleteWorkplaceSession}
            onOpenCareerSession={handleOpenCareerSession}
            onDeleteCareerSession={handleDeleteCareerSession}
            onOpenHistory={() => setRoute("HISTORY")}
          />
        )}

        {route === "INTRO" && (
          <SalaryIntroView
            onContinue={() => setRoute("WIZARD_PROFILE")}
            onBack={() => setRoute("DASHBOARD")}
          />
        )}

        {isWizard && activeAssessment && (
          <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-10">
            <WizardProgressBar
              currentRoute={route}
              onStepSelect={goToWizardStep}
              savingState={savingState}
            />

            {route === "WIZARD_PROFILE" && (
              <StepEmploymentProfile
                profile={activeAssessment.profile}
                onChange={(profile) => updateDraftLocal({ profile })}
                onNext={() => goToWizardStep("WIZARD_COMPENSATION")}
                onBack={() => setRoute("INTRO")}
              />
            )}

            {route === "WIZARD_COMPENSATION" && (
              <StepCompensation
                compensation={activeAssessment.compensation}
                employmentStatus={activeAssessment.profile.employmentStatus}
                onChange={(compensation) => updateDraftLocal({ compensation })}
                onNext={() => goToWizardStep("WIZARD_REFERENCES")}
                onBack={() => goToWizardStep("WIZARD_PROFILE")}
              />
            )}

            {route === "WIZARD_REFERENCES" && (
              <StepComparisonReferences
                references={activeAssessment.comparisonReferences}
                defaultBasis={activeAssessment.compensation.basis}
                defaultPeriod={activeAssessment.compensation.paymentFrequency}
                defaultJobFamily={activeAssessment.profile.jobFamily}
                onChange={(comparisonReferences) =>
                  updateDraftLocal({ comparisonReferences })
                }
                onNext={() => goToWizardStep("WIZARD_REVIEW")}
                onBack={() => goToWizardStep("WIZARD_COMPENSATION")}
              />
            )}

            {route === "WIZARD_REVIEW" && (
              <StepDataReview
                assessment={activeAssessment}
                onJumpToStep={goToWizardStep}
                onAnalyze={handleAnalyze}
                analyzing={analyzing}
              />
            )}
          </div>
        )}

        {route === "PROCESSING" && (
          <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
            <Loader2 className="h-10 w-10 text-blue-600 animate-spin mx-auto" />
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Menjalankan 8 Engine Analisis...
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Memvalidasi input, menormalisasi komponen tunai &amp; non-tunai, memisahkan
              kelompok sumber referensi, menghitung statistik deterministik, dan menyiapkan
              penjelasan terstruktur.
            </p>
          </div>
        )}

        {route === "RESULT" && activeAssessment && activeReport && (
          <SalaryReportView
            assessment={activeAssessment}
            reports={reports}
            activeReport={activeReport}
            onSelectReportVersion={(rep) => setActiveReport(rep)}
            onEditAssessment={() => setRoute("WIZARD_PROFILE")}
            onEditReferences={() => setRoute("WIZARD_REFERENCES")}
            onRecalculate={handleAnalyze}
            onDeleteAssessment={() => handleDeleteAssessment(activeAssessment.id)}
            recalculating={analyzing}
          />
        )}

        {route === "WORKPLACE_FLOW" && activeWorkplaceSession && (
          <WorkplaceCheckFlow
            session={activeWorkplaceSession}
            reports={workplaceReports}
            activeReport={activeWorkplaceReport}
            auditLogs={workplaceAuditLogs}
            stage={workplaceStage}
            savingState={workplaceSavingState}
            submitting={workplaceSubmitting}
            errorMessage={workplaceError}
            onStageChange={(st) => {
              setWorkplaceStage(st);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onUpdateResponses={handleUpdateWorkplaceResponses}
            onSubmitAssessment={handleSubmitWorkplace}
            onSelectReportVersion={(rep) => setActiveWorkplaceReport(rep)}
            onDeleteSession={() => handleDeleteWorkplaceSession(activeWorkplaceSession.id)}
            onBackToDashboard={() => setRoute("DASHBOARD")}
          />
        )}

        {route === "CAREER_FLOW" && activeCareerSession && (
          <CareerCheckFlow
            session={activeCareerSession}
            reports={careerReports}
            activeReport={activeCareerReport}
            stage={careerStage}
            savingState={careerSavingState}
            submitting={careerSubmitting}
            errorMessage={careerError}
            onStageChange={(st) => {
              setCareerStage(st);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onUpdateResponses={handleUpdateCareerResponses}
            onUpdateContext={handleUpdateCareerContext}
            onStartNewCareerCheck={handleStartNewCareerCheck}
            onSubmitAssessment={handleSubmitCareer}
            onSelectReportVersion={(rep) => setActiveCareerReport(rep)}
            onDeleteSession={() => handleDeleteCareerSession(activeCareerSession.id)}
            onBackToDashboard={() => setRoute("DASHBOARD")}
            onOpenMyWorkLifeReport={handleOpenMyWorkLifeReport}
          />
        )}

        {route === "MY_WORK_LIFE_REPORT" && (
          <MyWorkLifeReportView
            report={myWorkLifeReport}
            loading={loadingMyWorkLife}
            onRefresh={handleOpenMyWorkLifeReport}
            onBack={() => setRoute("DASHBOARD")}
            onStartSalaryCheck={handleStartNewSalaryCheck}
            onOpenSalaryReport={() => {
              if (myWorkLifeReport?.salary) {
                handleOpenAssessment(myWorkLifeReport.salary.session);
              }
            }}
            onStartWorkplaceCheck={handleStartNewWorkplaceCheck}
            onOpenWorkplaceReport={() => {
              if (myWorkLifeReport?.workplace) {
                handleOpenWorkplaceSession(myWorkLifeReport.workplace.session);
              }
            }}
            onStartCareerCheck={handleStartNewCareerCheck}
            onOpenCareerReport={() => {
              if (myWorkLifeReport?.career) {
                handleOpenCareerSession(myWorkLifeReport.career.session);
              }
            }}
          />
        )}

        {route === "HISTORY" && (
          <HistoryView
            assessments={assessments}
            workplaceSessions={workplaceSessions}
            careerSessions={careerSessions}
            onOpenAssessment={handleOpenAssessment}
            onDeleteAssessment={handleDeleteAssessment}
            onOpenWorkplaceSession={handleOpenWorkplaceSession}
            onDeleteWorkplaceSession={handleDeleteWorkplaceSession}
            onOpenCareerSession={handleOpenCareerSession}
            onDeleteCareerSession={handleDeleteCareerSession}
            onStartSalaryCheck={handleStartNewSalaryCheck}
          />
        )}

        {route === "PRIVACY" && (
          <PrivacyView
            user={user}
            consents={consents}
            effectiveConsents={effectiveConsents}
            health={health}
            onToggleConsent={handleToggleConsent}
            onOpenAuthModal={() => setAuthModalOpen(true)}
            onUpgradeGuest={handleUpgradeGuest}
            onExportData={handleExportData}
            onLogout={handleLogout}
            onDeleteAccount={handleDeleteAccount}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 px-4 sm:px-6 text-xs text-slate-500">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>
            D&apos;karyawans · Salary Check, Workplace Check &amp; Career Check untuk Karyawan
            Indonesia
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleOpenMyWorkLifeReport}
              className="hover:text-slate-900 cursor-pointer"
            >
              My Work Life Report
            </button>
            <button
              type="button"
              onClick={() => setRoute("PRIVACY")}
              className="hover:text-slate-900 cursor-pointer"
            >
              Privasi &amp; Consent
            </button>
            <button
              type="button"
              onClick={() => setRoute("HISTORY")}
              className="hover:text-slate-900 cursor-pointer"
            >
              Riwayat Laporan
            </button>
          </div>
        </div>
      </footer>

      </div>

      <MobileBottomNav
        currentRoute={route}
        onNavigate={handleShellNavigate}
        onNavigateModule={handleNavigateModule}
        onOpenMyWorkLifeReport={handleOpenMyWorkLifeReport}
      />

      <AuthModal
        open={authModalOpen}
        user={user}
        onClose={() => setAuthModalOpen(false)}
        onLogin={handleLogin}
        onRegister={handleRegister}
        onStartGuest={handleStartGuest}
        onLogout={handleLogout}
      />
    </div>
  );
}
