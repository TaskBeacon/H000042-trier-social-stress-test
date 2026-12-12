# Trier Social Stress Test

![Maturity: draft](https://img.shields.io/badge/Maturity-draft-64748b?style=flat-square&labelColor=111827)

| Field | Value |
|---|---|
| Name | Trier Social Stress Test |
| Version | html (v0.1.0-dev) |
| URL / Repository | https://github.com/TaskBeacon/H000042-trier-social-stress-test |
| Short Description | Browser companion for the simulated interview sequence. |
| Created By | TaskBeacon psyflow-web py2js port |
| Modality | Behavior |
| Language | Chinese |

## Task Overview

This HTML companion mirrors `T000042-trier-social-stress-test`. It presents the instruction, baseline acclimation, speech preparation, speech delivery, mental arithmetic, recovery, and goodbye phases as one logical TSST trial.

## Alignment Notes

| Area | Web Alignment |
|---|---|
| Condition | Preserves the single `tsst` condition. |
| Stage order | Preserves `instruction -> baseline_acclimation -> speech_preparation -> speech_delivery -> mental_arithmetic -> recovery -> good_bye`. |
| Timing | Human mode uses 300/600/300/300/900 seconds. Demo mode explicitly shortens these to 2/3/2/2/3 seconds. |
| Social-evaluation display | Shows a generated static panel with no recording, live evaluation or speech scoring. |
| Data | Reduced output is one TSST row with elapsed seconds for each phase, total elapsed time, phase sequence, and phase elapsed JSON. |

Space confirms start and finish. Ctrl+Q interrupts the session. The one reduced row includes seven screens and their durations. Use `timed_elapsed_s` for the five timed phases and `total_elapsed_s` for all seven screens including both waits. No measure of actual speaking or stress is derived.

## Browser Notes

Fullscreen, preflight, force quit, and export controls are handled by the shared `psyflow-web` runner. The notification workflow is included and expects `TASKBEACON_ORG_DISPATCH_TOKEN` with access to `TaskBeacon/psyflow-web` and `Contents: Read and write`.

## Run

Open through the shared runner with:

`?task=H000042-trier-social-stress-test`
