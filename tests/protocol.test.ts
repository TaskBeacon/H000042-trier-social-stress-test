import { expect, it } from "vitest";
import { parsePsyflowConfig, StimBank, TaskSettings, TrialBuilder } from "psyflow-web";
import config from "../config/config.yaml?raw";
import { runTrial } from "../src/run_trial";
import { durations, phases, timeLabel } from "../src/utils";

const parsed = parsePsyflowConfig(config, import.meta.url);
function makeSettings() {
  const settings = TaskSettings.from_dict(parsed.task_config);
  settings.triggers = parsed.trigger_config;
  return settings;
}
it("retains the 40 minute protocol outside demo mode", () => {
  const settings = makeSettings();
  expect(settings.block_seed).toEqual([42042]);
  expect(durations(settings)).toEqual([300, 600, 300, 300, 900]);
  expect(timeLabel(600, settings)).toBe("10 分钟");
  expect(timeLabel(300, settings)).toBe("5 分钟");
  settings.preview_mode = "demo";
  expect(durations(settings)).toEqual([2, 3, 2, 2, 3]);
});
it("uses one instruction, five timed stages and one exit", () => {
  const settings = makeSettings();
  const trial = new TrialBuilder({block_id:"block_00", trial_index:0, trial_id:1, condition:"tsst"});
  const {units} = runTrial(trial, "tsst", {settings,stimBank:new StimBank(parsed.stim_config)}).build();
  expect(units.map(u => u.unit_label)).toEqual(phases);
  expect(units.map(u => u.onset_trigger)).toEqual([21,22,23,24,25,26,30]);
  expect(units.filter(u => u.op === "wait_and_continue").map(u => u.unit_label)).toEqual(["instruction","good_bye"]);
  expect(units.every(u => u.export_to_reduced)).toBe(true);
});
it("rejects invalid durations and order", () => {
  const settings = makeSettings();
  settings.speech_duration_s = 0;
  expect(() => durations(settings)).toThrow();
  settings.speech_duration_s = 300;
  settings.phase_order = phases.slice(1);
  expect(() => durations(settings)).toThrow();
});
