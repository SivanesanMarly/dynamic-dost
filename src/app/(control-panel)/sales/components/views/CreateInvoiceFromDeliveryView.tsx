import { useState, useMemo } from 'react';
import {
	Alert, Autocomplete, Box, Button, Chip, Paper, Stack, TextField, Tooltip, Typography
} from '@mui/material';
import { type MRT_ColumnDef, type MRT_RowSelectionState } from 'material-react-table';
import { useNavigate } from 'react-router';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import FusePageCarded from '@fuse/core/FusePageCarded';
import { styled } from '@mui/material/styles';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import DataTable from 'src/components/data-table/DataTable';
import {
	ADMIN_ACCENTS, AdminPageHeader, GradientButton, KpiTile, TileAvatar
} from '@/components/admin/AdminUI';
import { useCustomersMinimal } from 'src/app/(control-panel)/customers/api/hooks/useCustomers';
import type { CustomerMinimal } from 'src/app/(control-panel)/customers/api/types';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/utils/api';
import type { CustomerDeliveryChallan, PaginatedResponse } from 'src/app/(control-panel)/delivery/api/types';

const accent = ADMIN_ACCENTS.salesInvoice;

const Root = styled(FusePageCarded)(({ theme }) => ({
	'& .container': { maxWidth: '100%!important' },
	/* smaller side padding for the page header so it lines up with the content */
	'& .FusePageCarded-header > div': {
		paddingLeft: theme.spacing(1),
		paddingRight: theme.spacing(1),
		[theme.breakpoints.up('sm')]: { paddingLeft: theme.spacing(1.5), paddingRight: theme.spacing(1.5) }
	}
}));

async function parseApiError(e: unknown): Promise<string> {
	if (e && typeof e === 'object' && 'response' in e) {
		try {
			const body = await (e as { response: Response }).response.json();
			if (body?.detail) return String(body.detail);
			const first = Object.values(body)[0];
			if (Array.isArray(first)) return first[0] as string;
			return JSON.stringify(body);
		} catch { /* fall through */ }
	}
	if (e instanceof Error) return e.message;
	return 'An unexpected error occurred.';
}

export default function CreateInvoiceFromDeliveryView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const navigate = useNavigate();

	const [selectedCustomer, setSelectedCustomer] = useState<CustomerMinimal | null>(null);
	const [dateFrom, setDateFrom]   = useState('');
	const [dateTo, setDateTo]       = useState('');
	const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
	const [rowSelection, setRowSelection] = useState<MRT_RowSelectionState>({});
	const [page, setPage]           = useState(0);
	const [pageSize, setPageSize]   = useState(20);
	const [error, setError]         = useState('');

	const { data: customers } = useCustomersMinimal();

	const filterParams: Record<string, string> = {
		status: 'dispatched,delivered',
		no_invoice: 'true',
		page_size: String(pageSize),
		page: String(page + 1)
	};
	if (selectedCustomer) filterParams.customer = String(selectedCustomer.id);
	if (dateFrom) filterParams.date_from = dateFrom;
	if (dateTo)   filterParams.date_to   = dateTo;

	const { data, isLoading } = useQuery<PaginatedResponse<CustomerDeliveryChallan>>({
		queryKey: ['delivery', 'customer-dc', 'pending-invoice', filterParams],
		queryFn: () => {
			const q = new URLSearchParams(filterParams);
			return api.get(`delivery/customer-dc/?${q}`).json();
		},
		enabled: !!selectedCustomer
	});

	const rows = data?.results ?? [];
	const totalCount = data?.count ?? 0;

	const selectedIds = useMemo(
		() => Object.keys(rowSelection).filter(k => rowSelection[k]).map(Number),
		[rowSelection]
	);

	function handlePreview() {
		if (selectedIds.length === 0) {
			setError('Please select at least one delivery.');
			return;
		}
		if (!invoiceDate) {
			setError('Invoice date is required.');
			return;
		}
		setError('');
		navigate('/apps/sales/invoice-preview', {
			state: { cdc_ids: selectedIds, invoice_date: invoiceDate }
		});
	}

	const columns: MRT_ColumnDef<CustomerDeliveryChallan>[] = [
		{ header: '#', id: 'index', size: 56, enableSorting: false,
			Cell: ({ row }) => (
				<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
					{page * pageSize + row.index + 1}
				</Typography>
			),
			muiTableHeadCellProps: { align: 'center' }, muiTableBodyCellProps: { align: 'center' } },
		{ accessorKey: 'dc_number', header: 'DC No.', size: 140,
			Cell: ({ row }) => (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
					<TileAvatar label={row.original.dc_number ?? 'D'} color={accent.solid} icon="lucide:truck" />
					<Typography noWrap sx={{ fontSize: 13.5, fontWeight: 700, fontFamily: 'monospace' }}>
						{row.original.dc_number}
					</Typography>
				</Box>
			) },
		{ accessorKey: 'dc_date', header: 'Date', size: 110 },
		{ accessorKey: 'status', header: 'Status', size: 120,
			Cell: ({ cell }) => (
				<Chip label={cell.getValue<string>()} size="small"
					color={cell.getValue<string>() === 'dispatched' ? 'info' : 'success'}
					sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, textTransform: 'capitalize' }} />
			) },
		{ id: 'items_summary', header: 'Items', size: 340, enableSorting: false,
			Cell: ({ row }) => {
				const items = row.original.items ?? [];
				if (!items.length) return <Typography variant="caption" color="text.disabled">—</Typography>;
				return (
					<Stack spacing={0.25}>
						{items.map((it, i) => (
							<Typography key={i} variant="caption">
								{it.product_name ?? it.product_code ?? `#${it.product}`}
								{' × '}
								<span style={{ fontFamily: 'monospace' }}>{parseFloat(it.dc_quantity).toFixed(3)}</span>
								{' '}{it.uom_code}
							</Typography>
						))}
					</Stack>
				);
			} },
		{ accessorKey: 'transport_name', header: 'Transport', size: 150 }
	];

	const pageHeader = (
		<AdminPageHeader
			accent={accent}
			icon="lucide:file-plus"
			title="Create Invoice from Deliveries"
			subtitle="Pick a customer, select dispatched DCs, then preview and confirm the invoice"
			actions={
				<GradientButton accent={accent} onClick={handlePreview} disabled={selectedIds.length === 0}
					startIcon={<FuseSvgIcon size={16}>lucide:eye</FuseSvgIcon>}>
					Preview invoice ({selectedIds.length})
				</GradientButton>
			}
		/>
	);

	return (
		<>
			<Root
				header={pageHeader}
				content={
					<Box sx={{ px: { xs: 1, sm: 1.5 }, py: { xs: 2, sm: 3 }, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
						{/* KPIs */}
						<Box sx={{
							display: 'grid', gap: 1.5,
							gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fit, minmax(210px, 1fr))' }
						}}>
							<KpiTile icon="lucide:clipboard-check" label="Selected deliveries"
								value={selectedIds.length.toLocaleString()}
								color={accent.solid} tint={accent.tint} isLoading={false} />
							<KpiTile icon="lucide:list" label="Pending on page"
								hint={selectedCustomer ? 'Loaded' : 'Pick a customer'}
								value={rows.length.toLocaleString()}
								color="#0ea5e9" tint="rgba(14,165,233,0.12)" isLoading={isLoading} />
							<KpiTile icon="lucide:calendar" label="Invoice date"
								value={invoiceDate || '—'}
								color="#f59e0b" tint="rgba(245,158,11,0.14)" isLoading={false} />
						</Box>

						{error && (
							<Alert severity="error" onClose={() => setError('')}>{error}</Alert>
						)}

						{/* Filter card */}
						<Paper sx={{ p: 2.5, borderRadius: 3, border: 1, borderColor: 'divider' }}>
							<Stack direction="row" alignItems="center" spacing={1} mb={2}>
								<FuseSvgIcon size={18} sx={{ color: accent.solid }}>lucide:funnel</FuseSvgIcon>
								<Typography variant="subtitle2" fontWeight={700}>Filter deliveries</Typography>
							</Stack>
							<Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} flexWrap="wrap" alignItems="center">
								<Autocomplete
									size="small"
									sx={{ minWidth: 300 }}
									options={customers ?? []}
									getOptionLabel={(c: CustomerMinimal) => `${c.customer_code} – ${c.name}`}
									isOptionEqualToValue={(o, v) => o.id === v.id}
									value={selectedCustomer}
									onChange={(_, val) => {
										setSelectedCustomer(val);
										setRowSelection({});
										setPage(0);
									}}
									renderInput={params => (
										<TextField {...params} label="Customer *"
											placeholder="Select customer to load deliveries" />
									)}
								/>
								<TextField size="small" label="DC date from" type="date"
									value={dateFrom}
									onChange={e => { setDateFrom(e.target.value); setPage(0); setRowSelection({}); }}
									InputLabelProps={{ shrink: true }}
									sx={{ minWidth: 160 }} />
								<TextField size="small" label="DC date to" type="date"
									value={dateTo}
									onChange={e => { setDateTo(e.target.value); setPage(0); setRowSelection({}); }}
									InputLabelProps={{ shrink: true }}
									sx={{ minWidth: 160 }} />
								{(dateFrom || dateTo) && (
									<Button size="small" variant="outlined" color="inherit"
										onClick={() => { setDateFrom(''); setDateTo(''); setPage(0); setRowSelection({}); }}
										startIcon={<FuseSvgIcon size={14}>lucide:x</FuseSvgIcon>}
										sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, borderColor: 'divider' }}>
										Clear dates
									</Button>
								)}
							</Stack>
							<Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center" flexWrap="wrap" sx={{ mt: 2 }}>
								<TextField size="small" label="Invoice date *" type="date"
									value={invoiceDate}
									onChange={e => setInvoiceDate(e.target.value)}
									InputLabelProps={{ shrink: true }}
									sx={{ minWidth: 180 }} />
								<Typography variant="caption" color="text.secondary">
									Taxes, charges, and remarks are set on the next screen.
								</Typography>
							</Stack>
						</Paper>

						{!selectedCustomer && (
							<Alert severity="info" icon={<FuseSvgIcon size={18}>lucide:info</FuseSvgIcon>}>
								Select a customer above to load their pending-invoice deliveries.
							</Alert>
						)}

						{selectedCustomer && (
							<Paper sx={{ borderRadius: 3, border: 1, borderColor: 'divider', overflow: 'hidden' }}>
								{selectedIds.length > 0 && (
									<Box sx={{ px: 2.5, py: 1.25, bgcolor: accent.tint, borderBottom: 1, borderColor: 'divider' }}>
										<Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2} flexWrap="wrap">
											<Stack direction="row" alignItems="center" spacing={1.5}>
												<Chip label={selectedIds.length} size="small"
													sx={{ fontWeight: 700, bgcolor: accent.solid, color: '#fff' }} />
												<Typography variant="body2" fontWeight={600}>
													delivery challan{selectedIds.length !== 1 ? 's' : ''} selected
												</Typography>
											</Stack>
											<Stack direction="row" spacing={1}>
												<Button size="small" variant="outlined" color="inherit"
													onClick={() => setRowSelection({})}
													sx={{ textTransform: 'none', fontWeight: 600 }}>Clear</Button>
												<Tooltip title="Preview invoice, add taxes & charges, then confirm">
													<GradientButton accent={accent} onClick={handlePreview}
														startIcon={<FuseSvgIcon size={16}>lucide:eye</FuseSvgIcon>}>
														Preview invoice
													</GradientButton>
												</Tooltip>
											</Stack>
										</Stack>
									</Box>
								)}

								<DataTable<CustomerDeliveryChallan>
									data={rows}
									columns={columns}
									enableRowSelection
									getRowId={row => String(row.id)}
									onRowSelectionChange={setRowSelection}
									state={{ isLoading, rowSelection }}
									manualPagination
									onPaginationChange={(updater) => {
										const next = typeof updater === 'function' ? updater({ pageIndex: page, pageSize }) : updater;
										setPage(next.pageIndex);
										setPageSize(next.pageSize);
									}}
									enableGlobalFilter={false}
									enableTopToolbar={false}
									enableBottomToolbar={false}
									enableColumnOrdering={false}
									enableGrouping={false}
									enableColumnActions={false}
									enableStickyHeader
									muiTableContainerProps={{ sx: { overflow: 'auto', maxHeight: 'max(320px, 60vh)' } }}
									muiTablePaperProps={{ elevation: 0, square: true, sx: { boxShadow: 'none', bgcolor: 'transparent', minWidth: 0, maxWidth: '100%' } }}
									muiTableProps={{ sx: { minWidth: 900 } }}
									muiTableHeadCellProps={{ sx: {
										fontSize: 12, fontWeight: 700, color: 'text.secondary',
										backgroundColor: 'background.paper',
										backgroundImage: 'linear-gradient(rgba(128,128,128,0.10), rgba(128,128,128,0.10))',
										position: 'sticky', top: 0, zIndex: 3, py: 1.25, whiteSpace: 'nowrap'
									} }}
									muiTableBodyCellProps={{ sx: { py: 1.25, borderColor: 'divider' } }}
									renderEmptyRowsFallback={() => (
										<Box sx={{ p: 4, textAlign: 'center' }}>
											<FuseSvgIcon size={40} sx={{ color: 'text.disabled', mb: 1 }}>lucide:inbox</FuseSvgIcon>
											<Typography color="text.secondary">
												No dispatched/delivered challans pending invoice for this customer.
											</Typography>
										</Box>
									)}
								/>
							</Paper>
						)}
					</Box>
				}
				scroll={isMobile ? 'page' : 'content'}
			/>
		</>
	);
}