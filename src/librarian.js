import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

export function walk(root, exts) {
  const out = [];
  const visit = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      if (name === 'node_modules' || name === '.git') continue;
      const p = join(dir, name);
      if (statSync(p).isDirectory()) visit(p);
      else if (exts.some(e => name.endsWith(e))) out.push(p);
    }
  };
  visit(root); return out;
}

export function extractExports(code) {
  const names = new Set();
  for (const m of code.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  for (const m of code.matchAll(/export\s*\{([^}]+)\}/g)) m[1].split(',').forEach(x => { const n = x.trim().split(/\s+as\s+/).pop(); if (n) names.add(n); });
  return [...names].sort();
}

export function extractCommands(code) {
  const m = code.match(/CLI_COMMANDS\s*=\s*\[([^\]]+)\]/);
  return m ? [...m[1].matchAll(/['"]([^'"]+)['"]/g)].map(x => x[1]) : [];
}

export function auditRepo(root) {
  const codeFiles = walk(root, ['.js', '.mjs', '.ts']);
  const docFiles = walk(root, ['.md']);
  const exportsSet = new Set(); let commands = [];
  for (const f of codeFiles) { const c = readFileSync(f, 'utf8'); extractExports(c).forEach(x => exportsSet.add(x)); commands = [...new Set([...commands, ...extractCommands(c)])]; }
  const findings = [];
  for (const f of docFiles) {
    const text = readFileSync(f, 'utf8'); const rel = relative(root, f);
    for (const m of text.matchAll(/`([A-Za-z_$][\w$]*)\(\)`/g)) {
      if (!exportsSet.has(m[1])) findings.push({ kind: 'stale-api', file: rel, detail: `${m[1]}() documented but not exported`, fix: `Replace with an exported API: ${[...exportsSet].join(', ') || 'none'}` });
    }
    for (const m of text.matchAll(/night-librarian\s+([a-z-]+)/g)) {
      if (commands.length && !commands.includes(m[1])) findings.push({ kind: 'stale-command', file: rel, detail: `command '${m[1]}' not in CLI_COMMANDS`, fix: `Use one of: ${commands.join(', ')}` });
    }
    for (const m of text.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
      const target = m[1].split('#')[0];
      if (target && !/^(https?:|mailto:)/.test(target) && !existsSync(resolve(f, '..', target))) findings.push({ kind: 'broken-link', file: rel, detail: `missing ${target}`, fix: 'Create the page or update the link' });
    }
  }
  const documented = docFiles.map(f => readFileSync(f, 'utf8')).join('\n');
  for (const name of exportsSet) if (!/^[A-Z][A-Z0-9_]+$/.test(name) && !documented.includes(name)) findings.push({ kind: 'undocumented-export', file: 'README.md', detail: `${name} exported but undocumented`, fix: `Add a usage example for ${name}()` });
  return { exports: [...exportsSet].sort(), commands, findings: findings.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))) };
}

export class NightShift {
  constructor({ repo, stateFile, logFile, now = () => new Date().toISOString() }) {
    this.repo = repo; this.stateFile = stateFile; this.logFile = logFile; this.now = now;
    this.state = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, 'utf8')) : { step: 0, done: [], audit: null };
  }
  save() { mkdirSync(resolve(this.stateFile, '..'), { recursive: true }); writeFileSync(this.stateFile, JSON.stringify(this.state, null, 2)); }
  log(agent, msg) { mkdirSync(resolve(this.logFile, '..'), { recursive: true }); const line = `${this.now()} [${agent}] ${msg}\n`; writeFileSync(this.logFile, existsSync(this.logFile) ? readFileSync(this.logFile,'utf8') + line : line); }
  async run({ crashAfterStep = -1 } = {}) {
    const steps = [
      ['Cataloguer', () => { this.state.audit = auditRepo(this.repo); return `catalogued ${this.state.audit.exports.length} exports, ${this.state.audit.commands.length} commands`; }],
      ['Proofreader', () => `found ${this.state.audit.findings.length} drift findings`],
      ['PatchScribe', () => { this.state.patches = this.state.audit.findings.map(f => ({ file: f.file, suggestion: f.fix })); return `drafted ${this.state.patches.length} reviewable patches (nothing auto-merged)`; }],
      ['MorningReporter', () => { this.state.report = this.morningReport(); return 'morning report ready'; }],
    ];
    while (this.state.step < steps.length) {
      const [agent, fn] = steps[this.state.step];
      const msg = fn(); this.state.done.push(agent); this.state.step += 1; this.save(); this.log(agent, msg);
      if (this.state.step === crashAfterStep) throw new Error('simulated pull-the-plug');
    }
    return this.state;
  }
  morningReport() {
    const f = this.state.audit?.findings ?? [];
    return ['# Morning report — Docs Drift Night Librarian', '', `Checked exports: ${(this.state.audit?.exports ?? []).join(', ') || 'none'}`, `Drift findings: ${f.length}`, ...f.map(x => `- [${x.kind}] ${x.file}: ${x.detail}. Fix: ${x.fix}`), '', 'Honest note: patches are drafts for human review; nothing was auto-merged overnight.'].join('\n');
  }
}
