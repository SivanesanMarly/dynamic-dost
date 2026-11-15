'use client';

import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import {
	Box, Chip, ListItemIcon, MenuItem, Stack, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import AdminPageCarded from '@/components/admin/AdminPageCarded';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import {
	ADMIN_ACCENTS, AdminListLayout, AdminPageHeader, KpiTile,
	MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';
import { useSupplierOutstandingReport } from '../../api/hooks/useSupplierOutstandingReport';
import { SupplierOutstanding } from '../../api/types';

const accent = ADMIN_ACCENTS.accounts;

function fmtINR(v: number | string | null | undefined): string {
	return Number(v || 0).toLocaleString('en-IN', {
		style: 'currency',
		currency: 'INR',
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	});
}

export default function SupplierOutstandingReportView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	const navigate = useNavigate();

	const { data = [], isLoading, refetch, isFetching } = useSupplierOutstandingReport();

	const totals = useMemo(() => {
		return {
			suppliers: data.length,
			debit: data.reduce((s, r) => s + Number(r.debit_total || 0), 0),
			credit: data.reduce((s, r) => s + Number(r.credit_total || 0), 0),
			outstanding: data.reduce((s, r) => s + Number(r.outstanding || 0), 0)
		};
	}, [data]);

	const columns = useMemo<MRT_ColumnDef<SupplierOutstanding>[]>(() => [
		{ header: '#', id: 'index', size: 56, enableSorting: false,
			Cell: ({ row }) => (
				<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
					{row.index + 1}
				</Typography>
			),
			muiTableHeadCellProps: { align: 'center' }, muiTableBodyCellProps: { align: 'center' } },
		{ accessorKey: 'supplier_name', header: 'Supplier', size: 240,
			Cell: ({ row }) => (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
					<TileAvatar label={row.original.supplier_name} color={accent.solid} icon="lucide:building-2" />
					<Typography noWrap sx={{ fontSize: 13.5, fontWeight: 600 }}>{row.original.supplier_name}</Typography>
				</Box>
			) },
		{ accessorKey: 'debit_total', header: 'Total purchases', size: 160,
			Cell: ({ row }) => (
				<Typography variant="body2" fontFamily="monospace" fontWeight={600}>
					{fmtINR(row.original.debit_total)}
				</Typography>
			) },
		{ accessorKey: 'credit_total', header: 'Total payments', size: 160,
			Cell: ({ row }) => (
				<Typography variant="body2" fontFamily="monospace" color="success.main">
					{fmtINR(row.original.credit_total)}
				</Typography>
			) },
		{ accessorKey: 'debit_note_total', header: 'Debit notes', size: 150,
			Cell: ({ row }) => {
				const amount = Number(row.original.debit_note_total ?? 0);
				return (
					<Typography
						variant="body2" fontFamily="monospace"
						color={amount > 0 ? 'warning.main' : 'text.secondary'}
						sx={{ cursor: amount > 0 ? 'pointer' : 'default', fontWeight: amount > 0 ? 600 : 400 }}
						onClick={() => amount > 0 && navigate(`/apps/accounting/supplier-outstanding-report/${row.original.supplier_id}`)}
					>
						{fmtINR(amount)}
					</Typography>
				);
			} },
		{ accessorKey: 'outstanding', header: 'Outstanding', size: 160,
			Cell: ({ row }) => {
				const amount = Number(row.original.outstanding);
				return (
					<Typography variant="body2" fontFamily="monospace" fontWeight={700}
						color={amount > 0 ? 'error.main' : 'success.main'}>
						{fmtINR(amount)}
					</Typography>
				);
			} },
	], [navigate]);

	const pageHeader = (
		<AdminPageHeader
			dense
			accent={accent}
			icon="lucide:wallet"
			title="Supplier Outstanding"
			subtitle="Balances and payments summary per supplier"
		/>
	);

	const content = (
		<AdminListLayout
			dense
			accent={accent}
			title="All suppliers"
			totalCount={totals.suppliers}
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={data.length === 0}
			emptyIcon="lucide:wallet"
			emptyTitle="No supplier balances yet"
			emptyHint="Supplier balances will appear here once purchase activity exists."
			kpis={
				<>
					<KpiTile icon="lucide:building-2" label="Suppliers" value={totals.suppliers.toLocaleString()}
						color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:shopping-cart" label="Total purchases"
						value={fmtINR(totals.debit)} color="#0ea5e9" tint="rgba(14,165,233,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:circle-check" label="Total payments"
						value={fmtINR(totals.credit)} color="#10b981" tint="rgba(16,185,129,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:clock" label="Outstanding"
						value={fmtINR(totals.outstanding)} color="#ef4444" tint="rgba(239,68,68,0.12)" isLoading={isLoading} />
				</>
			}
			desktop={
				<AdminDataTable<SupplierOutstanding> minTableWidth={1000} enableColumnPinning
					data={data}
					columns={columns}
					muiTableBodyRowProps={({ row }) => ({
						onClick: () => navigate(`/apps/accounting/supplier-outstanding-report/${row.original.supplier_id}`),
						sx: { cursor: 'pointer', '&:hover td': { bgcolor: 'action.hover' } }
					})}
					displayColumnDefOptions={{ 'mrt-row-actions': {
						header: '', size: 56,
						muiTableHeadCellProps: { align: 'right' },
						muiTableBodyCellProps: { align: 'right' }
					} }}
					renderRowActionMenuItems={({ closeMenu, row }) => [
						<MenuItem key="view" onClick={() => {
							navigate(`/apps/accounting/supplier-outstanding-report/${row.original.supplier_id}`);
							closeMenu();
						}}>
							<ListItemIcon><FuseSvgIcon size={16}>lucide:chart-no-axes-column</FuseSvgIcon></ListItemIcon>
							View supplier report
						</MenuItem>
					]}
				/>
			}
			mobile={
				<>
					{data.map((r) => (
						<MobileListItem key={r.supplier_id}
							leading={<TileAvatar label={r.supplier_name} color={accent.solid} size={40} icon="lucide:building-2" />}
							onClick={() => navigate(`/apps/accounting/supplier-outstanding-report/${r.supplier_id}`)}
							ariaLabel={r.supplier_name}>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>{r.supplier_name}</Typography>
							<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mt: 0.5 }}>
								<Chip label={`Purchases ${fmtINR(r.debit_total)}`} size="small" variant="outlined"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
								<Chip label={`Paid ${fmtINR(r.credit_total)}`} size="small" color="success"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
								<Chip label={`Due ${fmtINR(r.outstanding)}`} size="small" color="error"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
							</Stack>
						</MobileListItem>
					))}
				</>
			}
		/>
	);

	return (
		<AdminPageCarded
			header={pageHeader}
			content={content}
			scroll={isMobile ? 'page' : 'content'}
		/>
	);
}