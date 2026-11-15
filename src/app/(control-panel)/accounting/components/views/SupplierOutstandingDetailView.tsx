'use client';

import { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router';
import { type MRT_ColumnDef } from 'material-react-table';
import {
	Box, Button, Card, CardContent, Chip, Paper, Stack, Typography
} from '@mui/material';
import FusePageCarded from '@fuse/core/FusePageCarded';
import FuseLoading from '@fuse/core/FuseLoading';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import DataTable from 'src/components/data-table/DataTable';
import { ADMIN_ACCENTS, KpiTile } from '@/components/admin/AdminUI';
import { useSupplierOutstandingReport } from '../../api/hooks/useSupplierOutstandingReport';
import { useDebitNoteReport } from '@/app/(control-panel)/purchases/api/hooks/useDebitNoteReport';
import { DebitNoteReport } from '@/app/(control-panel)/purchases/api/types';

const accent = ADMIN_ACCENTS.accounts;

function fmtINR(v: number | string | null | undefined): string {
	return Number(v || 0).toLocaleString('en-IN', {
		style: 'currency',
		currency: 'INR',
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	});
}

const statusColor = (status: string): 'success' | 'error' | 'warning' => {
	switch (status) {
		case 'approved': return 'success';
		case 'cancelled': return 'error';
		default: return 'warning';
	}
};

export default function SupplierOutstandingDetailView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const { supplierId } = useParams<{ supplierId: string }>();
	const navigate = useNavigate();
	const supplierIdNum = Number(supplierId);

	const { data: outstandingData, isLoading: loadingOutstanding } = useSupplierOutstandingReport();
	const { data: debitNotes = [], isLoading: loadingDebitNotes } = useDebitNoteReport({ supplier: supplierIdNum });

	const supplier = outstandingData?.find((s) => s.supplier_id === supplierIdNum);

	const columns = useMemo<MRT_ColumnDef<DebitNoteReport>[]>(() => [
		{ header: 'S.No', Cell: ({ row }) => row.index + 1, enableSorting: false, size: 50 },
		{ accessorKey: 'debit_note_number', header: 'Debit Note No.', size: 160 },
		{ accessorKey: 'purchase_return_number', header: 'Return Ref.', size: 140 },
		{ accessorKey: 'invoice_number', header: 'Invoice No.', size: 140 },
		{ accessorKey: 'date', header: 'Date', size: 110 },
		{ accessorKey: 'status', header: 'Status', size: 110,
			Cell: ({ row }) => (
				<Chip label={row.original.status.toUpperCase()} color={statusColor(row.original.status)} size="small" />
			) },
		{ accessorKey: 'reason', header: 'Reason', size: 160 },
		{ accessorKey: 'total_amount', header: 'Sub Total', size: 120,
			Cell: ({ row }) => <Typography variant="body2">{fmtINR(row.original.total_amount)}</Typography> },
		{ accessorKey: 'tax_amount', header: 'Tax', size: 110,
			Cell: ({ row }) => <Typography variant="body2">{fmtINR(row.original.tax_amount)}</Typography> },
		{ accessorKey: 'grand_total', header: 'Grand Total', size: 130,
			Cell: ({ row }) => (
				<Typography variant="body2" fontWeight={700}>{fmtINR(row.original.grand_total)}</Typography>
			) },
		{ accessorKey: 'approved_by', header: 'Approved By', size: 140 },
	], []);

	const isLoading = loadingOutstanding || loadingDebitNotes;

	const header = (
		<div className="flex flex-auto flex-col py-4">
			<div className="flex min-w-0 flex-auto flex-col gap-2 sm:flex-row sm:items-center">
				<Stack direction="row" alignItems="center" gap={2} sx={{ width: '100%' }}>
					<Button
						size="small" variant="outlined"
						startIcon={<FuseSvgIcon size={16}>lucide:arrow-left</FuseSvgIcon>}
						onClick={() => navigate('/apps/accounting/supplier-outstanding-report')}
						sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
					>
						Back
					</Button>
					<Box>
						<Typography sx={{ fontSize: { xs: 22, sm: 28 }, fontWeight: 800, letterSpacing: -0.5 }}>
							{supplier?.supplier_name ?? 'Supplier Report'}
						</Typography>
						<Typography variant="caption" color="text.secondary">
							Supplier outstanding &amp; debit notes
						</Typography>
					</Box>
				</Stack>
			</div>
		</div>
	);

	const content = isLoading ? (
		<FuseLoading />
	) : (
		<Box sx={{ p: { xs: 2, md: 3 }, display: 'flex', flexDirection: 'column', gap: 3 }}>
			{supplier && (
				<Box sx={{
					display: 'grid', gap: 1.5,
					gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0,1fr))', lg: 'repeat(4, minmax(0,1fr))' }
				}}>
					<KpiTile icon="lucide:shopping-cart" label="Total purchases"
						value={fmtINR(supplier.debit_total)} color={accent.solid} tint={accent.tint} />
					<KpiTile icon="lucide:circle-check" label="Total payments"
						value={fmtINR(supplier.credit_total)} color="#10b981" tint="rgba(16,185,129,0.12)" />
					<KpiTile icon="lucide:file-minus" label="Debit notes"
						value={fmtINR(supplier.debit_note_total)} color="#f59e0b" tint="rgba(245,158,11,0.14)" />
					<KpiTile icon="lucide:clock" label="Outstanding"
						value={fmtINR(supplier.outstanding)}
						color={Number(supplier.outstanding) > 0 ? '#ef4444' : '#10b981'}
						tint={Number(supplier.outstanding) > 0 ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.12)'} />
				</Box>
			)}

			<Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
				<Box sx={{ px: 3, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1 }}>
					<FuseSvgIcon size={18} sx={{ color: accent.solid }}>lucide:file-minus</FuseSvgIcon>
					<Typography variant="subtitle1" fontWeight={700}>Debit Notes</Typography>
					<Chip label={`${debitNotes.length}`} size="small" sx={{ ml: 'auto' }} />
				</Box>
				<DataTable<DebitNoteReport>
					data={debitNotes}
					columns={columns}
					enableRowSelection={false}
					enableGlobalFilter={false}
					enableTopToolbar={false}
					enableBottomToolbar={false}
					enablePagination={false}
					enableColumnOrdering={false}
					enableGrouping={false}
					enableColumnActions={false}
					enableStickyHeader
					muiTableContainerProps={{ sx: { overflow: 'auto', maxHeight: '100%' } }}
					muiTablePaperProps={{ elevation: 0, square: true, sx: { boxShadow: 'none', bgcolor: 'transparent', minWidth: 1000 } }}
					muiTableHeadCellProps={{ sx: {
						fontSize: 12, fontWeight: 700, color: 'text.secondary',
						backgroundColor: 'background.paper',
						backgroundImage: 'linear-gradient(rgba(128,128,128,0.10), rgba(128,128,128,0.10))',
						py: 1.25, whiteSpace: 'nowrap'
					} }}
					muiTableBodyCellProps={{ sx: { py: 1.25, borderColor: 'divider' } }}
					muiTableBodyRowProps={{ sx: { '&:hover td': { bgcolor: 'action.hover' } } }}
				/>
			</Paper>
		</Box>
	);

	return (
		<FusePageCarded
			header={header}
			content={content}
			scroll={isMobile ? 'page' : 'content'}
		/>
	);
}