// Career Check V1.4 — Decision Engine enam dimensi (Phase 4G Draft V2 §5–§8).
// Modul murni: tanpa I/O, tanpa AI, tanpa membaca Employment Profile. overall_score selalu null.
import {
  CAREER_V14_INTERPRETATION_VERSION,
  CAREER_V14_VERSION,
  V14_DIMENSIONS,
  V14_GROUP_OF,
  V14_ITEM_IDS,
  V14_OPTIONS,
  type V14DimensionCode,
  type V14Group,
  type V14Option,
} from "./careerV14Instrument.ts";

export type V14Status =
  | "DOMINAN_MENGGAMBARKAN"
  | "DOMINAN_KURANG_MENGGAMBARKAN"
  | "CAMPURAN"
  | "BELUM_CUKUP_GAMBARAN";

export interface V14AnswerInput {
  option: unknown;
  non_answer_reason?: string | null;
}

export interface V14EngineInput {
  assessment_id: string;
  instrument_version: string;
  answers: Record<string, V14AnswerInput>;
  reference_activity: { id: string; label: string };
  eligibility_confirmed: boolean;
  // Opak: tidak pernah dibaca oleh klasifikasi maupun narasi.
  employment_profile?: unknown;
}

export interface V14EvidenceEntry {
  item_id: string;
  option: V14Option | null;
  group: V14Group | null;
  is_minority: boolean;
}

export interface V14DimensionResult {
  dimension_code: V14DimensionCode;
  dimension_key: string;
  item_ids: string[];
  n_valid: number;
  status: V14Status;
  distribution: Record<V14Option, number>;
  group_counts: Record<V14Group, number>;
  narrative_eligible: boolean;
  evidence: V14EvidenceEntry[];
}

export interface V14InputWarning {
  item_id: string;
  code: "INVALID_VALUE" | "MISSING_KEY";
}

export interface V14EngineResult {
  assessment_id: string;
  instrument_version: string;
  interpretation_version: string;
  overall_score: null;
  dimensions: V14DimensionResult[];
  input_warnings: V14InputWarning[];
}

export interface V14EngineError {
  error_code:
    | "UNSUPPORTED_INSTRUMENT_VERSION"
    | "UNKNOWN_ITEM_ID"
    | "INVALID_INPUT";
  detail: string;
}

export type V14EngineOutcome =
  | { ok: true; result: V14EngineResult }
  | { ok: false; error: V14EngineError };

const isOption = (v: unknown): v is V14Option =>
  typeof v === "string" && (V14_OPTIONS as readonly string[]).includes(v);

/** Aturan §7: n<3 -> BELUM; selain itu mayoritas ketat; 2:2 (hanya n=4) -> CAMPURAN. */
export function classifyCounts(menggambarkan: number, kurang: number): V14Status {
  const n = menggambarkan + kurang;
  if (n < 3) return "BELUM_CUKUP_GAMBARAN";
  if (menggambarkan > kurang) return "DOMINAN_MENGGAMBARKAN";
  if (kurang > menggambarkan) return "DOMINAN_KURANG_MENGGAMBARKAN";
  return "CAMPURAN";
}

export function runCareerV14Engine(input: V14EngineInput): V14EngineOutcome {
  if (!input || typeof input !== "object" || typeof input.assessment_id !== "string" || !input.assessment_id) {
    return { ok: false, error: { error_code: "INVALID_INPUT", detail: "assessment_id wajib diisi." } };
  }
  if (input.instrument_version !== CAREER_V14_VERSION) {
    return {
      ok: false,
      error: {
        error_code: "UNSUPPORTED_INSTRUMENT_VERSION",
        detail: `Versi instrumen tidak didukung: ${String(input.instrument_version)}.`,
      },
    };
  }
  if (!input.answers || typeof input.answers !== "object" || Array.isArray(input.answers)) {
    return { ok: false, error: { error_code: "INVALID_INPUT", detail: "answers harus berupa objek." } };
  }
  const known = new Set(V14_ITEM_IDS);
  for (const key of Object.keys(input.answers)) {
    if (!known.has(key)) {
      return {
        ok: false,
        error: { error_code: "UNKNOWN_ITEM_ID", detail: `Kunci butir tidak dikenal: ${key}.` },
      };
    }
  }

  const warnings: V14InputWarning[] = [];
  const dimensions: V14DimensionResult[] = V14_DIMENSIONS.map((def) => {
    const dist: Record<V14Option, number> = { SANGAT: 0, CUKUP: 0, KURANG: 0, TIDAK: 0 };
    const grp: Record<V14Group, number> = { MENGGAMBARKAN: 0, KURANG_MENGGAMBARKAN: 0 };
    const slots: Array<{ id: string; option: V14Option | null; group: V14Group | null }> = [];

    for (const id of def.itemIds) {
      if (!Object.prototype.hasOwnProperty.call(input.answers, id)) {
        warnings.push({ item_id: id, code: "MISSING_KEY" });
        slots.push({ id, option: null, group: null });
        continue;
      }
      const raw = input.answers[id]?.option;
      if (isOption(raw)) {
        dist[raw] += 1;
        grp[V14_GROUP_OF[raw]] += 1;
        slots.push({ id, option: raw, group: V14_GROUP_OF[raw] });
      } else {
        // null = belum diisi / status khusus (bukan kesalahan). Nilai lain = data tidak valid.
        if (raw !== null && raw !== undefined) warnings.push({ item_id: id, code: "INVALID_VALUE" });
        slots.push({ id, option: null, group: null });
      }
    }

    const n = grp.MENGGAMBARKAN + grp.KURANG_MENGGAMBARKAN;
    const status = classifyCounts(grp.MENGGAMBARKAN, grp.KURANG_MENGGAMBARKAN);
    const majority: V14Group | null =
      status === "DOMINAN_MENGGAMBARKAN"
        ? "MENGGAMBARKAN"
        : status === "DOMINAN_KURANG_MENGGAMBARKAN"
          ? "KURANG_MENGGAMBARKAN"
          : null;

    return {
      dimension_code: def.code,
      dimension_key: def.key,
      item_ids: [...def.itemIds],
      n_valid: n,
      status,
      distribution: dist,
      group_counts: grp,
      narrative_eligible: n >= 3,
      evidence: slots.map((s) => ({
        item_id: s.id,
        option: s.option,
        group: s.group,
        is_minority: Boolean(majority && s.group && s.group !== majority),
      })),
    };
  });

  return {
    ok: true,
    result: {
      assessment_id: input.assessment_id,
      instrument_version: input.instrument_version,
      interpretation_version: CAREER_V14_INTERPRETATION_VERSION,
      overall_score: null,
      dimensions,
      input_warnings: warnings,
    },
  };
}
