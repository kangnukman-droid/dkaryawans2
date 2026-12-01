// Validasi pembaruan sesi Career Check V1.4 di sisi server (populasi, aktivitas acuan terkunci, ID butir).
// Fungsi murni: dipakai route PUT /api/career/sessions/:id dan diuji langsung.
import { V14_ITEM_IDS } from "../../shared/careerV14Instrument.ts";
import {
  V14_INELIGIBLE_MESSAGE,
  V14_REFERENCE_LOCKED_MESSAGE,
  evaluateEligibility,
  findReferenceActivity,
} from "../../shared/careerV14Eligibility.ts";
import type {
  CareerAssessmentSession,
  CareerEligibility,
  CareerResponseItem,
} from "../../shared/careerTypes.ts";

export interface CareerUpdateInput {
  workStatusId?: string;
  referenceActivityId?: string;
  responses?: Array<{
    questionId: string;
    option: CareerResponseItem["option"];
    specialState: CareerResponseItem["specialState"];
    updatedAt?: string;
  }>;
}

export type CareerUpdateResolution =
  | { ok: false; status: 400 | 409; code: string; error: string }
  | {
      ok: true;
      workStatusId: string | null;
      eligibility: CareerEligibility | null;
      referenceActivity: { id: string; label: string } | null;
      responses: CareerResponseItem[] | undefined;
    };

export function resolveCareerSessionUpdate(
  existing: CareerAssessmentSession,
  input: CareerUpdateInput,
  nowIso: string = new Date().toISOString()
): CareerUpdateResolution {
  let workStatusId = existing.workStatusId ?? null;
  let eligibility: CareerEligibility | null = existing.eligibility ?? null;
  let referenceActivity = existing.referenceActivity ?? null;

  if (input.workStatusId !== undefined) {
    const ev = evaluateEligibility(input.workStatusId);
    if (ev.eligible === null) {
      return { ok: false, status: 400, code: "INVALID_WORK_STATUS", error: "Status kerja tidak dikenal." };
    }
    workStatusId = input.workStatusId;
    eligibility = ev.eligible ? "ELIGIBLE" : "INELIGIBLE";
  }

  if (input.referenceActivityId !== undefined) {
    const act = findReferenceActivity(input.referenceActivityId);
    if (!act) {
      return { ok: false, status: 400, code: "INVALID_REFERENCE_ACTIVITY", error: "Aktivitas acuan tidak dikenal." };
    }
    // Keputusan owner #8: terkunci begitu ada jawaban; ganti aktivitas = asesmen baru.
    if (existing.responses.length > 0 && referenceActivity && referenceActivity.id !== act.id) {
      return { ok: false, status: 409, code: "REFERENCE_ACTIVITY_LOCKED", error: V14_REFERENCE_LOCKED_MESSAGE };
    }
    referenceActivity = { id: act.id, label: act.label };
  }

  let responses: CareerResponseItem[] | undefined;
  if (input.responses !== undefined) {
    if (input.responses.length > 0) {
      if (eligibility === "INELIGIBLE") {
        return { ok: false, status: 409, code: "NOT_ELIGIBLE", error: V14_INELIGIBLE_MESSAGE };
      }
      if (eligibility !== "ELIGIBLE" || !referenceActivity) {
        return {
          ok: false,
          status: 409,
          code: "CONTEXT_REQUIRED",
          error: "Konfirmasi status kerja dan pilih aktivitas utama sebelum menjawab.",
        };
      }
      const known = new Set<string>(V14_ITEM_IDS);
      const ids = new Set<string>();
      for (const r of input.responses) {
        if (!known.has(r.questionId)) {
          return { ok: false, status: 400, code: "UNKNOWN_ITEM_ID", error: `ID pertanyaan tidak dikenal (${r.questionId}).` };
        }
        if (ids.has(r.questionId)) {
          return { ok: false, status: 400, code: "DUPLICATE_ITEM", error: `Jawaban ganda untuk ${r.questionId}.` };
        }
        ids.add(r.questionId);
      }
    }
    responses = input.responses.map((r) => ({
      questionId: r.questionId,
      option: r.option,
      specialState: r.specialState,
      updatedAt: r.updatedAt ?? nowIso,
    }));
  }

  return { ok: true, workStatusId, eligibility, referenceActivity, responses };
}
