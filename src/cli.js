#!/usr/bin/env node
import { NightShift } from './librarian.js';
const args = process.argv.slice(2);
const get = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const repo = get('--repo', 'fixtures/sample-repo');
const shift = new NightShift({ repo, stateFile: get('--state', 'runs/state.json'), logFile: get('--log', 'runs/night.log') });
try {
  const state = await shift.run({ crashAfterStep: Number(get('--crash-after', -1)) });
  console.log(state.report);
} catch (e) {
  console.error(`${e.message}; checkpoint saved at step ${shift.state.step}. Re-run to resume.`);
  process.exitCode = 2;
}
