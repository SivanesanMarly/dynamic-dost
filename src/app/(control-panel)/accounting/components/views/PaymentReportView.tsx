'use client';

import { useEffect, useMemo, useState } from 'react';
import {
	Autocomplete, Box, Button, Chip, Divider, FormControl, InputLabel,
	ListItemIcon, MenuItem, Paper, Select, Stack, TextField, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import AdminPageCarded from '@/components/admin/AdminPageCarded';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { useNavigate } from 'react-router';
import { format } from 'date-fns/format';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import DateRangeFilter from 'src/components/DateRangeFilter';
import {
	ADMIN_ACCENTS, AdminListLayout, AdminPageHeader, GradientButton, KpiTile,
	MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { useDebounce } from '@/app/(control-panel)/purchases/api/hooks/useDebounce';
import { PurchaseInvoice, PurchaseInvoiceFilters } from '@/app/(control-panel)/purchases/api/types';
import { usePurchaseInvoices } from '@/app/(control-panel)/purchases/api/hooks/usePurchaseInvoices';

const accent = ADMIN_ACCENTS.accounts;

type MRTCol = MRT_ColumnDef<PurchaseInvoice>;

function fmtINR(v: number | string | null | undefined): string {
	return Number(v || 0).toLocaleString('en-IN', {
		style: 'currency',
		currency: 'INR',
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	});
}

export default function PaymentReportView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	const navigate = useNavigate();

	const [pageIndex, setPageIndex] = useState(0);
	const [pageSize, setPageSize] = useState(20);
	const [fromDate, setFromDate] = useState<Date | null>(null);
	const [toDate, setToDate] = useState<Date | null>(null);
	const [statusFilter, setStatusFilter] = useState('');
	const [paymentStatusFilter, setPaymentStatusFilter] = useState('unpaid');
	const [purchaseOrderFilter, setPurchaseOrderFilter] = useState('');
	const [grnFilter, setGrnFilter] = useState('');
	const [supplierFilter, setSupplierFilter] = useState<number | undefined>(undefined);
	const [itemFilter, setItemFilter] = useState<number | undefined>(undefined);

	const dFrom = useDebounce(fromDate);
	const dTo = useDebounce(toDate);
	const dStatus = useDebounce(statusFilter);
	const dPayStatus = useDebounce(paymentStatusFilter);
	const dPO = useDebounce(purchaseOrderFilter);
	const dGrn = useDebounce(grnFilter);
	const dSupplier = useDebounce(supplierFilter);
	const dItem = useDebounce(itemFilter);

	useEffect(() => {
		setPageIndex(0);
	}, [dFrom, dTo, dStatus, dPayStatus, dPO, dGrn, dSupplier, dItem]);

	const filters: PurchaseInvoiceFilters = {
		from_date: dFrom ? format(dFrom, 'yyyy-MM-dd') : undefined,
		to_date: dTo ? format(dTo, 'yyyy-MM-dd') : undefined,
		status: dStatus || undefined,
		payment_status: dPayStatus || undefined,
		purchase_order: dPO || undefined,
		grn: dGrn || undefined,
		supplier: dSupplier,
		item: dItem,
		page: pageIndex,
		page_size: pageSize
	};

	const { data: invoices, isLoading, refetch, isFetching } = usePurchaseInvoices(filters);
	const { data: products = [] } = useProducts();
	const { data: suppliers = [] } = useSuppliers();

	const rows = invoices?.results ?? [];
	const totalCount = invoices?.count ?? 0;

	const totals = useMemo(() => {
		return {
			grand: rows.reduce((s, r) => s + Number(r.grand_total || 0), 0),
			paid: rows.reduce((s, r) => s + Number(r.paid_amount || 0), 0),
			pending: rows.reduce((s, r) => s + Number(r.pending_amount || 0), 0)
		};
	}, [rows]);

	const activeFilterCount =
		(fromDate ? 1 : 0) + (toDate ? 1 : 0) + (statusFilter ? 1 : 0) +
		(paymentStatusFilter && paymentStatusFilter !== 'unpaid' ? 1 : 0) +
		(purchaseOrderFilter ? 1 : 0) + (grnFilter ? 1 : 0) +
		(supplierFilter ? 1 : 0) + (itemFilter ? 1 : 0);

	function clearFilters() {
		setFromDate(null); setToDate(null); setStatusFilter('');
		setPaymentStatusFilter('unpaid'); setPurchaseOrderFilter('');
		setGrnFilter(''); setSupplierFilter(undefined); setItemFilter(undefined);
		setPageIndex(0);
	}

	const columns = useMemo<MRTCol[]>(
		() => [
			{ header: '#', id: 'index', size: 56, enableSorting: false,
				Cell: ({ row }) => (
					<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
						{pageIndex * pageSize + row.index + 1}
					</Typography>
				),
				muiTableHeadCellProps: { align: 'center' }, muiTableBodyCellProps: { align: 'center' } },
			{ accessorKey: 'invoice_number', header: 'Invoice No.', size: 170,
				Cell: ({ row }) => (
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
						<TileAvatar label={row.original.invoice_number ?? 'I'} color={accent.solid} icon="lucide:file-text" />
						<Box sx={{ minWidth: 0 }}>
							<Typography noWrap sx={{ fontSize: 13.5, fontWeight: 700, fontFamily: 'monospace' }}>
								{row.original.invoice_number}
							</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
								{row.original.invoice_date}
							</Typography>
						</Box>
					</Box>
				) },
			{ accessorKey: 'supplier_detail.name', header: 'Supplier', size: 200,
				Cell: ({ row }) => (
					<Typography variant="body2" fontWeight={600}>
						{row.original.supplier_detail?.name ?? row.original.supplier_name ?? '—'}
					</Typography>
				) },
			{ accessorKey: 'purchase_order_detail.order_number', header: 'PO No.', size: 140,
				Cell: ({ cell }) => cell.getValue<string>() ?? <Typography variant="caption" color="text.disabled">—</Typography> },
			{ id: 'items', header: 'Items', size: 220, enableSorting: false,
				Cell: ({ row }) => {
					const items = row.original.items ?? [];
					if (!items.length) return <Typography variant="caption" color="text.disabled">—</Typography>;
					return (
						<Stack spacing={0.25}>
							{items.slice(0, 2).map((it, i) => (
								<Typography key={i} variant="caption">
									{it.product_detail?.name ?? '—'} ({it.quantity} {it.uom_detail?.name ?? ''})
								</Typography>
							))}
							{items.length > 2 && (
								<Typography variant="caption" color="text.secondary">+{items.length - 2} more</Typography>
							)}
						</Stack>
					);
				} },
			{ accessorKey: 'grand_total', header: 'Total', size: 130,
				Cell: ({ row }) => (
					<Typography variant="body2" fontFamily="monospace" fontWeight={600}>
						{fmtINR(row.original.grand_total)}
					</Typography>
				) },
			{ accessorKey: 'paid_amount', header: 'Paid', size: 120,
				Cell: ({ row }) => (
					<Typography variant="body2" fontFamily="monospace" color="success.main">
						{fmtINR(row.original.paid_amount)}
					</Typography>
				) },
			{ accessorKey: 'pending_amount', header: 'Pending', size: 120,
				Cell: ({ row }) => {
					const v = Number(row.original.pending_amount || 0);
					return (
						<Typography variant="body2" fontFamily="monospace" fontWeight={700}
							color={v > 0 ? 'error.main' : 'text.secondary'}>
							{fmtINR(v)}
						</Typography>
					);
				} }
		],
		[pageIndex, pageSize]
	);

	const headerExtra = (
		<>
			<Box sx={{ px: { xs: 1.5, sm: 2 }, pt: 1.5, pb: 1.5 }}>
				<Box sx={{
					display: 'grid', gap: 1.5, alignItems: 'center',
					gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0,1fr))', md: 'repeat(3, minmax(0,1fr))', lg: 'repeat(4, minmax(0,1fr))' }
				}}>
					<DateRangeFilter fromDate={fromDate} toDate={toDate}
						onFromChange={(d) => { setFromDate(d); setPageIndex(0); }}
						onToChange={(d) => { setToDate(d); setPageIndex(0); }} />
					<FormControl size="small" fullWidth>
						<InputLabel>Payment status</InputLabel>
						<Select value={paymentStatusFilter} label="Payment status"
							onChange={e => { setPaymentStatusFilter(e.target.value); setPageIndex(0); }}>
							<MenuItem value="">All</MenuItem>
							<MenuItem value="unpaid">Pending</MenuItem>
							<MenuItem value="partially_paid">Partial</MenuItem>
							<MenuItem value="paid">Paid</MenuItem>
						</Select>
					</FormControl>
					<Autocomplete size="small" options={suppliers}
						getOptionLabel={(o) => o.name}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						value={suppliers.find(s => s.id === supplierFilter) ?? null}
						onChange={(_, v) => { setSupplierFilter(v?.id); setPageIndex(0); }}
						renderInput={(p) => <TextField {...p} label="Supplier" />} />
					<Autocomplete size="small" options={products}
						getOptionLabel={(o) => o.name}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						value={products.find(p => p.id === itemFilter) ?? null}
						onChange={(_, v) => { setItemFilter(v?.id); setPageIndex(0); }}
						renderInput={(p) => <TextField {...p} label="Item" />} />
				</Box>
				{activeFilterCount > 0 && (
					<Stack direction="row" sx={{ mt: 1.5 }}>
						<Button size="small" variant="outlined" color="inherit"
							onClick={clearFilters}
							startIcon={<FuseSvgIcon size={14}>lucide:x</FuseSvgIcon>}
							sx={{ ml: 'auto', borderRadius: 2, textTransform: 'none', fontWeight: 600, borderColor: 'divider' }}>
							Clear filters ({activeFilterCount})
						</Button>
					</Stack>
				)}
			</Box>
			<Divider />
		</>
	);

	const pageHeader = (
		<AdminPageHeader
			dense
			accent={accent}
			icon="lucide:chart-column"
			title="Payment Report"
			subtitle="Purchase invoices with payment status, totals and pending balances"
		/>
	);

	const content = (
		<AdminListLayout
			dense
			accent={accent}
			title="All purchase invoices"
			totalCount={totalCount}
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon="lucide:receipt"
			emptyTitle={activeFilterCount > 0 ? 'No invoices match your filters' : 'No invoices yet'}
			emptyHint={activeFilterCount > 0 ? 'Try a different supplier, item or payment status.' : 'Purchase invoices will appear here once created.'}
			kpis={
				<>
					<KpiTile icon="lucide:receipt" label="Total invoices" value={totalCount.toLocaleString()}
						color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:circle-dollar-sign" label="Grand total" hint="On this page"
						value={fmtINR(totals.grand)} color="#0ea5e9" tint="rgba(14,165,233,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:circle-check" label="Paid" hint="On this page"
						value={fmtINR(totals.paid)} color="#10b981" tint="rgba(16,185,129,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:clock" label="Pending" hint="On this page"
						value={fmtINR(totals.pending)} color="#f59e0b" tint="rgba(245,158,11,0.14)" isLoading={isLoading} />
				</>
			}
			headerExtra={headerExtra}
			pagination={{ pageIndex, pageSize, totalRows: totalCount,
				onPageChange: setPageIndex, onPageSizeChange: (s) => { setPageSize(s); setPageIndex(0); } }}
			desktop={
				<AdminDataTable<PurchaseInvoice> minTableWidth={1200} enableColumnPinning
					data={rows}
					columns={columns}
					muiTableBodyRowProps={({ row }) => ({
						onClick: () => navigate(`/apps/purchases/invoices/${row.original.id}/print`),
						sx: { cursor: 'pointer', '&:hover td': { bgcolor: 'action.hover' } }
					})}
					displayColumnDefOptions={{ 'mrt-row-actions': {
						header: '', size: 56,
						muiTableHeadCellProps: { align: 'right' },
						muiTableBodyCellProps: { align: 'right' }
					} }}
					renderRowActionMenuItems={({ closeMenu, row }) => [
						<MenuItem key="print" onClick={() => { navigate(`/apps/purchases/invoices/${row.original.id}/print`); closeMenu(); }}>
							<ListItemIcon><FuseSvgIcon size={16}>lucide:printer</FuseSvgIcon></ListItemIcon>
							Print invoice
						</MenuItem>
					]}
				/>
			}
			mobile={
				<>
					{rows.map((r) => (
						<MobileListItem key={r.id}
							leading={<TileAvatar label={r.invoice_number ?? 'I'} color={accent.solid} size={40} icon="lucide:file-text" />}
							onClick={() => navigate(`/apps/purchases/invoices/${r.id}/print`)}
							ariaLabel={`Open ${r.invoice_number}`}>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 700, fontFamily: 'monospace' }}>{r.invoice_number}</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5 }}>
								{r.supplier_detail?.name ?? '—'} · {r.invoice_date}
							</Typography>
							<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
								<Chip label={fmtINR(r.grand_total)} size="small" variant="outlined"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
								<Chip label={`Paid ${fmtINR(r.paid_amount)}`} size="small" color="success"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
								{Number(r.pending_amount || 0) > 0 && (
									<Chip label={`Due ${fmtINR(r.pending_amount)}`} size="small" color="error"
										sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
								)}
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