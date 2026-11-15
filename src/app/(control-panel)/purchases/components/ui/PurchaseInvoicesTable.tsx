import { useMemo, useState, useEffect } from 'react';
import { MRT_ColumnDef } from 'material-react-table';
import {
	ListItemIcon, MenuItem, TextField, Autocomplete, Badge, Collapse, Box, Chip,
	Typography, Popover, Stack, Divider, Tooltip, Button
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useNavigate, useSearchParams } from 'react-router';
import { usePurchaseInvoices } from '../../api/hooks/usePurchaseInvoices';
import { useApprovePurchaseInvoicePayment } from '../../api/hooks/useApprovePurchaseInvoicePayment';
import { useRejectPurchaseInvoicePayment } from '../../api/hooks/useRejectPurchaseInvoicePayment';
import { useCreatePurchasePayment } from '../../api/hooks/useCreatePurchasePayment';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { PurchaseInvoice, PurchaseInvoiceFilters } from '../../api/types';
import { format } from 'date-fns/format';
import { useSnackbar } from 'notistack';
import ApprovePaymentDialog from '../dialogs/ApprovePaymentDialog';
import PurchasePaymentDialog from '../dialogs/PurchasePaymentDialog';
import { useAppPermission } from '@/contexts/PermissionProvider';
import { useExportPurchaseInvoices } from '../../api/hooks/useExportPurchaseInvoices';
import DateRangeFilter from 'src/components/DateRangeFilter';
import StatusChip from 'src/components/StatusChip';
import AmountDisplay from 'src/components/AmountDisplay';
import { useTableFilters } from 'src/hooks/useTableFilters';
import { PurchasesShell, PurchasesDataTable, PurchasesSearchField, purchasesAccent } from './PurchasesShell';

const PAYMENT_STATUS_COLORS: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'error'> = {
	pending: 'warning', approved: 'success', rejected: 'error'
};

function PurchaseInvoicesTable() {
	const { hasPermission } = useAppPermission();
	const canView = hasPermission(['perm:purchase-invoices.view']);
	const canVerify = hasPermission(['perm:purchase-invoices.verify']);
	const canApprovePayment = hasPermission(['perm:purchase-invoices.payment-approval']);
	const canExport = hasPermission(['perm:purchase-invoices.export']);
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const { enqueueSnackbar } = useSnackbar();
	const exportMutation = useExportPurchaseInvoices();

	const { filters, debounced, setFilter, resetFilters, pageIndex, pageSize, setPageIndex, setPageSize, activeCount } =
		useTableFilters({
			fromDate: null as Date | null,
			toDate: null as Date | null,
			status: searchParams.get('status') || '',
			paymentStatus: searchParams.get('payment_approval_status') || '',
			purchaseOrder: undefined as string | undefined,
			grn: undefined as string | undefined,
			supplier: undefined as number | undefined,
			item: undefined as number | undefined
		});

	const [filtersOpen, setFiltersOpen] = useState(false);
	const [approvalDialogOpen, setApprovalDialogOpen] = useState(false);
	const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
	const [selectedInvoices, setSelectedInvoices] = useState<PurchaseInvoice[]>([]);
	const [selectedInvoiceForPayment, setSelectedInvoiceForPayment] = useState<PurchaseInvoice | null>(null);
	const [payApprovalAnchor, setPayApprovalAnchor] = useState<{ el: HTMLElement; invoice: PurchaseInvoice } | null>(null);
	const [popoverRemarks, setPopoverRemarks] = useState('Approved for payment');

	const apiFilters: PurchaseInvoiceFilters = {
		from_date: debounced.fromDate ? format(debounced.fromDate, 'yyyy-MM-dd') : undefined,
		to_date: debounced.toDate ? format(debounced.toDate, 'yyyy-MM-dd') : undefined,
		status: debounced.status || undefined,
		payment_approval_status: debounced.paymentStatus || undefined,
		purchase_order: debounced.purchaseOrder,
		grn: debounced.grn,
		supplier: debounced.supplier,
		item: debounced.item,
		page: pageIndex,
		page_size: pageSize
	};

	const { data: invoices, isLoading } = usePurchaseInvoices(apiFilters);
	const { data: products } = useProducts();
	const { data: suppliers } = useSuppliers();
	const approvePaymentMutation = useApprovePurchaseInvoicePayment();
	const rejectPaymentMutation = useRejectPurchaseInvoicePayment();
	const createPaymentMutation = useCreatePurchasePayment();

	const handleExport = () => {
		const invoice_ids = invoices?.results?.map(i => i.id);
		exportMutation.mutate({ invoice_ids }, {
			onSuccess: () => enqueueSnackbar('Export successful', { variant: 'success' }),
			onError: () => enqueueSnackbar('Export failed', { variant: 'error' })
		});
	};

	const openApprovalDialog = (rows: PurchaseInvoice[]) => {
		setSelectedInvoices(rows);
		setApprovalDialogOpen(true);
	};

	const submitApproval = (remarks: string) => {
		selectedInvoices.forEach(inv => approvePaymentMutation.mutate(
			{ invoiceId: inv.id, remarks },
			{ onSuccess: () => enqueueSnackbar(`Invoice ${inv.invoice_number} payment approved`, { variant: 'success' }) }
		));
		setApprovalDialogOpen(false);
	};

	const submitRejection = (remarks: string) => {
		selectedInvoices.forEach(inv => rejectPaymentMutation.mutate(
			{ invoiceId: inv.id, remarks },
			{ onSuccess: () => enqueueSnackbar(`Invoice ${inv.invoice_number} payment rejected`, { variant: 'warning' }) }
		));
		setApprovalDialogOpen(false);
	};

	const submitPayment = (data: any) => {
		if (!selectedInvoiceForPayment) return;
		createPaymentMutation.mutate(
			{ ...data, supplier: selectedInvoiceForPayment.supplier, invoice: selectedInvoiceForPayment.id },
			{
				onSuccess: () => { enqueueSnackbar('Payment recorded', { variant: 'success' }); setPaymentDialogOpen(false); },
				onError: () => enqueueSnackbar('Failed to record payment', { variant: 'error' })
			}
		);
	};

	const columns = useMemo<MRT_ColumnDef<PurchaseInvoice>[]>(() => [
		{
			accessorKey: 'invoice_number', header: 'Invoice No', size: 150,
			Cell: ({ row }) => (
				<Button size="small" onClick={() => navigate(`/apps/purchases/invoices/${row.original.id}/print`)} sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
					{row.original.invoice_number}
				</Button>
			)
		},
		{ accessorKey: 'invoice_date', header: 'Invoice Date', size: 120 },
		{ accessorKey: 'supplier_detail.name', header: 'Supplier', size: 180 },
		{ accessorKey: 'purchase_order_detail.order_number', header: 'PO No', size: 130 },
		{ accessorKey: 'grn_detail.grn_number', header: 'GRN No', size: 130 },
		{ accessorKey: 'status', header: 'Invoice Status', size: 130, Cell: ({ row }) => <StatusChip status={row.original.status} /> },
		{
			accessorKey: 'payment_approval_status', header: 'Payment', size: 150,
			Cell: ({ row }) => {
				const status = row.original.payment_approval_status;
				const isPending = canApprovePayment && status === 'pending' && row.original.status === 'verified';
				return (
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
						<StatusChip
							status={status} colorMap={PAYMENT_STATUS_COLORS}
							onClick={isPending ? (e) => { setPopoverRemarks('Approved for payment'); setPayApprovalAnchor({ el: e.currentTarget, invoice: row.original }); } : undefined}
							clickable={isPending}
						/>
						{isPending && <Typography variant="caption" color="warning.main" sx={{ fontSize: '0.65rem' }}>Click to act</Typography>}
					</Box>
				);
			}
		},
		{ accessorKey: 'grand_total', header: 'Total Amount', size: 140, Cell: ({ row }) => <AmountDisplay value={row.original.grand_total} /> }
	], [canApprovePayment]);

	const advancedFilterCount = [debounced.fromDate, debounced.toDate, debounced.purchaseOrder, debounced.grn, debounced.supplier, debounced.item].filter(Boolean).length;

	return (
		<PurchasesShell
			icon="lucide:file-text"
			title="Purchase Invoices"
			subtitle="Invoices, verification and payment approvals"
			accent={purchasesAccent}
			kpis={[
				{ label: 'Total Invoices', value: invoices?.count ?? 0, icon: 'lucide:file-text' },
				{ label: 'Pending Payment', value: invoices?.results?.filter(i => i.payment_approval_status === 'pending').length ?? 0, icon: 'lucide:clock', color: '#f59e0b', tint: 'rgba(245, 158, 11, 0.12)' },
				{ label: 'Approved', value: invoices?.results?.filter(i => i.payment_approval_status === 'approved').length ?? 0, icon: 'lucide:circle-check', color: '#10b981', tint: 'rgba(16, 185, 129, 0.12)' },
				{ label: 'Rejected', value: invoices?.results?.filter(i => i.payment_approval_status === 'rejected').length ?? 0, icon: 'lucide:circle-x', color: '#ef4444', tint: 'rgba(239, 68, 68, 0.12)' }
			]}
			actions={
				canExport ? (
					<Button variant="outlined" onClick={handleExport} startIcon={<FuseSvgIcon size={16}>lucide:download</FuseSvgIcon>}>
						Export
					</Button>
				) : null
			}
			filters={
				<>
					{invoices && (
						<Box component="span" sx={{ px: 1.25, height: 28, display: 'inline-flex', alignItems: 'center', bgcolor: purchasesAccent.tint, color: purchasesAccent.solid, borderRadius: 1.5, fontSize: 12, fontWeight: 600 }}>
							{invoices.count.toLocaleString()} total
						</Box>
					)}
					<Badge badgeContent={advancedFilterCount} color="primary" invisible={advancedFilterCount === 0 || filtersOpen}>
						<Button
							size="small"
							variant={filtersOpen ? 'contained' : 'outlined'}
							startIcon={<FuseSvgIcon size={16}>lucide:sliders-horizontal</FuseSvgIcon>}
							onClick={() => setFiltersOpen(v => !v)}
						>
							{filtersOpen ? 'Hide Filters' : `More Filters${advancedFilterCount ? ` (${advancedFilterCount})` : ''}`}
						</Button>
					</Badge>
					{activeCount > 0 && <Button size="small" color="inherit" onClick={resetFilters}>Clear all</Button>}
				</>
			}
		>
			{/* Quick status chips */}
			<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', px: 1.5, py: 1.25, borderBottom: 1, borderColor: 'divider' }}>
				<Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mr: 1, alignSelf: 'center' }}>Invoice:</Typography>
				{[{ value: '', label: 'All' }, { value: 'draft', label: 'Draft' }, { value: 'verified', label: 'Verified' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }, { value: 'cancelled', label: 'Cancelled' }].map(o => (
					<Chip
						key={o.value}
						label={o.label}
						onClick={() => setFilter('status', o.value)}
						variant={filters.status === o.value ? 'filled' : 'outlined'}
						color={filters.status === o.value ? 'primary' : 'default'}
						size="small"
						sx={{ fontWeight: filters.status === o.value ? 700 : 500 }}
					/>
				))}
			</Box>
			<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', px: 1.5, py: 1.25, borderBottom: 1, borderColor: 'divider' }}>
				<Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mr: 1, alignSelf: 'center' }}>Payment:</Typography>
				{[{ value: '', label: 'All' }, { value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }].map(o => (
					<Chip
						key={o.value}
						label={o.label}
						onClick={() => setFilter('paymentStatus', o.value)}
						variant={filters.paymentStatus === o.value ? 'filled' : 'outlined'}
						color={filters.paymentStatus === o.value ? (o.value === 'pending' ? 'warning' : o.value === 'rejected' ? 'error' : 'success') : 'default'}
						size="small"
						sx={{ fontWeight: filters.paymentStatus === o.value ? 700 : 500 }}
					/>
				))}
			</Box>

			<Collapse in={filtersOpen}>
				<Box sx={{ p: 1.5, borderBottom: 1, borderColor: 'divider' }}>
					<Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fit, minmax(220px, 1fr))' } }}>
						<DateRangeFilter fromDate={filters.fromDate} toDate={filters.toDate} onFromChange={(d) => setFilter('fromDate', d)} onToChange={(d) => setFilter('toDate', d)} />
						<TextField label="PO Number" size="small" value={filters.purchaseOrder ?? ''} onChange={(e) => setFilter('purchaseOrder', e.target.value || undefined)} />
						<TextField label="GRN Number" size="small" value={filters.grn ?? ''} onChange={(e) => setFilter('grn', e.target.value || undefined)} />
						<Autocomplete
							options={products ?? []}
							getOptionLabel={(o) => o.name}
							value={products?.find(p => p.id === filters.item) ?? null}
							onChange={(_, v) => setFilter('item', v?.id ?? undefined)}
							size="small"
							renderInput={(params) => <TextField {...params} label="Item" size="small" />}
						/>
						<Autocomplete
							options={suppliers ?? []}
							getOptionLabel={(o) => o.name}
							value={suppliers?.find(s => s.id === filters.supplier) ?? null}
							onChange={(_, v) => setFilter('supplier', v?.id ?? undefined)}
							size="small"
							renderInput={(params) => <TextField {...params} label="Supplier" size="small" />}
						/>
					</Box>
				</Box>
			</Collapse>

			<ApprovePaymentDialog
				open={approvalDialogOpen}
				onClose={() => setApprovalDialogOpen(false)}
				onApprove={submitApproval}
				onReject={submitRejection}
				invoiceCount={selectedInvoices.length}
			/>
			{selectedInvoiceForPayment && (
				<PurchasePaymentDialog
					open={paymentDialogOpen}
					onClose={() => setPaymentDialogOpen(false)}
					onSubmit={submitPayment}
					supplierName={selectedInvoiceForPayment.supplier_detail?.name ?? selectedInvoiceForPayment.supplier_name ?? ''}
					supplierId={selectedInvoiceForPayment.supplier}
					invoiceId={selectedInvoiceForPayment.id}
					outstandingAmount={Number(selectedInvoiceForPayment.outstanding_amount ?? selectedInvoiceForPayment.grand_total)}
				/>
			)}

			<Popover
				open={Boolean(payApprovalAnchor)}
				anchorEl={payApprovalAnchor?.el}
				onClose={() => setPayApprovalAnchor(null)}
				anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
				PaperProps={{ elevation: 4, sx: { borderRadius: 2 } }}
			>
				<Stack sx={{ p: 2, gap: 1.5, minWidth: 260 }}>
					<Box>
						<Typography variant="body2" fontWeight={700}>Payment Review</Typography>
						<Typography variant="caption" color="text.secondary">
							{payApprovalAnchor?.invoice.invoice_number} — {payApprovalAnchor?.invoice.supplier_detail?.name}
						</Typography>
					</Box>
					<TextField
						size="small" label="Remarks" value={popoverRemarks}
						onChange={(e) => setPopoverRemarks(e.target.value)}
						multiline rows={2} fullWidth
					/>
					<Stack direction="row" gap={1}>
						<Button size="small" color="error" variant="outlined" fullWidth
							onClick={() => {
								const inv = payApprovalAnchor!.invoice;
								setPayApprovalAnchor(null);
								rejectPaymentMutation.mutate({ invoiceId: inv.id, remarks: popoverRemarks }, {
									onSuccess: () => enqueueSnackbar(`Payment for ${inv.invoice_number} rejected`, { variant: 'warning' })
								});
							}}>
							Reject
						</Button>
						<Button size="small" color="success" variant="contained" fullWidth
							onClick={() => {
								const inv = payApprovalAnchor!.invoice;
								setPayApprovalAnchor(null);
								approvePaymentMutation.mutate({ invoiceId: inv.id, remarks: popoverRemarks }, {
									onSuccess: () => enqueueSnackbar(`Payment for ${inv.invoice_number} approved`, { variant: 'success' })
								});
							}}>
							Approve
						</Button>
					</Stack>
				</Stack>
			</Popover>

			<PurchasesDataTable
				data={invoices?.results ?? []}
				rowCount={invoices?.count ?? 0}
				state={{ isLoading, pagination: { pageIndex, pageSize } }}
				manualPagination
				onPaginationChange={(updater) => {
					const next = typeof updater === 'function' ? updater({ pageIndex, pageSize }) : updater;
					setPageIndex(next.pageIndex);
					setPageSize(next.pageSize);
				}}
				muiPaginationProps={{ rowsPerPageOptions: [5, 10, 20, 50, 100, 200], showFirstButton: true, showLastButton: true }}
				columns={columns}
				renderRowActionMenuItems={({ row, closeMenu }) => [
					<MenuItem key="view" disabled={!canView} onClick={() => { navigate(`/apps/purchases/invoices/${row.original.id}/print`); closeMenu(); }}>
						<ListItemIcon><FuseSvgIcon>lucide:printer</FuseSvgIcon></ListItemIcon>View / Print
					</MenuItem>,
					<MenuItem key="edit" disabled={!canVerify || row.original.status === 'verified'} onClick={() => { navigate(`/apps/purchases/invoices/${row.original.id}`); closeMenu(); }}>
						<ListItemIcon><FuseSvgIcon>lucide:pencil</FuseSvgIcon></ListItemIcon>Edit
					</MenuItem>,
					<MenuItem key="approve-payment" disabled={!canApprovePayment || row.original.status !== 'verified' || row.original.payment_approval_status !== 'pending'} onClick={() => { openApprovalDialog([row.original]); closeMenu(); }}>
						<ListItemIcon><FuseSvgIcon>lucide:circle-check</FuseSvgIcon></ListItemIcon>Approve Payment
					</MenuItem>,
					<MenuItem key="record-payment" disabled={row.original.payment_approval_status !== 'approved'} onClick={() => { setSelectedInvoiceForPayment(row.original); setPaymentDialogOpen(true); closeMenu(); }}>
						<ListItemIcon><FuseSvgIcon>lucide:banknote</FuseSvgIcon></ListItemIcon>Record Payment
					</MenuItem>
				]}
			/>
		</PurchasesShell>
	);
}

export default PurchaseInvoicesTable;