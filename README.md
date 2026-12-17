# Docs Drift Night Librarian

WeMakeDevs **Night Shift** entry (Dec 17–23, 2026): a small night crew that hunts documentation drift while you sleep — stale API names, dead CLI commands, broken relative links and undocumented exports — then leaves reviewable patch drafts and an honest morning report. Nothing is auto-merged.

## Agents
1. **Cataloguer** — inventories exported APIs and declared CLI commands.
2. **Proofreader** — diffs README/docs against that catalogue.
3. **PatchScribe** — drafts a fix suggestion per finding (human review only).
4. **MorningReporter** — writes the handover report, including what was *not* done.

Progress is checkpointed to `runs/state.json` after every step with a timestamped `runs/night.log`, so the pull-the-plug test resumes without repeating finished work.

## Run
```bash
npm test
node src/cli.js run --repo fixtures/sample-repo
# pull-the-plug demo:
node src/cli.js run --repo fixtures/sample-repo --crash-after 2   # exits 2, checkpoint saved
node src/cli.js run --repo fixtures/sample-repo                   # resumes at step 3
```

## Night Shift compliance checklist
- [x] Public repo started during the hackathon; chore = docs drift (distinct from code-quality gate crews)
- [ ] Built with Tirion + SonarQube Cloud quality gate passing on main (connect repo, `/config vortex`)
- [ ] Agents on Omega (`@future-agi/omega-core/-sdk/-memory`) — checkpoint/log design mirrors Omega crash-safe workflow; wiring pending
- [ ] ≥6-hour unattended run log in `runs/`
- [ ] ≤3-minute demo video (Tirion build + agents + pull-the-plug)
- [ ] Feedback form on Tirion and Omega

## Why trust it overnight
Deterministic audit (no model guessing for detection), draft-only patches, checkpointed steps, and a morning report that admits limits.
