# Morning report — Docs Drift Night Librarian

Checked exports: CLI_COMMANDS, exportCsv, parseInvoice
Checked commands: scan, report, resume
Drift findings: 4
- [broken-link] README.md: missing docs/missing.md. Fix: Create the page or update the link
- [stale-api] README.md: legacyExport() documented but not exported. Fix: Replace with an exported API: exportCsv, parseInvoice
- [stale-command] README.md: command 'purge' not in CLI_COMMANDS. Fix: Use one of: scan, report, resume
- [undocumented-export] README.md: exportCsv exported but undocumented. Fix: Add a usage example for exportCsv()

Honest note: patches are drafts for human review; nothing was auto-merged overnight.
