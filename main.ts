import {
  BlockUnit,
  StimBank,
  SubInfo,
  TaskSettings,
  TrialBuilder,
  mountTaskApp,
  next_trial_id,
  parsePsyflowConfig,
  reset_trial_counter,
  type CompiledTrial
} from "psyflow-web";

import { runTrial } from "./src/run_trial";

const TASK_ID = "H000042-trier-social-stress-test";
const TASK_NAME = "Trier Social Stress Test";
const TASK_DESCRIPTION = "Browser companion for the canonical T000042 Trier Social Stress Test.";

type TaskSettingsView = TaskSettings & Record<string, unknown>;

async function loadConfig() {
  const configUrl = new URL("./config/config.yaml", import.meta.url);
  const response = await fetch(configUrl);
  if (!response.ok) {
    throw new Error(`Failed to load config: ${response.status} ${response.statusText}`);
  }
  const yamlText = await response.text();
  return parsePsyflowConfig(yamlText, import.meta.url);
}

function resolveBlockSeed(settings: TaskSettingsView, blockIndex: number): number {
  const seeds = Array.isArray(settings.block_seed) ? settings.block_seed : [];
  const candidate = seeds[blockIndex];
  if (candidate != null && Number.isFinite(Number(candidate))) {
    return Number(candidate);
  }
  const fallback = Number(settings.overall_seed ?? 42042);
  return Number.isFinite(fallback) ? fallback : blockIndex + 1;
}

function buildTrials(settings: TaskSettingsView, stimBank: StimBank): CompiledTrial[] {
  reset_trial_counter();
  const totalBlocks = Math.max(1, Number(settings.total_blocks ?? 1));
  const trials: CompiledTrial[] = [];

  for (let blockIdx = 0; blockIdx < totalBlocks; blockIdx += 1) {
    const blockId = `block_${String(blockIdx).padStart(2, "0")}`;
    const block = new BlockUnit({
      block_id: blockId,
      block_idx: blockIdx,
      settings
    }).generate_conditions();
    const blockSeed = resolveBlockSeed(settings, blockIdx);

    for (const [trialIndex, condition] of block.conditions.entries()) {
      const trial = new TrialBuilder({
        trial_id: next_trial_id(),
        block_id: blockId,
        trial_index: trialIndex,
        condition
      });
      runTrial(trial, condition, {
        settings,
        stimBank,
        blockIdx,
        blockSeed
      });
      trials.push(trial.build());
    }
  }

  return trials;
}

export async function main(root: HTMLElement): Promise<unknown> {
  const parsed = await loadConfig();
  const settings = TaskSettings.from_dict(parsed.task_config) as TaskSettingsView;
  settings.triggers = parsed.trigger_config;

  const subInfo = new SubInfo(parsed.subform_config);
  const stimBank = new StimBank(parsed.stim_config);

  if (Boolean(settings.voice_enabled)) {
    const voiceName =
      typeof settings.voice_name === "string" && settings.voice_name.trim().length > 0
        ? settings.voice_name
        : "zh-CN-YunyangNeural";
    stimBank.convert_to_voice("instruction_text", {
      voice: voiceName,
      fallbackToSpeech: true
    });
  }

  return mountTaskApp({
    root,
    task_id: TASK_ID,
    task_name: TASK_NAME,
    task_description: TASK_DESCRIPTION,
    settings,
    subInfo,
    stimBank,
    buildTrials: () => buildTrials(settings, stimBank)
  });
}

export default main;
