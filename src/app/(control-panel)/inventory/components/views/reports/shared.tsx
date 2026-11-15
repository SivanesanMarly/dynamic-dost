// inventory/components/views/reports/shared.tsx
// Shared helpers, constants, types, and components used by all report pages.

import { useMemo, useState, type ReactNode } from 'react';
import {
	Autocomplete,
	Box, Card, CardContent, Paper, Skeleton, Stack, TextField, Typography,
} from '@mui/material';
import FusePageCarded from '@fuse/core/FusePageCarded';
import { styled } from '@mui/material/styles';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { adminContentChildrenSx } from '@/components/admin/adminTableProps';
import {
	ADMIN_ACCENTS,
	AdminPageHeader,
	KpiTile,
	type AdminAccent,
} from '@/components/admin/AdminUI';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useCategories } from '@/app/(control-panel)/products/api/hooks/useCategories';
import { useProductTypes } from '@/app/(control-panel)/products/api/hooks/useProductTypes';

// ── Constants ───────────────────────────────────────────────────
export const AGING_COLORS: Record<string, string> = {
	'0_30': '#4caf50', '31_60': '#ff9800', '61_90': '#f44336', '90_plus': '#9c27b0',
};
export const AGING_LABELS: Record<string, string> = {
	'0_30': '0–30 days', '31_60': '31–60 days', '61_90': '61–90 days', '90_plus': '90+ days',
};

export type ChipColor = 'default' | 'warning' | 'success' | 'info' | 'error';

// ── Helper functions ────────────────────────────────────────────
export function groupByUom(
	rows: unknown[],
	qtyKey: string,
	uomKey: string,
): { uom: string; total: number }[] {
	const map: Record<string, number> = {};
	for (const r of rows as Record<string, unknown>[]) {
		const uom = String(r[uomKey] ?? '');
		if (!uom) continue;
		map[uom] = (map[uom] || 0) + (Number(r[qtyKey]) || 0);
	}
	return Object.entries(map)
		.map(([uom, total]) => ({ uom, total }))
		.sort((a, b) => a.uom.localeCompare(b.uom));
}

export const fmtCurrency = (v: string | null | undefined) =>
	v ? `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—';

export const fmtQty = (v: string | number) =>
	Number(v).toLocaleString('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 3 });

// ── Existing summary components (unchanged) ─────────────────────
export function UomTotalsSummary({ totals }: { totals: { uom: string; total: number }[] }) {
	if (!totals.length) return null;
	return (
		<Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'grey.50' }}>
			<Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.5}>
				UOM Wise Total
			</Typography>
			<Stack direction="row" spacing={3} flexWrap="wrap">
				{totals.map(({ uom, total }) => (
					<Box key={uom} sx={{ textAlign: 'center', minWidth: 64 }}>
						<Typography variant="body2" fontWeight={700}>
							{total.toLocaleString('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
						</Typography>
						<Typography variant="caption" color="primary.main" fontWeight={600}>{uom}</Typography>
					</Box>
				))}
			</Stack>
		</Paper>
	);
}

export function LedgerUomTotals({ rows }: { rows: unknown[] }) {
	const entries = useMemo(() => {
		const map: Record<string, { in: number; out: number }> = {};
		for (const r of rows as Record<string, unknown>[]) {
			const uom = String(r['uom'] ?? '');
			if (!uom) continue;
			if (!map[uom]) map[uom] = { in: 0, out: 0 };
			map[uom].in += Number(r['quantity_in']) || 0;
			map[uom].out += Number(r['quantity_out']) || 0;
		}
		return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
	}, [rows]);

	if (!entries.length) return null;
	const fmt = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 3 });

	return (
		<Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'grey.50' }}>
			<Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.5}>
				UOM Wise Total
			</Typography>
			<Stack direction="row" spacing={3} flexWrap="wrap">
				{entries.map(([uom, { in: qi, out: qo }]) => (
					<Box key={uom} sx={{ minWidth: 100 }}>
						<Typography variant="caption" color="primary.main" fontWeight={600} display="block">{uom}</Typography>
						<Stack direction="row" spacing={1.5}>
							<Box>
								<Typography variant="caption" color="success.main">IN</Typography>
								<Typography variant="body2" fontWeight={700}>{fmt(qi)}</Typography>
							</Box>
							<Box>
								<Typography variant="caption" color="error.main">OUT</Typography>
								<Typography variant="body2" fontWeight={700}>{fmt(qo)}</Typography>
							</Box>
						</Stack>
					</Box>
				))}
			</Stack>
		</Paper>
	);
}

export function ItemFilter({
	value,
	onChange,
	onTypeChange,
	onCategoryChange,
}: {
	value: string;
	onChange: (v: string) => void;
	onTypeChange?: (v: string) => void;
	onCategoryChange?: (v: string) => void;
}) {
	const { data: products } = useProducts();
	const { data: categories } = useCategories();
	const { data: productTypes } = useProductTypes();
	const [itemType, setItemType] = useState('');
	const [itemCategory, setItemCategory] = useState('');

	const filteredProducts = useMemo(() =>
		(products ?? []).filter(p => {
			if (itemType && p.product_type !== itemType) return false;
			if (itemCategory && String(p.category) !== itemCategory) return false;
			return true;
		}), [products, itemType, itemCategory]);

	const selected = filteredProducts.find((p) => String(p.id) === value)
		?? (products?.find((p) => String(p.id) === value) ?? null);

	return (
		<Stack direction="row" spacing={1} flexWrap="wrap" alignItems="center">
			<Autocomplete
				size="small"
				sx={{ minWidth: 160 }}
				options={productTypes ?? []}
				getOptionLabel={(t) => t.label}
				value={productTypes?.find(t => t.value === itemType) ?? null}
				onChange={(_, t) => {
					const v = t?.value ?? '';
					setItemType(v);
					onChange('');
					onTypeChange?.(v);
				}}
				renderInput={(params) => <TextField {...params} label="Item Type" />}
			/>
			<Autocomplete
				size="small"
				sx={{ minWidth: 180 }}
				options={categories ?? []}
				getOptionLabel={(c) => c.name}
				value={categories?.find(c => String(c.id) === itemCategory) ?? null}
				onChange={(_, c) => {
					const v = c ? String(c.id) : '';
					setItemCategory(v);
					onChange('');
					onCategoryChange?.(v);
				}}
				renderInput={(params) => <TextField {...params} label="Category" />}
			/>
			<Autocomplete
				size="small"
				sx={{ minWidth: 280 }}
				options={filteredProducts}
				getOptionLabel={(p) => `[${p.id}] ${p.product_code} – ${p.name}`}
				value={selected}
				onChange={(_, p) => onChange(p ? String(p.id) : '')}
				renderInput={(params) => <TextField {...params} label="Item" />}
			/>
		</Stack>
	);
}

// ── Admin-style report shell ─────────────────────────────────────
export const reportsAccent: AdminAccent = ADMIN_ACCENTS.reports;

export const ReportRoot = styled(FusePageCarded)(() => ({
	'& .container': { maxWidth: '100%!important' },
	'& .FusePageCarded-contentWrapper, & .FusePageCarded-content': {
		display: 'flex', flexDirection: 'column', minHeight: 0
	},
	'& .FusePageCarded-content': { flex: '1 1 auto', overflow: 'hidden' },
	'@media (max-width: 899.95px)': { '& .FusePageCarded-content': { overflow: 'visible' } }
}));

/**
 * ReportShell
 *  - Renders a carded page with AdminPageHeader (accent icon + title + subtitle + optional actions)
 *  - Renders KPI tiles using the REAL KpiTile API ({ icon, label, value, color, tint })
 *  - Renders a filter toolbar (children of `filters`)
 *  - Renders page content below
 *
 * NOTE: This deliberately does NOT use `AdminListLayout` because that component
 * requires `title/totalCount/desktop/mobile/pagination`, which don't fit the
 * heterogeneous report pages. It only re-uses AdminPageHeader + KpiTile.
 */
export type ReportKpi = {
	label: string;
	value: string | number;
	icon?: string;
	color?: string;   // hex color
	tint?: string;    // rgba tint
	hint?: string;
};

export function ReportShell({
	icon, title, subtitle, kpis, filters, actions, children
}: {
	icon: string;
	title: string;
	subtitle?: string;
	kpis?: ReportKpi[];
	filters?: ReactNode;
	actions?: ReactNode;
	children: ReactNode;
}) {
	const isPhone = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));

	const content = (
		<Box
			sx={{
				px: { xs: 1, sm: 1.5 }, py: { xs: 1.5, sm: 2 },
				display: 'flex', flexDirection: 'column', gap: { xs: 1.5, sm: 2 },
				minWidth: 0, minHeight: 0,
				height: { xs: 'auto', md: '100%' },
				overflow: { xs: 'visible', md: 'hidden' }
			}}
		>
			{/* KPI row */}
			{kpis && kpis.length > 0 && (
				<Box
					sx={{
						display: 'grid', flexShrink: 0, gap: 1.5,
						gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fit, minmax(210px, 1fr))' }
					}}
				>
					{kpis.map((k, i) => (
						<KpiTile
							key={`${k.label}-${i}`}
							icon={k.icon ?? icon}
							label={k.label}
							value={k.value}
							color={k.color ?? reportsAccent.solid}
							tint={k.tint ?? reportsAccent.tint}
							hint={k.hint}
						/>
					))}
				</Box>
			)}

			{/* Filters toolbar */}
			{filters && (
				<Paper
					sx={{
						borderRadius: 3, border: 1, borderColor: 'divider',
						bgcolor: 'background.paper', boxShadow: 'none',
						p: { xs: 1.5, sm: 2 }, flexShrink: 0
					}}
				>
					<Stack
						direction={{ xs: 'column', md: 'row' }}
						spacing={1.5}
						alignItems={{ xs: 'stretch', md: 'center' }}
						flexWrap="wrap"
						useFlexGap
					>
						{filters}
					</Stack>
				</Paper>
			)}

			{/* Content */}
			<Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 1.5, sm: 2 }, minWidth: 0, flex: { xs: '0 0 auto', md: '1 1 auto' }, minHeight: 0, overflow: { xs: 'visible', md: 'auto' }, ...adminContentChildrenSx, '& > .admin-table-paper': { border: 1, borderColor: 'divider', borderRadius: 3 } }}>
				{children}
			</Box>
		</Box>
	);

	return (
		<ReportRoot
			scroll={isPhone ? 'page' : 'content'}
			header={
				<AdminPageHeader
					accent={reportsAccent}
					icon={icon}
					dense
					title={title}
					subtitle={subtitle}
					actions={actions}
				/>
			}
			content={content}
		/>
	);
}

/** Small loading row — reuse in any page */
export function ReportSkeletonRows({ rows = 4 }: { rows?: number }) {
	return (
		<Stack spacing={1}>
			{Array.from({ length: rows }).map((_, i) => (
				<Skeleton key={i} variant="rectangular" height={44} sx={{ borderRadius: 1 }} />
			))}
		</Stack>
	);
}

/** Small Card wrapper for report sub-sections */
export function ReportCard({ children, sx }: { children: ReactNode; sx?: object }) {
	return (
		<Card variant="outlined" sx={{ borderRadius: 3, ...sx }}>
			<CardContent sx={{ p: { xs: 1.5, sm: 2 }, '&:last-child': { pb: { xs: 1.5, sm: 2 } } }}>
				{children}
			</CardContent>
		</Card>
	);
}

/** Re-export the icon helper so reports don't need extra imports */
export { FuseSvgIcon };