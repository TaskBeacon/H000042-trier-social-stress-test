import { set_trial_context, type TrialBuilder, type StimBank, type TaskSettings, type TrialSnapshot } from "psyflow-web";
import { stages, phases, durations, timeLabel } from "./utils";

function timedElapsed(snapshot: TrialSnapshot): number {
  return stages.reduce((sum, [phase]) => sum + Number(snapshot.units[phase].close_time), 0);
}

export function runTrial(trial: TrialBuilder, condition: string, {settings, stimBank}: {
  settings: TaskSettings; stimBank: StimBank;
}): TrialBuilder {
  const times = durations(settings);
  const demo = settings.preview_mode === "demo";
  const keys = [String(settings.response_key)];
  const codes = settings.triggers as Record<string, number>;
  const common = { trial_id: trial.trial_id, block_id: trial.block_id, condition_id: condition };
  const factors = { condition, block_idx: 0, block_num: 1 };
  const prompts = {
    prep_time: timeLabel(times[1], settings), speech_time: timeLabel(times[2], settings),
    start: Number(settings.arithmetic_start_number), step: Number(settings.arithmetic_step)
  };
  const fields = { ...factors, condition_id: condition, subject_id: settings.subject_id,
    run_mode: demo ? "demo" : "human", block_seed: settings.block_seed[0], schedule_seed: settings.block_seed[0] };
  for (const [key, value] of Object.entries(fields)) trial.setTrialState(key, value);

  const intro = trial.unit("instruction").addStim(stimBank.get_and_format("instruction_text", {
    session_note: String(demo ? settings.preview_note : settings.protocol_note)
  }));
  set_trial_context(intro, { ...common, phase: "instruction", valid_keys: keys, deadline_s: null,
    task_factors: {...factors, stage: "instruction"}, stim_id: "instruction_text" });
  intro.waitAndContinue({keys, onset_trigger: codes.instruction_onset}).to_dict();

  stages.forEach(([phase, , marker, text], i) => {
    const backdrop = i === 0 || i === 4 ? "fixation" : "panel";
    const duration = times[i];
    const unit = trial.unit(phase).addStim(stimBank.get(backdrop), stimBank.get_and_format(text, prompts),
      stimBank.get_and_format("phase_status", {index: i+1, duration: timeLabel(duration,settings)}));
    set_trial_context(unit, {...common, phase, valid_keys: [], deadline_s: duration,
      task_factors: { ...factors, stage: phase, duration_s: duration, stage_number: i+1,
        ...(phase === "mental_arithmetic" ? {arithmetic_start_number: prompts.start, arithmetic_step: prompts.step} : {}) },
      stim_id: [backdrop, text, "phase_status"].join("+") });
    unit.show({duration, onset_trigger: codes[marker]}).to_dict();
  });

  const end = trial.unit("good_bye").addStim((snapshot: TrialSnapshot) => stimBank.get_and_format("good_bye", {
    phase_count: stages.length, elapsed_seconds: Math.round(timedElapsed(snapshot))
  }));
  set_trial_context(end, { ...common, phase: "good_bye", valid_keys: keys, deadline_s: null,
    task_factors: {...factors, stage: "good_bye"}, stim_id: "good_bye" });
  end.waitAndContinue({keys, onset_trigger: codes.good_bye_onset}).to_dict();

  trial.finalize((snapshot, _runtime, helpers) => {
    const elapsed = Object.fromEntries(phases.map(p => [p, Number(snapshot.units[p].close_time)]));
    const total = phases.reduce((sum,p) => sum + elapsed[p],0);
    const summary = {phase_count: phases.length, timed_phase_count: stages.length, total_elapsed_s: total,
      total_elapsed_min: total/60, phase_elapsed_mean_s: total/phases.length, timed_elapsed_s: timedElapsed(snapshot),
      instruction_wait_s: elapsed.instruction, good_bye_elapsed_s: elapsed.good_bye,
      phase_sequence_json: JSON.stringify(phases), phase_elapsed_json: JSON.stringify(elapsed)};
    for (const [key, value] of Object.entries(summary)) helpers.setTrialState(key, value);
    for (const [phase, , , , field] of stages) helpers.setTrialState(field, elapsed[phase]);
  });
  return trial;
}
