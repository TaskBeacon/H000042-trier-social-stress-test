export const DEFAULT_CONDITIONS = ["tsst"] as const;

function normalizeToken(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

export function parseCondition(condition: unknown): string {
  const raw =
    condition && typeof condition === "object"
      ? (condition as Record<string, unknown>).condition ??
        (condition as Record<string, unknown>).condition_id ??
        (condition as Record<string, unknown>).label
      : condition;
  const token = normalizeToken(raw);
  if (!token) {
    throw new Error("trial condition is missing a condition token");
  }
  return token;
}

function asNumber(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseJson(value: unknown): unknown {
  if (Array.isArray(value) || (value && typeof value === "object")) {
    return value;
  }
  if (value == null) {
    return null;
  }
  try {
    return JSON.parse(String(value));
  } catch {
    return null;
  }
}

function phaseElapsedValues(row: Record<string, unknown>): number[] {
  const payload = parseJson(row.phase_elapsed_json);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return [];
  }
  return Object.values(payload)
    .map(asNumber)
    .filter((value): value is number => value != null);
}

function phaseCount(row: Record<string, unknown>): number {
  const configured = asNumber(row.phase_count);
  if (configured != null) {
    return Math.floor(configured);
  }
  const sequence = parseJson(row.phase_sequence_json);
  if (Array.isArray(sequence)) {
    return sequence.length;
  }
  return phaseElapsedValues(row).length;
}

function totalElapsedSeconds(row: Record<string, unknown>): number {
  for (const key of ["total_elapsed_s", "elapsed_s", "trial_elapsed_s"]) {
    const value = asNumber(row[key]);
    if (value != null) {
      return value;
    }
  }
  const values = phaseElapsedValues(row);
  return values.reduce((sum, value) => sum + value, 0);
}

function summarize(rows: Array<Record<string, unknown>>): Record<string, number> {
  if (rows.length === 0) {
    return {
      trial_count: 0,
      phase_count: 0,
      total_elapsed_s: 0,
      total_elapsed_min: 0,
      mean_phase_elapsed_s: 0
    };
  }

  let totalElapsedS = 0;
  let maxPhaseCount = 0;
  for (const row of rows) {
    totalElapsedS = Math.max(totalElapsedS, totalElapsedSeconds(row));
    maxPhaseCount = Math.max(maxPhaseCount, phaseCount(row));
  }

  return {
    trial_count: rows.length,
    phase_count: maxPhaseCount,
    total_elapsed_s: totalElapsedS,
    total_elapsed_min: totalElapsedS / 60,
    mean_phase_elapsed_s: maxPhaseCount > 0 ? totalElapsedS / maxPhaseCount : 0
  };
}

export function summarizeBlock(
  reducedRows: Array<Record<string, unknown>>,
  blockId: string
): Record<string, number> {
  return summarize(reducedRows.filter((row) => String(row.block_id ?? "") === blockId));
}

export function summarizeOverall(reducedRows: Array<Record<string, unknown>>): Record<string, number> {
  return summarize(reducedRows);
}
