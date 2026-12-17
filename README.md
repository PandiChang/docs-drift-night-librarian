# Docs Drift Night Librarian

WeMakeDevs **Night Shift** entry (Dec 17–23, 2026): a small night crew that hunts documentation drift while you sleep — stale API names, dead CLI commands, broken relative links/anchors and undocumented exports — then leaves reviewable patch drafts and an honest morning report. Nothing is auto-merged.

This is deliberately **not** a code-quality gate crew and not a package.json script-name checker: it diffs the *public surface* of a repo (exported APIs + declared `CLI_COMMANDS`) against what the docs promise.

## Agents
1. **Cataloguer** — inventories exported APIs (ESM + CommonJS, comments/strings/regex literals ignored) and declared CLI commands.
2. **Proofreader** — diffs README/docs against that catalogue: API-call mentions, `night-librarian <command>` mentions, inline/reference/image links and heading anchors.
3. **PatchScribe** — drafts a fix suggestion per finding (human review only).
4. **MorningReporter** — writes `runs/morning-report.md`, including what was *not* done.

Progress is checkpointed atomically to `runs/state.json` after every step with a timestamped `runs/night.log`, so the pull-the-plug test resumes without repeating finished work. A corrupt checkpoint is preserved as `state.json.corrupt` and the crew restarts instead of bricking.

## Run
```bash
npm test
node src/cli.js run --fresh --repo fixtures/sample-repo
# pull-the-plug demo:
node src/cli.js run --fresh --repo fixtures/sample-repo --crash-after 2   # exits 2, checkpoint saved
node src/cli.js run --repo fixtures/sample-repo                          # resumes at step 3
# overnight (6-hour span: 13 cycles, 30 minutes apart):
node src/cli.js run --fresh --repo <your-repo> --cycles 13 --interval-seconds 1800
```

Sample morning report: [`runs/morning-report.md`](runs/morning-report.md) · run log: [`runs/night.log`](runs/night.log)

## Library API
`NightShift` (checkpointed runner), `auditRepo` (one-shot audit), `extractExports`, `extractCommands`, `walk`, `stripCommentsAndStrings` — all exported from `src/librarian.js`.

## What it skips, on purpose
`node_modules`, `.git`, `dist`, `build`, `coverage`, `vendor`, `.next`, `target`, hidden directories and symlinks (broken links and loops must not kill an unattended run). External/scheme/absolute links are not judged. Detection is deterministic static analysis — no model guessing — so dynamic exports (`export default` anonymous, computed names) can be missed; the morning report says patches are drafts for exactly this reason.

## Night Shift compliance checklist
- [x] Public repo started during the hackathon; chore = docs drift (distinct from code-quality gate crews)
- [ ] Built with Tirion + SonarQube Cloud quality gate passing on main (connect repo, `/config vortex`) — `sonar-project.properties` is ready, gate not yet verified
- [ ] Agents on Omega (`@future-agi/omega-core/-sdk/-memory`) — checkpoint/log design mirrors Omega crash-safe workflow; wiring pending
- [ ] ≥6-hour unattended run log in `runs/` — `--cycles/--interval-seconds` mode is ready, long run not yet done
- [ ] ≤3-minute demo video (Tirion build + agents + pull-the-plug)
- [ ] Feedback form on Tirion and Omega

## Why trust it overnight
Deterministic audit, draft-only patches, atomic checkpoints with corrupt-state recovery, and a morning report that admits limits.
