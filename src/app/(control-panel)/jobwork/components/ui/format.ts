export const fmtQty = (v: string | number | null | undefined, digits = 2) =>
	v === null || v === undefined || v === ''
		? '—'
		: Number(v).toLocaleString('en-IN', { maximumFractionDigits: digits });

export const fmtCurrency = (v: string | number | null | undefined, digits = 2) =>
	v === null || v === undefined || v === ''
		? '—'
		: `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

export const fmtDate = (v?: string | null) => (v ? new Date(v).toLocaleDateString('en-IN') : '—');

export const fmtDateTime = (v?: string | null) =>
	v ? new Date(v).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

export const isDateOverdue = (dueDate?: string | null): boolean => {
	if (!dueDate) return false;
	const today = new Date();
	today.setHours(0, 0, 0, 0);
	const due = new Date(dueDate);
	due.setHours(0, 0, 0, 0);
	return due < today;
};

/** Safe CSV export helper with Excel formula neutralization and URL revocation. */
export function downloadSafeCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
	const escapeCell = (val: string | number | null | undefined) => {
		let s = val === null || val === undefined ? '' : String(val);
		if (/^[=+\-@\t\r]/.test(s)) {
			s = `'${s}`;
		}
		if (/[",\n\r]/.test(s)) {
			s = `"${s.replace(/"/g, '""')}"`;
		}
		return s;
	};
	const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
	const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}
