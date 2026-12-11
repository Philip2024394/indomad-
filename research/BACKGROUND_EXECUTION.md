# Background Execution — Honest Capability Statement

**Date:** 2026-12-11
**Scope:** What this research pipeline can and cannot do when no human is present. Written in response to the Founder's instruction: "Investigate genuine background execution … Do not install services, schedule external jobs, change startup settings or create paid infrastructure without approval."

Nothing was installed or changed on the host while writing this document. No paid service was configured. No new scheduled task was created on the machine. No existing startup entry was modified.

---

## 1. What actually runs when a Claude Code session is active
- A single Claude Code process in an interactive terminal on this Windows machine.
- The research is performed by Claude issuing WebSearch and WebFetch tool calls, writing files under `research/`, and running local Python scaffolding scripts.
- No separate agent processes exist. The "24-agent architecture" in `project_indoniseamade_directory_commercial_direction_2026_12_11.md` is a **conceptual team** describing responsibilities; it is not implemented as independent processes.
- Within a session, tool calls can run in parallel only when batched into a single assistant turn (e.g., several WebFetches in one message). There is no inter-turn background worker.

## 2. What continues after the Claude session ends
- **Nothing executes.** When this terminal closes or the Claude session terminates, the pipeline stops.
- Files on disk remain and can be read by the next session:
  - `register.jsonl` (append-only, 577 records)
  - `evidence-updates.jsonl` (6 amendments)
  - `queue.json` (new this batch, 348 pending)
  - `sources-log.jsonl` (39 entries)
  - `coverage.json`, `directory-drafts.jsonl`, `progress.md`, `sessions/`
- The next session resumes work by reading `queue.json.cursor` and `queue.json.pending_top_30`. State is **durable**; execution is **not**.

## 3. What stops when the computer sleeps or shuts down
- Everything stops. Windows sleep / hibernate / shutdown terminates the Claude Code process. There is no pre-existing scheduled task, service, or daemon associated with this research directory.
- A single existing listener was observed in `netstat` during the dev-server port check: `127.0.0.1:54388` (PID 4376) — unrelated to this pipeline.

## 4. Does the current environment support persistent process or scheduled execution?

The following mechanisms exist on this Windows host and could in principle schedule work, but installing or configuring any of them is **gated on the Founder's approval** per the instruction:

| Mechanism | Native to Windows? | Would it survive sleep/shutdown? | Currently used by this pipeline? |
|---|---|---|---|
| Windows Task Scheduler | Yes | Survives shutdown; resumes on next boot or missed-run-on-wake if configured | No |
| Scheduled PowerShell + a non-Claude Python script that re-runs discovery | Yes | Survives shutdown | No |
| A dedicated Windows Service | Yes | Survives shutdown | No |
| Claude Code background agents (`run_in_background` in Agent tool) | In-session only | Does NOT survive session end | No |
| `/loop` dynamic-mode `ScheduleWakeup` | In-session only | Does NOT survive session end | A dev-server port probe is scheduled for 23:39; it will not fire if the session has closed |
| Anthropic cloud scheduling (`/schedule`) | External | Survives this session; runs in Anthropic's cloud | No; would require Founder approval and raises its own compliance/governance questions (what credentials would it hold, what network boundary, what logs) |

The owner-stated honesty constraint already recorded in memory reads: *"Claude Max alone does not guarantee agents will keep executing after Claude closes, the computer sleeps or the session ends. True 24/7 operation requires an always-running execution environment and scheduling. For now, I would have Claude prove the research pipeline works reliably, processes existing records and saves its results before considering any separate background infrastructure. This avoids introducing running costs."*

**Conclusion.** The current environment supports persistent process / scheduled execution in principle, but no such mechanism is configured for this pipeline. Nothing in this batch was changed to enable one.

## 5. Could any existing free mechanism resume the work without new infrastructure?

Partial — and honestly limited:

- `queue.json` + `register.jsonl` + `evidence-updates.jsonl` + `sources-log.jsonl` are now a durable checkpoint. A new Claude session can read `queue.json.cursor.next_pending_candidate_id` and continue without re-discovering what was already done.
- This is **state persistence, not execution persistence.** The next human action is required to start a session; once started, Claude can process a batch worth of candidates and checkpoint again before exit.
- A human running `python _build_batch03.py`-style scaffolding scripts is also unblocked — they do not require Claude to be running.

What is NOT solved by this:
- Autonomous between-session discovery (no scheduler).
- Multi-day, multi-week, continuous enrichment (no background process).
- Timed polling of slow-updating sources like SILK/SVLK registries (no cron).

## 6. Would additional infrastructure or spending be required for genuine 24/7 operation?

Yes, honestly. Minimum options, ordered by cost/complexity:

1. **Free local**: Windows Task Scheduler + a Python runner that calls permitted public-source APIs (not Claude). Would process deterministic enrichment steps (SILK registry lookups, re-fetch own-sites for change-detection) but could not replicate Claude's judgement for primary-source extraction. Installs a new scheduled task — gated on approval.
2. **Free cloud (bounded)**: GitHub Actions on a cron trigger, running the same Python runner. Also free up to GitHub's monthly minutes. Would publish evidence to a private repo. Introduces a new remote execution surface — gated on approval, and would need a governance decision about where the research directory lives.
3. **Paid**: a small VM (Hetzner ≈ €4-5/mo, DigitalOcean $4-6/mo, Fly.io free tier up to a limit) running a worker that calls Anthropic's API directly. Would reproduce Claude-style judgement but incurs API cost per enrichment and introduces a running-cost line item. Gated on approval.
4. **Anthropic cloud `/schedule`**: in-platform scheduling that runs Claude-like tasks at fixed times. Simpler than option 3; costs attach to the Anthropic plan being used. Gated on approval.

No option is pursued in this batch. The purpose of this document is to be explicit about the gap between what "continuous" is being requested and what exists.

## 7. Session-close checkpoint protocol

Before exit, any session doing research in this directory should:

1. Append new amendments to `evidence-updates.jsonl` — never rewrite `register.jsonl`.
2. Append new candidate rows to `register.jsonl`.
3. Append fetch/search entries to `sources-log.jsonl`.
4. Re-run coverage recomputation (see the inline block at the bottom of `_build_batch03.py`).
5. Update `queue.json.cursor` and the `completed_this_session` / `blocked` arrays.
6. Append a per-batch session log under `sessions/`.
7. Refresh `progress.md`.

If any of steps 1-7 are incomplete at session close, the next session must treat that batch as **in progress** rather than completed.

## 8. Explicit non-actions in this batch
- No Windows service installed.
- No Windows scheduled task created.
- No GitHub Actions workflow created.
- No cloud VM provisioned.
- No Anthropic `/schedule` cron registered.
- No startup entry modified.
- No paid API subscribed.
- No commit, no push, no deploy, no production DB write.
