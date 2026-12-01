import type {
  AssessmentRecord,
  ComparisonReference,
  CompensationInput,
  ConsentRecord,
  ConsentType,
  EffectiveConsentMap,
  EmploymentProfile,
  EngineEnvelope,
  InputEngineOutput,
  SalaryReport,
  UserAccount,
} from "../shared/types.ts";

export interface AuthResponse {
  token: string;
  user: UserAccount;
}

export interface HealthResponse {
  ok: boolean;
  persistenceMode?: string;
  storageMode: string;
  storageLabel: string;
  productionReadyPersistence?: boolean;
  supabaseConfigured?: boolean;
  supabaseConnected?: boolean;
  authSecretConfigured?: boolean;
  orchestratorVersion: string;
  aiConfigured: boolean;
  careerV2ApprovedBankAvailable?: boolean;
  careerExternalOutlookConfigured?: boolean;
}

class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
  }

  getToken(): string | null {
    return this.token;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(init?.headers as Record<string, string> | undefined),
    };
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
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
      throw new Error(message);
    }
    return data as T;
  }

  health(): Promise<HealthResponse> {
    return this.request("/api/health");
  }

  startGuestSession(): Promise<AuthResponse> {
    return this.request("/api/auth/guest", { method: "POST" });
  }

  register(payload: {
    email: string;
    password: string;
    displayName: string;
  }): Promise<AuthResponse> {
    return this.request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return this.request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  logout(): Promise<{ loggedOut: boolean }> {
    return this.request("/api/auth/logout", { method: "POST" });
  }

  upgradeGuest(payload: {
    email: string;
    password: string;
    displayName: string;
  }): Promise<AuthResponse> {
    return this.request("/api/auth/upgrade-guest", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  exportAccountData(): Promise<Record<string, unknown>> {
    return this.request("/api/auth/export");
  }

  deleteAccount(confirmPhrase: "HAPUS AKUN SAYA"): Promise<{ deleted: boolean }> {
    return this.request("/api/auth/account", {
      method: "DELETE",
      body: JSON.stringify({ confirmPhrase }),
    });
  }

  listAssessments(): Promise<{ assessments: AssessmentRecord[] }> {
    return this.request("/api/assessments");
  }

  createAssessment(payload?: {
    title?: string;
    profile?: EmploymentProfile;
    compensation?: CompensationInput;
    comparisonReferences?: ComparisonReference[];
  }): Promise<{ assessment: AssessmentRecord }> {
    return this.request("/api/assessments", {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    });
  }

  createDemoAssessment(): Promise<{ assessment: AssessmentRecord }> {
    return this.request("/api/assessments/demo", { method: "POST" });
  }

  getAssessment(id: string): Promise<{
    assessment: AssessmentRecord;
    reports: SalaryReport[];
  }> {
    return this.request(`/api/assessments/${id}`);
  }

  updateAssessment(
    id: string,
    payload: {
      title?: string;
      profile?: EmploymentProfile;
      compensation?: CompensationInput;
      comparisonReferences?: ComparisonReference[];
    }
  ): Promise<{ assessment: AssessmentRecord }> {
    return this.request(`/api/assessments/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  deleteAssessment(id: string): Promise<{ deleted: boolean; assessmentId: string }> {
    return this.request(`/api/assessments/${id}`, { method: "DELETE" });
  }

  reviewAssessment(id: string): Promise<{ inputReview: EngineEnvelope<InputEngineOutput> }> {
    return this.request(`/api/assessments/${id}/review`, { method: "POST" });
  }

  analyzeAssessment(id: string): Promise<{
    report: SalaryReport;
    assessment: AssessmentRecord;
  }> {
    return this.request(`/api/assessments/${id}/analyze`, { method: "POST" });
  }

  listReports(id: string): Promise<{ reports: SalaryReport[] }> {
    return this.request(`/api/assessments/${id}/reports`);
  }

  listConsents(): Promise<{ consents: ConsentRecord[]; effective?: EffectiveConsentMap }> {
    return this.request("/api/consents");
  }

  saveConsent(payload: {
    consentType: ConsentType;
    granted: boolean;
    consentVersion: string;
  }): Promise<{ consent: ConsentRecord; effective?: EffectiveConsentMap }> {
    return this.request("/api/consents", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }
}

export const api = new ApiClient();
