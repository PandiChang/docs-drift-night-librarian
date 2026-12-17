export function parseInvoice(input) { return { total: Number(input?.total ?? 0) }; }
export function exportCsv(rows) { return rows.map(r => Object.values(r).join(',')).join('\n'); }
export const CLI_COMMANDS = ['scan', 'report', 'resume'];
