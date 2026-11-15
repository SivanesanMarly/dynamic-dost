'use client';

import { useMemo, useState } from 'react';
import {
	Autocomplete, Badge, Box, Button, Chip, CircularProgress, Collapse,
	Dialog, DialogActions, DialogContent, DialogTitle, Divider, ListItemIcon,
	MenuItem, Paper, Stack, TextField, Tooltip, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import AdminPageCarded from '@/components/admin/AdminPageCarded';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import Link from '@fuse/core/Link';
import { useNavigate } from 'react-router';
import { useSnackbar } from 'notistack';
import { format } from 'date-fns/format';
import { HTTPError } from 'ky';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import DateRangeFilter from 'src/components/DateRangeFilter';
import StatusChip from 'src/components/StatusChip';
import AmountDisplay from 'src/components/AmountDisplay';
import { DRFError } from '@/utils/drfErrors';
import {
	ADMIN_ACCENTS, AdminListLayout, AdminPageHeader, GradientButton, KpiTile,
	MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';
import { useAppPermission } from '@/contexts/PermissionProvider';
import { useTableFilters } from 'src/hooks/useTableFilters';
import { useCreatePurchasePayment } from '@/app/(control-panel)/purchases/api/hooks/useCreatePurchasePayment';
import { PurchaseInvoice, PurchasePayment } from '@/app/(control-panel)/purchases/api/types';
import { purchasesApi } from '@/app/(control-panel)/purchases/api/services/purchasesApi';
import PurchasePaymentDialog from '@/app/(control-panel)/purchases/components/dialogs/PurchasePaymentDialog';
import PaymentDetailsPrintDialog from '@/app/(control-panel)/purchases/components/dialogs/PaymentDetailsPrintDialog';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { useApprovedPurchaseInvoices } from '../../api/hooks/useApprovedPurchaseInvoices';

const accent = ADMIN_ACCENTS.accounts;

function fmtINR(v: number | string | null | undefined): string {
	return Number(v || 0).toLocaleString('en-IN', {
		style: 'currency',
		currency: 'INR',
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	});
}

export default function PaymentEntriesView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	const { hasPermission } = useAppPermission();
	const canRecordPayment = hasPermission(['perm:accounts.record-payment']);
	const navigate = useNavigate();
	const { enqueueSnackbar } = useSnackbar();

	const [filtersOpen, setFiltersOpen] = useState(false);

	const {
		filters, debounced, setFilter, resetFilters, pageIndex, pageSize,
		setPageIndex, setPageSize, activeCount
	} = useTableFilters({
		fromDate: null as Date | null,
		toDate: null as Date | null,
		invoiceNumber: undefined as string | undefined,
		purchaseOrder: undefined as string | undefined,
		grn: undefined as string | undefined,
		supplier: undefined as number | undefined,
		item: undefined as number | undefined
	});

	const apiFilters = {
		from_date: debounced.fromDate ? format(debounced.fromDate, 'yyyy-MM-dd') : undefined,
		to_date: debounced.toDate ? format(debounced.toDate, 'yyyy-MM-dd') : undefined,
		payment_approval_status: 'approved',
		unpaid_or_partial: true,
		purchase_order: debounced.purchaseOrder,
		invoice_number: debounced.invoiceNumber,
		grn: debounced.grn,
		supplier: debounced.supplier,
		item: debounced.item,
		page: pageIndex,
		page_size: pageSize
	};

	const { data: invoices, isLoading, refetch, isFetching } = useApprovedPurchaseInvoices(apiFilters);
	const { data: products = [] } = useProducts();
	const { data: suppliers = [] } = useSuppliers();
	const createPaymentMutation = useCreatePurchasePayment();

	const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
	const [selectedInvoice, setSelectedInvoice] = useState<PurchaseInvoice | null>(null);
	const [printPayments, setPrintPayments] = useState<PurchasePayment[]>([]);
	const [printOpen, setPrintOpen] = useState(false);
	const [fetchingPrintId, setFetchingPrintId] = useState<number | null>(null);

	const rows = invoices?.results ?? [];
	const totalCount = invoices?.count ?? 0;

	const summary = useMemo(() => {
		const paid = rows.reduce((s, r) => s + Number(r.paid_amount || 0), 0);
		const outstanding = rows.reduce(
			(s, r) => s + (Number(r.grand_total) - Number(r.paid_amount || 0)),
			0
		);
		return { paid, outstanding };
	}, [rows]);

	const advancedFilterCount = [
		debounced.fromDate, debounced.toDate, debounced.invoiceNumber,
		debounced.purchaseOrder, debounced.grn, debounced.supplier, debounced.item
	].filter(Boolean).length;

	const handleOpenPaymentDialog = (invoice: PurchaseInvoice) => {
		setSelectedInvoice(invoice);
		setPaymentDialogOpen(true);
	};

	const handleSubmitPayment = (data: any) => {
		if (!selectedInvoice) return;
		createPaymentMutation.mutate(
			{ ...data, supplier: selectedInvoice.supplier, invoice: selectedInvoice.id },
			{
				onSuccess: (createdPayment) => {
					enqueueSnackbar('Payment recorded successfully', { variant: 'success' });
					setPaymentDialogOpen(false);
					setPrintPayments([createdPayment]);
					setPrintOpen(true);
					refetch();
				},
				onError: async (error: HTTPError) => {
					const d = (await error.response.json()) as DRFError;
					enqueueSnackbar(Array.isArray(d) ? String(d[0]) : 'Payment failed', { variant: 'error' });
				}
			}
		);
	};

	const handlePrintDetails = async (invoiceId: number) => {
		setFetchingPrintId(invoiceId);
		try {
			const payments = await purchasesApi.getAllPaymentsForInvoice(invoiceId);
			if (payments.length > 0) {
				setPrintPayments(payments);
				setPrintOpen(true);
			} else {
				enqueueSnackbar('No payments found for this invoice', { variant: 'info' });
			}
		} catch {
			enqueueSnackbar('Failed to load payment details', { variant: 'error' });
		} finally {
			setFetchingPrintId(null);
		}
	};

	const columns = useMemo<MRT_ColumnDef<PurchaseInvoice>[]>(() => [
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
							<Typography
								component={Link}
								to={`/apps/purchases/invoices/${row.original.id}/print`}
								color="inherit"
								sx={{ textDecoration: 'underline', textDecorationThickness: '1px', textUnderlineOffset: 2 }}
							>
								{row.original.invoice_number}
							</Typography>
						</Typography>
						<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
							{row.original.invoice_date}
						</Typography>
					</Box>
				</Box>
			) },
		{ accessorKey: 'supplier_detail.name', header: 'Supplier', size: 200,
			Cell: ({ row }) => <Typography variant="body2" fontWeight={600}>{row.original.supplier_detail?.name ?? '—'}</Typography> },
		{ accessorKey: 'grand_total', header: 'Invoice total', size: 140,
			Cell: ({ row }) => <AmountDisplay value={row.original.grand_total} /> },
		{ id: 'paid', header: 'Paid', size: 120,
			Cell: ({ row }) => (
				<Typography variant="body2" fontFamily="monospace" color="success.main">
					{fmtINR(row.original.paid_amount)}
				</Typography>
			) },
		{ id: 'outstanding', header: 'Outstanding', size: 130,
			Cell: ({ row }) => {
				const outstanding = Number(row.original.grand_total) - Number(row.original.paid_amount || 0);
				return (
					<Typography variant="body2" fontWeight={700} fontFamily="monospace"
						color={outstanding > 0 ? 'error.main' : 'success.main'}>
						{fmtINR(outstanding)}
					</Typography>
				);
			} },
		{ id: 'payment_approval_remarks', header: 'Approval remarks', size: 200, enableSorting: false,
			Cell: ({ row }) => row.original.payment_approval_remarks ? (
				<Tooltip title={row.original.payment_approval_remarks} placement="top">
					<Typography variant="body2" sx={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', cursor: 'default' }}>
						{row.original.payment_approval_remarks}
					</Typography>
				</Tooltip>
			) : <Typography variant="body2" color="text.disabled">—</Typography> },
		{ id: 'payment_status', header: 'Status', size: 120,
			Cell: ({ row }) => {
				const paid = Number(row.original.paid_amount || 0);
				const total = Number(row.original.grand_total);
				if (paid <= 0) return <StatusChip status="pending" />;
				if (paid >= total) return <StatusChip status="paid" />;
				return <StatusChip status="partial" />;
			} }
	], [pageIndex, pageSize]);

	const headerExtra = (
		<>
			<Box sx={{ px: { xs: 1.5, sm: 2 }, pt: 2, pb: 1 }}>
				<Stack direction="row" alignItems="center" spacing={1.5} flexWrap="wrap">
					<Chip icon={<FuseSvgIcon size={14}>lucide:clock</FuseSvgIcon>}
						label={`${totalCount} invoices approved & awaiting payment`}
						sx={{ bgcolor: 'warning.50', color: 'warning.dark', fontWeight: 600, borderRadius: 1.5 }} />
					<Badge badgeContent={advancedFilterCount} color="primary" invisible={advancedFilterCount === 0 || filtersOpen}>
						<Button
							size="small"
							variant={filtersOpen ? 'contained' : 'outlined'}
							startIcon={<FuseSvgIcon size={16}>lucide:sliders-horizontal</FuseSvgIcon>}
							onClick={() => setFiltersOpen(v => !v)}
							sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
						>
							{filtersOpen ? 'Hide filters' : 'Filters'}
						</Button>
					</Badge>
					{activeCount > 0 && (
						<Button size="small" color="inherit" onClick={resetFilters}
							sx={{ textTransform: 'none', fontWeight: 600 }}>
							Clear all
						</Button>
					)}
				</Stack>
			</Box>
			<Collapse in={filtersOpen}>
				<Box sx={{ px: { xs: 1.5, sm: 2 }, pt: 1.5, pb: 2 }}>
					<Box sx={{
						display: 'grid', gap: 1.5, alignItems: 'center',
						gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0,1fr))', md: 'repeat(3, minmax(0,1fr))' }
					}}>
						<DateRangeFilter
							fromDate={filters.fromDate} toDate={filters.toDate}
							onFromChange={(d) => setFilter('fromDate', d)}
							onToChange={(d) => setFilter('toDate', d)} />
						<TextField size="small" label="Invoice number"
							value={filters.invoiceNumber ?? ''}
							onChange={e => setFilter('invoiceNumber', e.target.value || undefined)} />
						<TextField size="small" label="PO number"
							value={filters.purchaseOrder ?? ''}
							onChange={e => setFilter('purchaseOrder', e.target.value || undefined)} />
						<TextField size="small" label="GRN number"
							value={filters.grn ?? ''}
							onChange={e => setFilter('grn', e.target.value || undefined)} />
						<Autocomplete size="small" options={suppliers}
							getOptionLabel={(o) => o.name}
							isOptionEqualToValue={(a, b) => a.id === b.id}
							value={suppliers.find(s => s.id === filters.supplier) ?? null}
							onChange={(_, v) => setFilter('supplier', v?.id)}
							renderInput={(p) => <TextField {...p} label="Supplier" />} />
						<Autocomplete size="small" options={products}
							getOptionLabel={(o) => o.name}
							isOptionEqualToValue={(a, b) => a.id === b.id}
							value={products.find(p => p.id === filters.item) ?? null}
							onChange={(_, v) => setFilter('item', v?.id)}
							renderInput={(p) => <TextField {...p} label="Item" />} />
					</Box>
				</Box>
			</Collapse>
			<Divider />
		</>
	);

	const pageHeader = (
		<AdminPageHeader
			dense
			accent={accent}
			icon="lucide:badge-check"
			title="Approved Payments"
			subtitle="Invoices approved for payment with outstanding balance — record payments here"
		/>
	);

	const content = (
		<AdminListLayout
			dense
			accent={accent}
			title="All approved invoices"
			totalCount={totalCount}
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon="lucide:badge-check"
			emptyTitle="No invoices awaiting payment"
			emptyHint="Purchase invoices approved for payment will appear here."
			kpis={
				<>
					<KpiTile icon="lucide:badge-check" label="Approved invoices" value={totalCount.toLocaleString()}
						color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:circle-dollar-sign" label="Paid" hint="On this page"
						value={fmtINR(summary.paid)} color="#10b981" tint="rgba(16,185,129,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:clock" label="Outstanding" hint="On this page"
						value={fmtINR(summary.outstanding)} color="#f59e0b" tint="rgba(245,158,11,0.14)" isLoading={isLoading} />
				</>
			}
			headerExtra={headerExtra}
			pagination={{ pageIndex, pageSize, totalRows: totalCount,
				onPageChange: setPageIndex, onPageSizeChange: (s) => { setPageSize(s); setPageIndex(0); } }}
			desktop={
				<AdminDataTable<PurchaseInvoice> minTableWidth={1200} enableColumnPinning
					data={rows}
					columns={columns}
					muiTableBodyRowProps={({ row }) => {
						const outstanding = Number(row.original.grand_total) - Number(row.original.paid_amount || 0);
						const canPay =
							row.original.status === 'verified' &&
							row.original.payment_approval_status === 'approved' &&
							canRecordPayment &&
							outstanding > 0;
						return canPay
							? { sx: { cursor: 'pointer', '&:hover td': { bgcolor: 'action.hover' } }, onClick: () => handleOpenPaymentDialog(row.original) }
							: { sx: { '&:hover td': { bgcolor: 'action.hover' } } };
					}}
					displayColumnDefOptions={{ 'mrt-row-actions': {
						header: '', size: 56,
						muiTableHeadCellProps: { align: 'right' },
						muiTableBodyCellProps: { align: 'right' }
					} }}
					renderRowActionMenuItems={({ closeMenu, row }) => [
						<MenuItem key="pay"
							disabled={
								row.original.status !== 'verified' ||
								row.original.payment_approval_status !== 'approved' ||
								!canRecordPayment
							}
							onClick={() => { handleOpenPaymentDialog(row.original); closeMenu(); }}>
							<ListItemIcon><FuseSvgIcon size={16}>lucide:credit-card</FuseSvgIcon></ListItemIcon>
							Make payment
						</MenuItem>,
						<MenuItem key="print-pay"
							disabled={!Number(row.original.paid_amount) || fetchingPrintId === row.original.id}
							onClick={async () => { closeMenu(); await handlePrintDetails(row.original.id!); }}>
							<ListItemIcon>
								{fetchingPrintId === row.original.id
									? <CircularProgress size={18} />
									: <FuseSvgIcon size={16}>lucide:receipt</FuseSvgIcon>}
							</ListItemIcon>
							Print payment details
						</MenuItem>,
						<MenuItem key="print"
							onClick={() => { navigate(`/apps/purchases/invoices/${row.original.id}/print`); closeMenu(); }}>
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
							onClick={() => handleOpenPaymentDialog(r)}
							ariaLabel={`Pay ${r.invoice_number}`}>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 700, fontFamily: 'monospace' }}>{r.invoice_number}</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5 }}>
								{r.supplier_detail?.name ?? '—'} · {r.invoice_date}
							</Typography>
							<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
								<Chip label={fmtINR(r.grand_total)} size="small" variant="outlined"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
								<Chip label={`Paid ${fmtINR(r.paid_amount)}`} size="small" color="success"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
								<Chip label={`Due ${fmtINR(Number(r.grand_total) - Number(r.paid_amount || 0))}`}
									size="small" color="error"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
							</Stack>
						</MobileListItem>
					))}
				</>
			}
		/>
	);

	return (
		<>
			<AdminPageCarded
				header={pageHeader}
				content={content}
				scroll={isMobile ? 'page' : 'content'}
			/>

			{selectedInvoice && (
				<PurchasePaymentDialog
					open={paymentDialogOpen}
					onClose={() => setPaymentDialogOpen(false)}
					onSubmit={handleSubmitPayment}
					supplierName={selectedInvoice.supplier_detail?.name ?? selectedInvoice.supplier_name ?? ''}
					supplierId={selectedInvoice.supplier}
					invoiceId={selectedInvoice.id!}
					outstandingAmount={Number(selectedInvoice.grand_total) - Number(selectedInvoice.paid_amount || 0)}
				/>
			)}

			<PaymentDetailsPrintDialog
				payments={printPayments}
				open={printOpen}
				onClose={() => { setPrintOpen(false); setPrintPayments([]); }}
			/>
		</>
	);
}