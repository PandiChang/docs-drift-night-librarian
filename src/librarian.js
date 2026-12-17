import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', 'vendor', '.next', 'target']);
const AGENTS = ['Cataloguer', 'Proofreader', 'PatchScribe', 'MorningReporter'];
const isConstant = (n) => /^[A-Z][A-Z0-9_]*$/.test(n);

export function walk(root, exts) {
  const out = [];
  const visit = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.isSymbolicLink()) continue; // broken links / loops must not kill the night run
      const p = join(dir, entry.name);
      if (entry.isDirectory()) { if (!SKIP_DIRS.has(entry.name) && !entry.name.startsWith('.')) visit(p); }
      else if (entry.isFile() && exts.some(e => entry.name.endsWith(e))) out.push(p);
    }
  };
  visit(root); return out;
}

// Blank comments and string/template literals (length preserved) so examples
// inside them are never mistaken for real exports or commands.
export function stripCommentsAndStrings(code) {
  let out = '', i = 0;
  while (i < code.length) {
    const two = code.slice(i, i + 2);
    if (two === '//') { while (i < code.length && code[i] !== '\n') { out += ' '; i++; } }
    else if (two === '/*') { const end = code.indexOf('*/', i + 2); const stop = end < 0 ? code.length : end + 2; while (i < stop) { out += code[i] === '\n' ? '\n' : ' '; i++; } }
    else if (code[i] === '/' && /(^|[=(,:[!&|?{};]|\breturn)\s*$/.test(out)) {
      // regex literal: blank it so // or quotes inside cannot start a comment/string
      out += ' '; i++; let inClass = false;
      while (i < code.length && code[i] !== '\n') {
        if (code[i] === '\\') { out += '  '; i += 2; continue; }
        if (code[i] === '[') inClass = true; if (code[i] === ']') inClass = false;
        const done = code[i] === '/' && !inClass; out += ' '; i++; if (done) break;
      }
      while (i < code.length && /[a-z]/i.test(code[i])) { out += ' '; i++; }
    }
    else if (code[i] === "'" || code[i] === '"' || code[i] === '`') {
      const q = code[i]; out += q; i++;
      while (i < code.length && code[i] !== q) { if (code[i] === '\\') { out += '  '; i += 2; } else { out += code[i] === '\n' ? '\n' : ' '; i++; } }
      if (i < code.length) { out += q; i++; }
    } else { out += code[i]; i++; }
  }
  return out;
}

export function extractExports(code) {
  const clean = stripCommentsAndStrings(code);
  const names = new Set();
  const decl = /export\s+(?:default\s+)?(?:declare\s+)?(?:abstract\s+)?(?:async\s+)?(?:function\*?|class|const|let|var|interface|type|enum)\s+([A-Za-z_$][\w$]*)/g;
  for (const m of clean.matchAll(decl)) names.add(m[1]);
  for (const m of clean.matchAll(/export\s+(?:const|let|var)\s*[{[]([^}\]]+)[}\]]/g)) {
    for (const part of m[1].split(',')) {
      const n = part.trim().split(/[:=]/).pop()?.trim().replace(/^\.\.\./, '');
      if (/^[A-Za-z_$][\w$]*$/.test(n)) names.add(n);
    }
  }
  for (const m of clean.matchAll(/export\s+(?:type\s+)?\{([^}]+)\}/g)) {
    m[1].split(',').forEach(x => { const n = x.trim().replace(/^type\s+/, '').split(/\s+as\s+/).pop(); if (/^[A-Za-z_$][\w$]*$/.test(n)) names.add(n); });
  }
  for (const m of clean.matchAll(/export\s+\*\s+as\s+([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  for (const m of clean.matchAll(/export\s+(?:const|let|var)\s+[^;\n]*,\s*([A-Za-z_$][\w$]*)\s*=/g)) names.add(m[1]);
  for (const m of clean.matchAll(/(?:module\.)?exports\.([A-Za-z_$][\w$]*)\s*=/g)) names.add(m[1]);
  for (const m of clean.matchAll(/module\.exports\s*=\s*\{([^}]+)\}/g)) {
    m[1].split(',').forEach(x => { const n = x.trim().split(':')[0].trim(); if (/^[A-Za-z_$][\w$]*$/.test(n)) names.add(n); });
  }
  return [...names].sort();
}

export function extractCommands(code) {
  const clean = stripCommentsAndStrings(code);
  const start = clean.search(/CLI_COMMANDS\s*=\s*\[/);
  if (start < 0) return [];
  const open = clean.indexOf('[', start);
  const commands = []; let i = open + 1;
  while (i < code.length && code[i] !== ']') {
    if (clean[i] === "'" || clean[i] === '"') {
      const q = code[i]; let j = i + 1, value = '';
      while (j < code.length && code[j] !== q) { if (code[j] === '\\') { value += code[j + 1] ?? ''; j += 2; } else { value += code[j]; j++; } }
      if (value) commands.push(value);
      i = j + 1;
    } else i++;
  }
  return commands;
}

function linkTarget(raw) {
  let t = raw.trim();
  if (t.startsWith('<')) { const end = t.indexOf('>'); if (end > 0) t = t.slice(1, end); }
  else t = t.split(/\s+/)[0];
  t = t.split('#')[0].split('?')[0];
  try { t = decodeURIComponent(t); } catch { /* keep raw */ }
  return t;
}

function anchorsOf(text) {
  const anchors = new Set(); const seen = new Map();
  for (const m of text.matchAll(/^#{1,6}\s+(.+?)\s*#*\s*$/gm)) {
    const slug = m[1].toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N}\-_ ]/gu, '').trim().replace(/\s+/g, '-');
    const n = seen.get(slug) ?? 0; seen.set(slug, n + 1);
    anchors.add(n ? `${slug}-${n}` : slug);
  }
  for (const m of text.matchAll(/\b(?:id|name)=["']([^"']+)["']/g)) anchors.add(m[1].toLowerCase());
  return anchors;
}

export function auditRepo(root) {
  if (!existsSync(root) || !statSync(root).isDirectory()) throw new Error(`repo not found or not a directory: ${root}`);
  const codeFiles = walk(root, ['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx']);
  const docFiles = walk(root, ['.md', '.mdx']);
  const exportsSet = new Set(); let commands = [];
  for (const f of codeFiles) { const c = readFileSync(f, 'utf8'); extractExports(c).forEach(x => exportsSet.add(x)); commands = [...new Set([...commands, ...extractCommands(c)])]; }
  const callable = [...exportsSet].filter(n => !isConstant(n)).sort();
  const findings = [];
  const docs = docFiles.map(f => ({ f, rel: relative(root, f), text: readFileSync(f, 'utf8') }));
  for (const { f, rel, text } of docs) {
    for (const m of text.matchAll(/`([A-Za-z_$][\w$]*)\(\)`/g)) {
      if (!exportsSet.has(m[1])) findings.push({ kind: 'stale-api', file: rel, detail: `${m[1]}() documented but not exported`, fix: `Replace with an exported API: ${callable.join(', ') || 'none'}` });
    }
    for (const m of text.matchAll(/night-librarian\s+([A-Za-z][A-Za-z-]*)/g)) {
      if (commands.length && !commands.includes(m[1])) findings.push({ kind: 'stale-command', file: rel, detail: `command '${m[1]}' not in CLI_COMMANDS`, fix: `Use one of: ${commands.join(', ')}` });
    }
    const rawTargets = [...text.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)].map(m => m[1]);
    for (const m of text.matchAll(/^\s{0,3}\[[^\]]+\]:\s*(\S+)/gm)) rawTargets.push(m[1]);
    for (const raw of rawTargets) {
      const anchor = raw.includes('#') ? raw.split('#').pop().split(/[\s)]/)[0] : '';
      const target = linkTarget(raw);
      if (target.startsWith('/') || /^[A-Za-z][A-Za-z0-9+.-]*:/.test(target)) continue;
      const dest = target ? resolve(f, '..', target) : f;
      if (target && !existsSync(dest)) { findings.push({ kind: 'broken-link', file: rel, detail: `missing ${target}`, fix: 'Create the page or update the link' }); continue; }
      if (anchor && /\.mdx?$/.test(dest) && existsSync(dest) && !anchorsOf(readFileSync(dest, 'utf8')).has(decodeURIComponent(anchor).toLowerCase())) {
        findings.push({ kind: 'broken-link', file: rel, detail: `missing #${anchor} in ${target || rel}`, fix: 'Create the heading or update the anchor' });
      }
    }
  }
  const documented = docs.map(d => d.text).join('\n');
  for (const name of exportsSet) {
    const mentioned = new RegExp(`(?<![\\w$])${name.replace(/\$/g, '\\$')}(?![\\w$])`).test(documented);
    if (!isConstant(name) && !mentioned) findings.push({ kind: 'undocumented-export', file: 'README.md', detail: `${name} exported but undocumented`, fix: `Add a usage example for ${name}()` });
  }
  const unique = [...new Map(findings.map(f => [JSON.stringify(f), f])).values()];
  return { exports: [...exportsSet].sort(), commands, findings: unique.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))) };
}

function freshState(repo) { return { step: 0, done: [], audit: null, repo: resolve(repo), cycle: 0 }; }

export class NightShift {
  constructor({ repo, stateFile, logFile, reportFile = null, now = () => new Date().toISOString() }) {
    this.repo = repo; this.stateFile = stateFile; this.logFile = logFile; this.reportFile = reportFile; this.now = now;
    this.state = freshState(repo);
    if (existsSync(stateFile)) {
      try {
        const saved = JSON.parse(readFileSync(stateFile, 'utf8'));
        const valid = Number.isInteger(saved.step) && saved.step >= 0 && saved.step <= AGENTS.length
          && Array.isArray(saved.done) && saved.done.join() === AGENTS.slice(0, saved.step).join()
          && (saved.repo === undefined || saved.repo === resolve(repo));
        if (valid) this.state = saved; else this.state.recoveredFromInvalidState = true;
      } catch {
        try { renameSync(stateFile, `${stateFile}.corrupt`); } catch { /* best effort */ }
        this.state.recoveredFromCorruptState = true;
      }
    }
  }
  save() {
    mkdirSync(resolve(this.stateFile, '..'), { recursive: true });
    this.state.updatedAt = this.now();
    const tmp = `${this.stateFile}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.state, null, 2));
    renameSync(tmp, this.stateFile);
  }
  log(agent, msg) { mkdirSync(resolve(this.logFile, '..'), { recursive: true }); appendFileSync(this.logFile, `${this.now()} [${agent}] ${msg}\n`); }
  async run({ crashAfterStep = -1, fresh = false, cycles = 1, intervalMs = 0, sleep = (ms) => new Promise(r => setTimeout(r, ms)) } = {}) {
    if (crashAfterStep !== -1 && !(Number.isInteger(crashAfterStep) && crashAfterStep >= 1 && crashAfterStep <= AGENTS.length)) {
      throw new RangeError(`crashAfterStep must be -1 or an integer 1-${AGENTS.length}, got ${crashAfterStep}`);
    }
    if (!Number.isInteger(cycles) || cycles < 1) throw new RangeError(`cycles must be a positive integer, got ${cycles}`);
    if (!(intervalMs >= 0)) throw new RangeError(`intervalMs must be >= 0, got ${intervalMs}`);
    this.state.cycle ??= 0;
    if (fresh || (this.state.step >= AGENTS.length && this.state.cycle >= cycles)) {
      const recovered = this.state.recoveredFromCorruptState || this.state.recoveredFromInvalidState;
      this.state = freshState(this.repo);
      if (recovered) this.state.recoveredFromCorruptState = true;
    }
    this.state.startedAt ??= this.now();
    const steps = [
      ['Cataloguer', () => { this.state.audit = auditRepo(this.repo); return `catalogued ${this.state.audit.exports.length} exports, ${this.state.audit.commands.length} commands`; }],
      ['Proofreader', () => `found ${this.state.audit.findings.length} drift findings`],
      ['PatchScribe', () => { this.state.patches = this.state.audit.findings.map(f => ({ file: f.file, kind: f.kind, detail: f.detail, suggestion: f.fix })); return `drafted ${this.state.patches.length} reviewable patches (nothing auto-merged)`; }],
      ['MorningReporter', () => { this.state.report = this.morningReport(); if (this.reportFile) { mkdirSync(resolve(this.reportFile, '..'), { recursive: true }); writeFileSync(this.reportFile, `${this.state.report}\n`); } return 'morning report ready'; }],
    ];
    while (this.state.cycle < cycles) {
      if (this.state.step >= AGENTS.length) { this.state.step = 0; this.state.done = []; }
      while (this.state.step < steps.length) {
        const [agent, fn] = steps[this.state.step];
        const msg = fn(); this.state.done.push(agent); this.state.step += 1; this.save(); this.log(agent, msg);
        if (this.state.cycle === 0 && this.state.step === crashAfterStep) throw new Error('simulated pull-the-plug');
      }
      this.state.cycle += 1; this.save();
      this.log('NightShift', `cycle ${this.state.cycle}/${cycles} complete`);
      if (this.state.cycle < cycles && intervalMs > 0) await sleep(intervalMs);
    }
    return this.state;
  }
  morningReport() {
    const f = this.state.audit?.findings ?? [];
    return ['# Morning report — Docs Drift Night Librarian', '', `Checked exports: ${(this.state.audit?.exports ?? []).join(', ') || 'none'}`, `Checked commands: ${(this.state.audit?.commands ?? []).join(', ') || 'none'}`, `Drift findings: ${f.length}`, ...f.map(x => `- [${x.kind}] ${x.file}: ${x.detail}. Fix: ${x.fix}`), '', 'Honest note: patches are drafts for human review; nothing was auto-merged overnight.'].join('\n');
  }
}
