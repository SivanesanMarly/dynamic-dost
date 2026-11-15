'use client';

import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useSnackbar } from 'notistack';
import {
	Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
	MenuItem, ListItemIcon, Stack, TextField, Tooltip, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import AdminPageCarded from '@/components/admin/AdminPageCarded';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { AdminDataTable } from '@/components/admin/AdminDataTable';
import AmountDisplay from 'src/components/AmountDisplay';
import {
	ADMIN_ACCENTS, AdminListLayout, AdminPageHeader, KpiTile,
	MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';
import { useTableFilters } from 'src/hooks/useTableFilters';
import { usePurchaseInvoices } from '../../api/hooks/usePurchaseInvoices';
import { useReapprovePurchaseInvoicePayment } from '../../api/hooks/useReapprovePurchaseInvoicePayment';
import { PurchaseInvoice } from '../../api/types';

const accent = ADMIN_ACCENTS.accounts;

function fmtINR(v: number | string | null | undefined): string {
	return Number(v || 0).toLocaleString('en-IN', {
		style: 'currency',
		currency: 'INR',
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	});
}

export default function RejectedPaymentsView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	const navigate = useNavigate();
	const { enqueueSnackbar } = useSnackbar();

	const { pageIndex, pageSize, setPageIndex, setPageSize } = useTableFilters({});

	const { data: invoices, isLoading, refetch, isFetching } = usePurchaseInvoices({
		payment_approval_status: 'rejected',
		page: pageIndex,
		page_size: pageSize
	});

	const reapproveMutation = useReapprovePurchaseInvoicePayment();
	const [dialogOpen, setDialogOpen] = useState(false);
	const [selectedInvoice, setSelectedInvoice] = useState<PurchaseInvoice | null>(null);
	const [reapproveRemarks, setReapproveRemarks] = useState('');

	const rows = invoices?.results ?? [];
	const totalCount = invoices?.count ?? 0;

	const totals = useMemo(() => ({
		rejected: totalCount,
		value: rows.reduce((s, r) => s + Number(r.grand_total || 0), 0)
	}), [rows, totalCount]);

	const openReapproveDialog = (invoice: PurchaseInvoice) => {
		setSelectedInvoice(invoice);
		setReapproveRemarks('');
		setDialogOpen(true);
	};

	const handleReapprove = () => {
		if (!selectedInvoice) return;
		reapproveMutation.mutate(
			{ invoiceId: selectedInvoice.id!, remarks: reapproveRemarks },
			{
				onSuccess: () => {
					enqueueSnackbar(`Payment for ${selectedInvoice.invoice_number} re-approved`, { variant: 'success' });
					setDialogOpen(false);
					refetch();
				},
				onError: () => enqueueSnackbar('Failed to re-approve payment', { variant: 'error' })
			}
		);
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
					<TileAvatar label={row.original.invoice_number ?? 'I'} color={accent.solid} icon="lucide:file-x" />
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
				<Typography variant="body2" fontWeight={600}>{row.original.supplier_detail?.name ?? '—'}</Typography>
			) },
		{ accessorKey: 'purchase_order_detail.order_number', header: 'PO No.', size: 140,
			Cell: ({ cell }) => cell.getValue<string>() ?? <Typography variant="caption" color="text.disabled">—</Typography> },
		{ accessorKey: 'grand_total', header: 'Total amount', size: 140,
			Cell: ({ row }) => <AmountDisplay value={row.original.grand_total} /> },
		{ accessorKey: 'payment_approval_remarks', header: 'Rejection remarks', size: 240,
			Cell: ({ row }) => (
				<Tooltip title={row.original.payment_approval_remarks ?? ''} placement="top">
					<Typography variant="body2" color="error"
						sx={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
						{row.original.payment_approval_remarks || '—'}
					</Typography>
				</Tooltip>
			) }
	], [pageIndex, pageSize]);

	const pageHeader = (
		<AdminPageHeader
			dense
			accent={accent}
			icon="lucide:shield-x"
			title="Rejected Payments"
			subtitle="Invoices whose payment was rejected — re-approve to send back for payment"
		/>
	);

	const content = (
		<AdminListLayout
			dense
			accent={accent}
			title="All rejected invoices"
			totalCount={totalCount}
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon="lucide:shield-check"
			emptyTitle="No rejected payments"
			emptyHint="Rejected invoices will appear here for re-approval."
			kpis={
				<>
					<KpiTile icon="lucide:shield-x" label="Rejected invoices" value={totals.rejected.toLocaleString()}
						color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:circle-dollar-sign" label="Total value" hint="On this page"
						value={fmtINR(totals.value)} color="#ef4444" tint="rgba(239,68,68,0.12)" isLoading={isLoading} />
				</>
			}
			pagination={{ pageIndex, pageSize, totalRows: totalCount,
				onPageChange: setPageIndex, onPageSizeChange: (s) => { setPageSize(s); setPageIndex(0); } }}
			desktop={
				<AdminDataTable<PurchaseInvoice> minTableWidth={1000} enableColumnPinning
					data={rows}
					columns={columns}
					muiTableBodyRowProps={{ sx: { '&:hover td': { bgcolor: 'action.hover' } } }}
					displayColumnDefOptions={{ 'mrt-row-actions': {
						header: 'Action', size: 130,
						muiTableHeadCellProps: { align: 'right' },
						muiTableBodyCellProps: { align: 'right' }
					} }}
					renderRowActionMenuItems={({ closeMenu, row }) => [
						<MenuItem key="reapprove" onClick={() => { openReapproveDialog(row.original); closeMenu(); }}>
							<ListItemIcon><FuseSvgIcon size={16}>lucide:refresh-cw</FuseSvgIcon></ListItemIcon>
							Re-approve payment
						</MenuItem>,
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
							leading={<TileAvatar label={r.invoice_number ?? 'I'} color={accent.solid} size={40} icon="lucide:file-x" />}
							onClick={() => openReapproveDialog(r)}
							ariaLabel={`Re-approve ${r.invoice_number}`}>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 700, fontFamily: 'monospace' }}>{r.invoice_number}</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5 }}>
								{r.supplier_detail?.name ?? '—'} · {r.invoice_date}
							</Typography>
							<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
								<Chip label={fmtINR(r.grand_total)} size="small" variant="outlined"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
								<Chip label="Re-approve" size="small" color="success"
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

			<Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="xs" fullWidth>
				<DialogTitle>Re-approve Payment</DialogTitle>
				<DialogContent>
					<Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
						Invoice: <strong>{selectedInvoice?.invoice_number}</strong>
						{selectedInvoice?.payment_approval_remarks && (
							<>
								<br />
								Rejected with: <em>{selectedInvoice.payment_approval_remarks}</em>
							</>
						)}
					</Typography>
					<TextField
						label="Re-approval remarks"
						value={reapproveRemarks}
						onChange={(e) => setReapproveRemarks(e.target.value)}
						multiline rows={3} fullWidth size="small" autoFocus
					/>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setDialogOpen(false)}>Cancel</Button>
					<Button variant="contained" color="success" onClick={handleReapprove}
						disabled={reapproveMutation.isPending}>
						Re-approve
					</Button>
				</DialogActions>
			</Dialog>
		</>
	);
}