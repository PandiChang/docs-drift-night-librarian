#!/usr/bin/env node
import { NightShift } from './librarian.js';

const USAGE = `Usage: node src/cli.js run [--repo <dir>] [--state <file>] [--log <file>] [--report <file>] [--fresh] [--crash-after <1-4>] [--cycles <n>] [--interval-seconds <n>]
  --fresh             ignore any checkpoint and start a new night
  --crash-after       simulate pull-the-plug after that step (checkpoint is saved)
  --cycles/--interval-seconds  repeat the audit overnight, e.g. --cycles 13 --interval-seconds 1800 spans 6 hours`;
const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) { console.log(USAGE); process.exit(0); }
if (args[0] !== 'run') { console.error(USAGE); process.exit(2); }
const VALUE_FLAGS = new Set(['--repo', '--state', '--log', '--report', '--crash-after', '--cycles', '--interval-seconds']);
const opts = {};
for (let i = 1; i < args.length; i++) {
  const a = args[i];
  if (a === '--fresh') opts.fresh = true;
  else if (VALUE_FLAGS.has(a)) {
    if (i + 1 >= args.length || args[i + 1].startsWith('--')) { console.error(`missing value for ${a}\n${USAGE}`); process.exit(2); }
    opts[a.slice(2)] = args[++i];
  } else { console.error(`unknown argument: ${a}\n${USAGE}`); process.exit(2); }
}
const shift = new NightShift({ repo: opts.repo ?? 'fixtures/sample-repo', stateFile: opts.state ?? 'runs/state.json', logFile: opts.log ?? 'runs/night.log', reportFile: opts.report ?? 'runs/morning-report.md' });
try {
  const crashAfterStep = opts['crash-after'] === undefined ? -1 : Number(opts['crash-after']);
  const state = await shift.run({ crashAfterStep, fresh: Boolean(opts.fresh), cycles: opts.cycles === undefined ? 1 : Number(opts.cycles), intervalMs: (opts['interval-seconds'] === undefined ? 0 : Number(opts['interval-seconds'])) * 1000 });
  console.log(state.report);
} catch (e) {
  const hint = shift.state.step > 0 && shift.state.step < 4 ? `; checkpoint saved at step ${shift.state.step}. Re-run to resume.` : '';
  console.error(`${e.message}${hint}`);
  process.exitCode = 2;
}
