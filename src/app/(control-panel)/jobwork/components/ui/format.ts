export const fmtQty = (v: string | number | null | undefined, digits = 2) =>
	v === null || v === undefined || v === ''
		? '—'
		: Number(v).toLocaleString('en-IN', { maximumFractionDigits: digits });

export const fmtDate = (v?: string | null) => (v ? new Date(v).toLocaleDateString('en-IN') : '—');

export const fmtDateTime = (v?: string | null) =>
	v ? new Date(v).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
