import {
  TrialBuilder,
  set_trial_context,
  type StimBank,
  type TaskSettings,
  type TrialSnapshot
} from "psyflow-web";

import { parseCondition } from "./utils";

type TSSTSettings = TaskSettings &
  Record<string, unknown> & {
    baseline_duration_s?: number;
    speech_preparation_duration_s?: number;
    speech_duration_s?: number;
    mental_arithmetic_duration_s?: number;
    recovery_duration_s?: number;
    speech_preparation_minutes?: number;
    speech_minutes?: number;
    arithmetic_start_number?: number;
    arithmetic_step?: number;
    triggers?: Record<string, unknown>;
  };

type RunTrialOptions = {
  settings: TSSTSettings;
  stimBank: StimBank;
  blockIdx: number;
  blockSeed?: number;
};

const PANEL_STIMS = [
  "panel_backdrop",
  "judge_left_body",
  "judge_left_head",
  "judge_right_body",
  "judge_right_head",
  "camera_light",
  "camera_label"
];

const PHASE_SEQUENCE = [
  "instruction",
  "baseline_acclimation",
  "speech_preparation",
  "speech_delivery",
  "mental_arithmetic",
  "recovery",
  "good_bye"
];

function numberSetting(settings: TSSTSettings, key: string, fallback: number): number {
  const parsed = Number(settings[key]);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function elapsedFromSnapshot(snapshot: TrialSnapshot): Record<string, number> {
  const elapsed: Record<string, number> = {};
  for (const phase of PHASE_SEQUENCE) {
    const unit = snapshot.units[phase];
    if (!unit) {
      continue;
    }
    const duration = Number(unit.duration);
    elapsed[phase] = Number.isFinite(duration) ? Math.max(0, duration) : 0;
  }
  return elapsed;
}

function totalElapsedSeconds(snapshot: TrialSnapshot): number {
  return Object.values(elapsedFromSnapshot(snapshot)).reduce((sum, value) => sum + value, 0);
}

function addPanelScene(unit: ReturnType<TrialBuilder["unit"]>, stimBank: StimBank, textId: string): void {
  for (const stimId of PANEL_STIMS) {
    unit.addStim(stimBank.get(stimId));
  }
  unit.addStim(stimBank.get(textId));
}

export function runTrial(
  trial: TrialBuilder,
  condition: unknown,
  options: RunTrialOptions
): TrialBuilder {
  const conditionId = parseCondition(condition);
  const blockIdx = Number.isFinite(options.blockIdx) ? options.blockIdx : 0;
  const blockNum = blockIdx + 1;
  const blockId = trial.block_id ?? `block_${String(blockIdx).padStart(2, "0")}`;

  const baselineDuration = numberSetting(options.settings, "baseline_duration_s", 300);
  const prepDuration = numberSetting(options.settings, "speech_preparation_duration_s", 600);
  const speechDuration = numberSetting(options.settings, "speech_duration_s", 300);
  const mathDuration = numberSetting(options.settings, "mental_arithmetic_duration_s", 300);
  const recoveryDuration = numberSetting(options.settings, "recovery_duration_s", 900);

  trial.setTrialState("block_id", blockId);
  trial.setTrialState("block_idx", blockIdx);
  trial.setTrialState("block_num", blockNum);
  trial.setTrialState("condition", conditionId);
  trial.setTrialState("condition_id", conditionId);
  trial.setTrialState("block_seed", options.blockSeed ?? null);

  const instruction = trial.unit("instruction").addStim(options.stimBank.get("instruction_text"));
  set_trial_context(instruction, {
    trial_id: trial.trial_id,
    phase: "instruction",
    deadline_s: null,
    valid_keys: ["space"],
    block_id: blockId,
    condition_id: conditionId,
    task_factors: {
      stage: "instruction",
      condition: conditionId,
      block_idx: blockIdx,
      block_num: blockNum
    },
    stim_id: "instruction_text"
  });
  instruction.waitAndContinue({ keys: ["space"] });

  const baseline = trial
    .unit("baseline_acclimation")
    .addStim(options.stimBank.get("baseline_text"), options.stimBank.get("fixation"));
  set_trial_context(baseline, {
    trial_id: trial.trial_id,
    phase: "baseline_acclimation",
    deadline_s: baselineDuration,
    valid_keys: [],
    block_id: blockId,
    condition_id: conditionId,
    task_factors: {
      stage: "baseline_acclimation",
      condition: conditionId,
      duration_s: baselineDuration,
      block_idx: blockIdx,
      block_num: blockNum
    },
    stim_id: "baseline_text+fixation"
  });
  baseline.show({ duration: baselineDuration });

  const prep = trial.unit("speech_preparation");
  addPanelScene(prep, options.stimBank, "prep_text");
  set_trial_context(prep, {
    trial_id: trial.trial_id,
    phase: "speech_preparation",
    deadline_s: prepDuration,
    valid_keys: [],
    block_id: blockId,
    condition_id: conditionId,
    task_factors: {
      stage: "speech_preparation",
      condition: conditionId,
      duration_s: prepDuration,
      speech_preparation_minutes: options.settings.speech_preparation_minutes ?? 10,
      block_idx: blockIdx,
      block_num: blockNum
    },
    stim_id: `${PANEL_STIMS.join("+")}+prep_text`
  });
  prep.show({ duration: prepDuration });

  const speech = trial.unit("speech_delivery");
  addPanelScene(speech, options.stimBank, "speech_text");
  set_trial_context(speech, {
    trial_id: trial.trial_id,
    phase: "speech_delivery",
    deadline_s: speechDuration,
    valid_keys: [],
    block_id: blockId,
    condition_id: conditionId,
    task_factors: {
      stage: "speech_delivery",
      condition: conditionId,
      duration_s: speechDuration,
      speech_minutes: options.settings.speech_minutes ?? 5,
      block_idx: blockIdx,
      block_num: blockNum
    },
    stim_id: `${PANEL_STIMS.join("+")}+speech_text`
  });
  speech.show({ duration: speechDuration });

  const math = trial.unit("mental_arithmetic");
  addPanelScene(math, options.stimBank, "math_text");
  set_trial_context(math, {
    trial_id: trial.trial_id,
    phase: "mental_arithmetic",
    deadline_s: mathDuration,
    valid_keys: [],
    block_id: blockId,
    condition_id: conditionId,
    task_factors: {
      stage: "mental_arithmetic",
      condition: conditionId,
      duration_s: mathDuration,
      arithmetic_start_number: options.settings.arithmetic_start_number ?? 2043,
      arithmetic_step: options.settings.arithmetic_step ?? 17,
      block_idx: blockIdx,
      block_num: blockNum
    },
    stim_id: `${PANEL_STIMS.join("+")}+math_text`
  });
  math.show({ duration: mathDuration });

  const recovery = trial
    .unit("recovery")
    .addStim(options.stimBank.get("recovery_text"), options.stimBank.get("fixation"));
  set_trial_context(recovery, {
    trial_id: trial.trial_id,
    phase: "recovery",
    deadline_s: recoveryDuration,
    valid_keys: [],
    block_id: blockId,
    condition_id: conditionId,
    task_factors: {
      stage: "recovery",
      condition: conditionId,
      duration_s: recoveryDuration,
      block_idx: blockIdx,
      block_num: blockNum
    },
    stim_id: "recovery_text+fixation"
  });
  recovery.show({ duration: recoveryDuration });

  const goodbye = trial.unit("good_bye").addStim((snapshot) => {
    const totalElapsedMin = totalElapsedSeconds(snapshot) / 60;
    return options.stimBank.get_and_format("good_bye", {
      total_elapsed_min: totalElapsedMin,
      phase_count: PHASE_SEQUENCE.length
    });
  });
  set_trial_context(goodbye, {
    trial_id: trial.trial_id,
    phase: "good_bye",
    deadline_s: null,
    valid_keys: ["space"],
    block_id: blockId,
    condition_id: conditionId,
    task_factors: {
      stage: "good_bye",
      condition: conditionId,
      block_idx: blockIdx,
      block_num: blockNum
    },
    stim_id: "good_bye"
  });
  goodbye.waitAndContinue({ keys: ["space"] });

  trial.finalize((snapshot, _runtime, helpers) => {
    const phaseElapsed = elapsedFromSnapshot(snapshot);
    const totalElapsedS = Object.values(phaseElapsed).reduce((sum, value) => sum + value, 0);
    helpers.setTrialState("phase_count", PHASE_SEQUENCE.length);
    helpers.setTrialState("instruction_wait_s", phaseElapsed.instruction ?? 0);
    helpers.setTrialState("baseline_elapsed_s", phaseElapsed.baseline_acclimation ?? 0);
    helpers.setTrialState("speech_preparation_elapsed_s", phaseElapsed.speech_preparation ?? 0);
    helpers.setTrialState("speech_elapsed_s", phaseElapsed.speech_delivery ?? 0);
    helpers.setTrialState("mental_arithmetic_elapsed_s", phaseElapsed.mental_arithmetic ?? 0);
    helpers.setTrialState("recovery_elapsed_s", phaseElapsed.recovery ?? 0);
    helpers.setTrialState("good_bye_elapsed_s", phaseElapsed.good_bye ?? 0);
    helpers.setTrialState("total_elapsed_s", totalElapsedS);
    helpers.setTrialState("total_elapsed_min", totalElapsedS / 60);
    helpers.setTrialState("phase_sequence_json", JSON.stringify(PHASE_SEQUENCE));
    helpers.setTrialState("phase_elapsed_json", JSON.stringify(phaseElapsed));
    helpers.setTrialState(
      "phase_elapsed_mean_s",
      PHASE_SEQUENCE.length > 0 ? totalElapsedS / PHASE_SEQUENCE.length : 0
    );
  });

  return trial;
}

export { runTrial as run_trial };

export default runTrial;
