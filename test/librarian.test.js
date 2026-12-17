import test from 'node:test'; import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { auditRepo, extractExports, NightShift } from '../src/librarian.js';
const repo = new URL('../fixtures/sample-repo', import.meta.url).pathname;
test('extracts exports', () => assert.deepEqual(extractExports('export function a(){} export const B=1;'), ['B','a']));
test('finds all drift kinds', () => { const kinds = new Set(auditRepo(repo).findings.map(f=>f.kind)); assert.deepEqual([...kinds].sort(), ['broken-link','stale-api','stale-command','undocumented-export']); });
test('pull-the-plug resumes without repeating done steps', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'librarian-'));
  const opts = { repo, stateFile: join(dir,'state.json'), logFile: join(dir,'night.log') };
  await assert.rejects(() => new NightShift(opts).run({ crashAfterStep: 2 }), /pull-the-plug/);
  const done = await new NightShift(opts).run();
  assert.deepEqual(done.done, ['Cataloguer','Proofreader','PatchScribe','MorningReporter']);
  assert.match(done.report, /nothing was auto-merged/);
});
test('audit is deterministic', () => assert.deepEqual(auditRepo(repo), auditRepo(repo)));
