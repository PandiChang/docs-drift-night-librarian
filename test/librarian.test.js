import test from 'node:test'; import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { auditRepo, extractCommands, extractExports, NightShift } from '../src/librarian.js';
const repo = new URL('../fixtures/sample-repo', import.meta.url).pathname;
function makeRepo(files) {
  const d = mkdtempSync(join(tmpdir(), 'librarian-'));
  for (const [p, c] of Object.entries(files)) { mkdirSync(join(d, p, '..'), { recursive: true }); writeFileSync(join(d, p), c); }
  return d;
}
const stateIn = () => { const dir = mkdtempSync(join(tmpdir(), 'librarian-state-')); return { stateFile: join(dir, 'state.json'), logFile: join(dir, 'night.log') }; };

test('extracts exports', () => assert.deepEqual(extractExports('export function a(){} export const B=1;'), ['B', 'a']));
test('export forms: default/var/abstract/interface/generator/destructure/re-export/CJS', () => {
  const code = 'export default function main(){} export var old=1; export abstract class Base{} export interface Cfg{} export function* gen(){} export const {alpha, beta: gamma}=o; export {x as alias} from "./x.js"; export * as ns from "./y.js"; exports.cjsFn=1; module.exports={shorthand};';
  assert.deepEqual(extractExports(code), ['Base', 'Cfg', 'alias', 'alpha', 'cjsFn', 'gamma', 'gen', 'main', 'ns', 'old', 'shorthand']);
});
test('comments, strings, templates and regex literals create no phantom exports', () => {
  const code = '// export function ghost(){}\nconst s="export const phantom=1"; const t=`export function fake(){}`; const r=/https?:\\/\\//; export function realFn(){}';
  assert.deepEqual(extractExports(code), ['realFn']);
});
test('multi-declarator exports', () => assert.deepEqual(extractExports('export const alpha=1, beta=2;'), ['alpha', 'beta']));
test('commands: multiline, comments ignored, bracket inside string', () => {
  assert.deepEqual(extractCommands("const CLI_COMMANDS=[\n'scan', /* 'purge' */ 'a]b',\n];"), ['scan', 'a]b']);
});
test('finds all drift kinds', () => { const kinds = new Set(auditRepo(repo).findings.map(f => f.kind)); assert.deepEqual([...kinds].sort(), ['broken-link', 'stale-api', 'stale-command', 'undocumented-export']); });
test('sample repo findings are exactly the planted drift', () => {
  assert.deepEqual(auditRepo(repo).findings.map(f => `${f.kind}:${f.detail}`), [
    'broken-link:missing docs/missing.md',
    'stale-api:legacyExport() documented but not exported',
    "stale-command:command 'purge' not in CLI_COMMANDS",
    'undocumented-export:exportCsv exported but undocumented',
  ]);
});
test('duplicate mentions dedupe; substring does not count as documented', () => {
  const d = makeRepo({ 'README.md': '`gone()` `gone()` parseInvoiceExtra', 'src/a.js': 'export function parseInvoice(){}' });
  assert.deepEqual(auditRepo(d).findings.map(f => f.kind), ['stale-api', 'undocumented-export']);
});
test('link forms: angle/title/encoded/schemes/absolute/reference/image/anchor', () => {
  const d = makeRepo({
    'README.md': '[a](<docs/my file.md>) [b](docs/enc%20file.md) [c](docs/page.md "T") [d](https://x.dev) [e](tel:+1) [f](/root.md) [g][ref] ![i](missing.png) [h](#real-heading) [bad](#nope)\n\n[ref]: docs/missing-ref.md\n## Real Heading',
    'docs/my file.md': '# x', 'docs/enc file.md': '# y', 'docs/page.md': '# z', 'src/a.js': 'export const CLI_COMMANDS=[];',
  });
  assert.deepEqual(auditRepo(d).findings.map(f => f.detail), ['missing #nope in README.md', 'missing docs/missing-ref.md', 'missing missing.png']);
});
test('broken symlink and symlink loop do not kill the audit; vendor/dist/hidden skipped', () => {
  const d = makeRepo({ 'README.md': 'aFn', 'src/a.js': 'export function aFn(){}', 'dist/b.js': 'export function distFn(){}', '.hidden/c.js': 'export function hiddenFn(){}' });
  symlinkSync(join(d, 'nope.js'), join(d, 'src/broken.js'));
  symlinkSync(d, join(d, 'src/loop'));
  assert.deepEqual(auditRepo(d).exports, ['aFn']);
});
test('missing repo is a clear error', () => assert.throws(() => auditRepo('/tmp/definitely-not-here-xyz'), /repo not found/));
test('pull-the-plug resumes without repeating done steps', async () => {
  const opts = { repo, ...stateIn() };
  await assert.rejects(() => new NightShift(opts).run({ crashAfterStep: 2 }), /pull-the-plug/);
  const done = await new NightShift(opts).run();
  assert.deepEqual(done.done, ['Cataloguer', 'Proofreader', 'PatchScribe', 'MorningReporter']);
  assert.match(done.report, /nothing was auto-merged/);
  assert.equal(done.patches.length, done.audit.findings.length);
});
test('corrupt or invalid checkpoint recovers instead of bricking', async () => {
  const opts = { repo, ...stateIn() };
  writeFileSync(opts.stateFile, '{corrupt');
  const recovered = await new NightShift(opts).run();
  assert.equal(recovered.step, 4); assert.equal(recovered.recoveredFromCorruptState, true);
  assert.ok(existsSync(`${opts.stateFile}.corrupt`));
  writeFileSync(opts.stateFile, JSON.stringify({ step: 99, done: [], audit: null }));
  assert.equal((await new NightShift(opts).run()).step, 4);
});
test('invalid crashAfterStep is rejected; completed run re-audits', async () => {
  const d = makeRepo({ 'README.md': '`aFn()`', 'src/a.js': 'export function aFn(){}' });
  const opts = { repo: d, ...stateIn() };
  await assert.rejects(() => new NightShift(opts).run({ crashAfterStep: 0 }), /crashAfterStep/);
  await assert.rejects(() => new NightShift(opts).run({ crashAfterStep: NaN }), /crashAfterStep/);
  await new NightShift(opts).run();
  writeFileSync(join(d, 'README.md'), '`aFn()` `newGone()`');
  const again = await new NightShift(opts).run();
  assert.deepEqual(again.audit.findings.map(f => f.detail), ['newGone() documented but not exported']);
});
test('audit is deterministic', () => assert.deepEqual(auditRepo(repo), auditRepo(repo)));
test('cycles repeat overnight and morning report is written to disk', async () => {
  const opts = { repo, ...stateIn() };
  const reportFile = join(opts.stateFile, '..', 'morning-report.md');
  const done = await new NightShift({ ...opts, reportFile }).run({ cycles: 3, intervalMs: 1 });
  assert.equal(done.cycle, 3);
  assert.ok(existsSync(reportFile));
  await assert.rejects(() => new NightShift(opts).run({ cycles: 0 }), /cycles/);
});
