import type { TaskSettings } from "psyflow-web";

export const stages = [
  ["baseline_acclimation", "baseline_duration_s", "baseline_onset", "baseline_text", "baseline_elapsed_s"],
  ["speech_preparation", "speech_preparation_duration_s", "prep_onset", "prep_text", "speech_preparation_elapsed_s"],
  ["speech_delivery", "speech_duration_s", "speech_onset", "speech_text", "speech_elapsed_s"],
  ["mental_arithmetic", "mental_arithmetic_duration_s", "math_onset", "math_text", "mental_arithmetic_elapsed_s"],
  ["recovery", "recovery_duration_s", "recovery_onset", "recovery_text", "recovery_elapsed_s"]
] as const;
export const phases = ["instruction", ...stages.map(s => s[0]), "good_bye"];

export function durations(settings: TaskSettings): number[] {
  if (JSON.stringify(settings.phase_order) !== JSON.stringify(phases) ||
      JSON.stringify(settings.conditions) !== '["tsst"]' || settings.total_blocks !== 1 ||
      settings.total_trials !== 1 || settings.trial_per_block !== 1 || settings.response_key !== "space" ||
      JSON.stringify(settings.key_list) !== '["space"]' ||
      !(Number(settings.arithmetic_step) > 0 && Number(settings.arithmetic_start_number) > Number(settings.arithmetic_step))) {
    throw new Error("Expected one fixed interview session with valid subtraction settings");
  }
  const times = settings.preview_mode === "demo" ? settings.demo_durations_s : stages.map(s => settings[s[1]]);
  if (!Array.isArray(times) || times.length !== stages.length || times.some(t => !Number.isFinite(t) || t <= 0)) {
    throw new Error("Expected five positive durations");
  }
  return times;
}

export function timeLabel(seconds: number, settings: TaskSettings): string {
  return seconds % 60 === 0 ? `${seconds / 60} ${settings.minute_unit}` : `${seconds} ${settings.second_unit}`;
}
