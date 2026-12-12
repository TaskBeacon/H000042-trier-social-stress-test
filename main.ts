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
const TASK_DESCRIPTION = "模拟面试与心算。使用静态图片，不录音录像。";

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


    for (const [trialIndex, condition] of block.conditions.entries()) {
      const trial = new TrialBuilder({
        trial_id: next_trial_id(),
        block_id: blockId,
        trial_index: trialIndex,
        condition
      });
      runTrial(trial, String(condition), {settings, stimBank});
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
  const panel = new Image();
  panel.src = new URL("./assets/panel.png", import.meta.url).href;
  await panel.decode();
  if (parsed.stim_config.panel?.type !== "image") throw new Error("Missing interview panel");
  parsed.stim_config.panel.image = panel.src;
  const stimBank = new StimBank(parsed.stim_config);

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
