import type { AssessmentRecord, SalaryReport } from "../shared/types.ts";
import type {
  WorkplaceAssessmentSession,
  WorkplaceAuditEntry,
  WorkplaceReport,
  WorkplaceResponseItem,
} from "../shared/workplaceTypes.ts";
import type {
  CareerAssessmentSession,
  CareerReport,
  CareerResponseItem,
} from "../shared/careerTypes.ts";
import type { ModuleCompletionSummary } from "../shared/myWorkLifeEvaluator.ts";
import { api } from "./api.ts";

export interface MyWorkLifeReportResponse {
  completedCount: number;
  totalModules: number;
  isComplete: boolean;
  completedModules: {
    salary: boolean;
    workplace: boolean;
    career: boolean;
  };
  moduleSummaries?: {
    salary: ModuleCompletionSummary;
    workplace: ModuleCompletionSummary;
    career: ModuleCompletionSummary;
  };
  salary: { session: AssessmentRecord; report: SalaryReport } | null;
  workplace: { session: WorkplaceAssessmentSession; report: WorkplaceReport } | null;
  career: { session: CareerAssessmentSession; report: CareerReport } | null;
  legacyCareerArchive?: { session: CareerAssessmentSession; report: CareerReport } | null;
  generatedAt: string;
}

async function authedRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const token = api.getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...init,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === "string"
        ? data.error
        : `Permintaan gagal (${res.status}).`;
    const err = new Error(message) as Error & { status?: number; payload?: unknown };
    err.status = res.status;
    err.payload = data;
    throw err;
  }

  return data as T;
}

export const workplaceApi = {
  listSessions(): Promise<{ sessions: WorkplaceAssessmentSession[] }> {
    return authedRequest("/api/workplace/sessions");
  },

  createSession(title?: string): Promise<{ session: WorkplaceAssessmentSession }> {
    return authedRequest("/api/workplace/sessions", {
      method: "POST",
      body: JSON.stringify(title ? { title } : {}),
    });
  },

  getSession(id: string): Promise<{
    session: WorkplaceAssessmentSession;
    reports: WorkplaceReport[];
    auditLogs: WorkplaceAuditEntry[];
  }> {
    return authedRequest(`/api/workplace/sessions/${id}`);
  },

  updateSession(
    id: string,
    payload: {
      title?: string;
      currentQuestionIndex?: number;
      responses?: WorkplaceResponseItem[];
    }
  ): Promise<{ session: WorkplaceAssessmentSession }> {
    return authedRequest(`/api/workplace/sessions/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  deleteSession(id: string): Promise<{ deleted: boolean; sessionId: string }> {
    return authedRequest(`/api/workplace/sessions/${id}`, { method: "DELETE" });
  },

  submitSession(
    id: string,
    idempotencyKey: string
  ): Promise<{
    report: WorkplaceReport;
    session: WorkplaceAssessmentSession;
    idempotentHit: boolean;
  }> {
    return authedRequest(`/api/workplace/sessions/${id}/submit`, {
      method: "POST",
      body: JSON.stringify({ idempotencyKey }),
    });
  },
};

export const careerApi = {
  listSessions(): Promise<{ sessions: CareerAssessmentSession[] }> {
    return authedRequest("/api/career/sessions");
  },

  createSession(title?: string): Promise<{ session: CareerAssessmentSession }> {
    return authedRequest("/api/career/sessions", {
      method: "POST",
      body: JSON.stringify(title ? { title } : {}),
    });
  },

  getSession(id: string): Promise<{
    session: CareerAssessmentSession;
    reports: CareerReport[];
  }> {
    return authedRequest(`/api/career/sessions/${id}`);
  },

  updateSession(
    id: string,
    payload: {
      title?: string;
      currentQuestionIndex?: number;
      responses?: CareerResponseItem[];
      workStatusId?: string;
      referenceActivityId?: string;
    }
  ): Promise<{ session: CareerAssessmentSession }> {
    return authedRequest(`/api/career/sessions/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  deleteSession(id: string): Promise<{ deleted: boolean; sessionId: string }> {
    return authedRequest(`/api/career/sessions/${id}`, { method: "DELETE" });
  },

  submitSession(
    id: string,
    idempotencyKey: string
  ): Promise<{
    report: CareerReport;
    session: CareerAssessmentSession;
    idempotentHit: boolean;
  }> {
    return authedRequest(`/api/career/sessions/${id}/submit`, {
      method: "POST",
      body: JSON.stringify({ idempotencyKey }),
    });
  },
};

export const integratedReportApi = {
  getMyWorkLifeReport(): Promise<MyWorkLifeReportResponse> {
    return authedRequest("/api/my-work-life-report");
  },
};
