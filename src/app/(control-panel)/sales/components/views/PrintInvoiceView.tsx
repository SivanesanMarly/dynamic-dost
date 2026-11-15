'use client';

import { useState } from 'react';
import {
	Alert, Autocomplete, Box, Button, Chip, Dialog, DialogActions, DialogContent,
	DialogTitle, Divider, FormControl, InputLabel, ListItemIcon, MenuItem,
	Paper, Select, Stack, Table, TableBody, TableCell, TableHead, TableRow,
	TextField, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import FusePageCarded from '@fuse/core/FusePageCarded';
import { styled } from '@mui/material/styles';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import DataTable from 'src/components/data-table/DataTable';
import {
	ADMIN_ACCENTS, AdminListLayout, AdminPageHeader, GradientButton, KpiTile,
	MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';
import { useCustomersMinimal } from 'src/app/(control-panel)/customers/api/hooks/useCustomers';
import type { CustomerMinimal } from 'src/app/(control-panel)/customers/api/types';
import {
	useSalesInvoicesPage, useConfirmSalesInvoice, usePostSalesInvoice,
	useCancelSalesInvoice, useUpdateInvoiceDetails
} from '../../api/hooks/useSales';
import type { SalesInvoice } from '../../api/types';

const accent = ADMIN_ACCENTS.salesPrint;

const Root = styled(FusePageCarded)(({ theme }) => ({
	'& .container': { maxWidth: '100%!important' },
	/* smaller side padding for header + content */
	'& .FusePageCarded-header > div, & .FusePageCarded-content > div': {
		paddingLeft: theme.spacing(1),
		paddingRight: theme.spacing(1),
		[theme.breakpoints.up('sm')]: { paddingLeft: theme.spacing(1.5), paddingRight: theme.spacing(1.5) }
	},
	'& .FusePageCarded-contentWrapper, & .FusePageCarded-content': {
		display: 'flex', flexDirection: 'column', minHeight: 0
	},
	'& .FusePageCarded-content': { flex: '1 1 auto', overflow: 'hidden' },
	'@media (max-width: 899.95px)': { '& .FusePageCarded-content': { overflow: 'visible' } }
}));

const STATUS_COLOR: Record<string, 'default' | 'warning' | 'info' | 'success' | 'error'> = {
	draft: 'default', confirmed: 'warning', posted: 'success', cancelled: 'error'
};

const PRINT_ACTIONS = [
	{ key: 'transport', label: 'Transport invoice', icon: 'lucide:truck' },
	{ key: 'original', label: 'Original invoice for customer', icon: 'lucide:file-text' },
	{ key: 'accounts', label: 'Accounts copy', icon: 'lucide:book-open' },
	{ key: 'duplicate', label: 'Duplicate invoice', icon: 'lucide:copy' },
	{ key: 'pre_printed', label: 'Pre printed invoice', icon: 'lucide:file-check' }
] as const;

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

export default function PrintInvoiceView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));
	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(20);
	const [filterStatus, setFilterStatus] = useState('');
	const [filterCustomer, setFilterCustomer] = useState('');
	const [search, setSearch] = useState('');
	const [dateFrom, setDateFrom] = useState('');
	const [dateTo, setDateTo] = useState('');

	const [updateDialogInvoice, setUpdateDialogInvoice] = useState<SalesInvoice | null>(null);
	const [updateRemarks, setUpdateRemarks] = useState('');
	const [updateItems, setUpdateItems] = useState<Array<{ id: number; num_boxes: number; customer_product_code: string; customer_po_number: string }>>([]);
	const [updateError, setUpdateError] = useState('');

	const filterParams: Record<string, string> = {};
	if (filterStatus) filterParams.status = filterStatus;
	if (filterCustomer) filterParams.customer = filterCustomer;
	if (search) filterParams.search = search;
	if (dateFrom) filterParams.date_from = dateFrom;
	if (dateTo) filterParams.date_to = dateTo;

	const { data, isLoading, refetch, isFetching } = useSalesInvoicesPage(page, pageSize, filterParams);
	const { data: customers } = useCustomersMinimal();
	const updateDetailsMutation = useUpdateInvoiceDetails();
	const confirmMutation = useConfirmSalesInvoice();
	const postMutation = usePostSalesInvoice();
	const cancelMutation = useCancelSalesInvoice();
	const [actionError, setActionError] = useState('');

	const rows = data?.results ?? [];
	const totalCount = data?.count ?? 0;
	const postedCount = rows.filter(r => r.status === 'posted').length;
	const activeFilterCount =
		(filterStatus ? 1 : 0) + (filterCustomer ? 1 : 0) + (search ? 1 : 0) +
		(dateFrom ? 1 : 0) + (dateTo ? 1 : 0);

	async function handleAction(fn: (id: number) => Promise<unknown>, id: number, msg: string) {
		if (!confirm(msg)) return;
		setActionError('');
		try { await fn(id); refetch(); } catch (e) { setActionError(await parseApiError(e)); }
	}

	function openPrint(invoiceId: number, type: string) {
		window.open(`/apps/sales/invoices/${invoiceId}/print?type=${type}`, '_blank');
	}

	function openUpdateDialog(inv: SalesInvoice) {
		setUpdateDialogInvoice(inv);
		setUpdateRemarks(inv.remarks ?? '');
		setUpdateItems(inv.items.map(it => ({
			id: it.id!,
			num_boxes: it.num_boxes ?? 0,
			customer_product_code: it.customer_product_code ?? '',
			customer_po_number: it.customer_po_number ?? ''
		})));
		setUpdateError('');
	}

	async function handleUpdateSave() {
		if (!updateDialogInvoice?.id) return;
		setUpdateError('');
		try {
			await updateDetailsMutation.mutateAsync({
				id: updateDialogInvoice.id,
				data: { remarks: updateRemarks, items: updateItems }
			});
			setUpdateDialogInvoice(null);
			refetch();
		} catch (e) { setUpdateError(await parseApiError(e)); }
	}

	const columns: MRT_ColumnDef<SalesInvoice>[] = [
		{ header: '#', id: 'index', size: 56, enableSorting: false,
			Cell: ({ row }) => (
				<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
					{page * pageSize + row.index + 1}
				</Typography>
			),
			muiTableHeadCellProps: { align: 'center' }, muiTableBodyCellProps: { align: 'center' } },
		{ accessorKey: 'invoice_number', header: 'Invoice No.', size: 170,
			Cell: ({ row }) => (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
					<TileAvatar label={row.original.invoice_number ?? 'I'} color={accent.solid} icon="lucide:printer" />
					<Box sx={{ minWidth: 0 }}>
						<Typography noWrap sx={{ fontSize: 13.5, fontWeight: 700, fontFamily: 'monospace' }}>{row.original.invoice_number}</Typography>
						<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{row.original.invoice_date}</Typography>
					</Box>
				</Box>
			) },
		{ accessorKey: 'customer_name', header: 'Customer', size: 220 },
		{ accessorKey: 'grand_total', header: 'Amount', size: 140,
			Cell: ({ cell }) => (
				<Typography fontFamily="monospace" fontWeight={600}>
					₹ {parseFloat(cell.getValue<string>() ?? '0').toLocaleString('en-IN', { minimumFractionDigits: 2 })}
				</Typography>
			) },
		{ accessorKey: 'status', header: 'Status', size: 130,
			Cell: ({ cell }) => (
				<Chip label={cell.getValue<string>()} size="small"
					color={STATUS_COLOR[cell.getValue<string>()] ?? 'default'}
					sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, textTransform: 'capitalize' }} />
			) }
	];

	const headerExtra = (
		<>
			{actionError && <Alert severity="error" sx={{ mx: 2.5, mt: 2 }} onClose={() => setActionError('')}>{actionError}</Alert>}
			<Box sx={{ px: { xs: 2, sm: 2.5 }, pt: 2, pb: 2 }}>
				<Box sx={{
					display: 'grid', gap: 1.5, alignItems: 'center',
					gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0,1fr))', md: 'repeat(3, minmax(0,1fr))', lg: 'repeat(4, minmax(0,1fr))' }
				}}>
					<Autocomplete
						size="small"
						options={customers ?? []}
						getOptionLabel={(c: CustomerMinimal) => `${c.customer_code} – ${c.name}`}
						isOptionEqualToValue={(o, v) => o.id === v.id}
						value={customers?.find(c => String(c.id) === filterCustomer) ?? null}
						onChange={(_, val) => { setFilterCustomer(val ? String(val.id) : ''); setPage(0); }}
						renderInput={params => <TextField {...params} label="Customer" />}
					/>
					<FormControl size="small" fullWidth>
						<InputLabel>Status</InputLabel>
						<Select value={filterStatus} label="Status"
							onChange={e => { setFilterStatus(e.target.value); setPage(0); }}>
							<MenuItem value="">All</MenuItem>
							{['draft', 'confirmed', 'posted', 'cancelled'].map(s =>
								<MenuItem key={s} value={s} sx={{ textTransform: 'capitalize' }}>{s}</MenuItem>)}
						</Select>
					</FormControl>
					<TextField size="small" label="Date from" type="date" value={dateFrom}
						onChange={e => { setDateFrom(e.target.value); setPage(0); }}
						InputLabelProps={{ shrink: true }} />
					<TextField size="small" label="Date to" type="date" value={dateTo}
						onChange={e => { setDateTo(e.target.value); setPage(0); }}
						InputLabelProps={{ shrink: true }} />
				</Box>
				{activeFilterCount > 0 && (
					<Stack direction="row" sx={{ mt: 1.5 }}>
						<Button size="small" variant="outlined" color="inherit"
							onClick={() => { setSearch(''); setFilterCustomer(''); setFilterStatus(''); setDateFrom(''); setDateTo(''); setPage(0); }}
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
			accent={accent}
			icon="lucide:printer"
			title="Print Invoices"
			subtitle="Open any invoice in one of five print formats"
			actions={undefined}
		/>
	);

	const content = (
		<AdminListLayout
			accent={accent}
			title="All invoices"
			totalCount={totalCount}
			searchValue={search}
			onSearchChange={(v) => { setSearch(v); setPage(0); }}
			searchPlaceholder="Search invoice no. or customer…"
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon="lucide:printer"
			emptyTitle={activeFilterCount > 0 ? 'No invoices match your filters' : 'No invoices yet'}
			emptyHint={activeFilterCount > 0 ? 'Try a different customer or date range.' : 'Once you create invoices they will appear here.'}
			kpis={
				<>
					<KpiTile icon="lucide:printer" label="Total invoices" value={totalCount.toLocaleString()}
						color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:circle-check" label="Posted" hint="On this page"
						value={postedCount.toLocaleString()} color="#10b981" tint="rgba(16,185,129,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:layout-template" label="Print formats" value={PRINT_ACTIONS.length}
						color="#f59e0b" tint="rgba(245,158,11,0.14)" isLoading={false} />
				</>
			}
			headerExtra={headerExtra}
			pagination={{ pageIndex: page, pageSize, totalRows: totalCount,
				onPageChange: setPage, onPageSizeChange: (s) => { setPageSize(s); setPage(0); } }}
			desktop={
				<DataTable<SalesInvoice>
					data={rows}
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
					muiTableContainerProps={{ sx: { flex: '0 1 auto', minHeight: 0, overflow: 'auto' } }}
					muiTablePaperProps={{
						elevation: 0, square: true,
						sx: {
							boxShadow: 'none', bgcolor: 'transparent',
							display: 'flex', flexDirection: 'column',
							minWidth: 0, maxWidth: '100%', maxHeight: '100%'
						}
					}}
					muiTableProps={{ sx: { minWidth: 900 } }}
					muiTableHeadCellProps={{ sx: {
						fontSize: 12, fontWeight: 700, color: 'text.secondary',
						backgroundColor: 'background.paper',
						backgroundImage: 'linear-gradient(rgba(128,128,128,0.10), rgba(128,128,128,0.10))',
						position: 'sticky', top: 0, zIndex: 3, py: 1.25, whiteSpace: 'nowrap'
					} }}
					muiTableBodyCellProps={{ sx: { py: 1.25, borderColor: 'divider' } }}
					muiTableBodyRowProps={({ row }) => ({
						sx: { '&:hover td': { bgcolor: 'action.hover' } }
					})}
					displayColumnDefOptions={{ 'mrt-row-actions': {
						header: '', size: 56,
						muiTableHeadCellProps: { align: 'right' },
						muiTableBodyCellProps: { align: 'right' }
					} }}
					renderRowActionMenuItems={({ closeMenu, row }) => {
						const inv = row.original;
						const items = [
							...PRINT_ACTIONS.map(action => (
								<MenuItem key={action.key} onClick={() => { openPrint(inv.id!, action.key); closeMenu(); }}>
									<ListItemIcon><FuseSvgIcon size={16}>{action.icon}</FuseSvgIcon></ListItemIcon>
									{action.label}
								</MenuItem>
							)),
							<Divider key="divider-print" />
						];
						if (inv.status === 'draft') {
							items.push(<MenuItem key="confirm" onClick={() => { closeMenu(); handleAction(confirmMutation.mutateAsync, inv.id!, 'Confirm this invoice?'); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:circle-check</FuseSvgIcon></ListItemIcon>
								Confirm invoice
							</MenuItem>);
						}
						if (inv.status === 'confirmed') {
							items.push(<MenuItem key="post" onClick={() => { closeMenu(); handleAction(postMutation.mutateAsync, inv.id!, 'Post this invoice to the accounts ledger?'); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:send</FuseSvgIcon></ListItemIcon>
								Post invoice
							</MenuItem>);
						}
						if (['draft', 'confirmed'].includes(inv.status ?? '')) {
							items.push(<MenuItem key="cancel" sx={{ color: 'error.main' }}
								onClick={() => { closeMenu(); handleAction(cancelMutation.mutateAsync, inv.id!, 'Cancel this invoice?'); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:circle-x</FuseSvgIcon></ListItemIcon>
								Cancel invoice
							</MenuItem>);
						}
						items.push(
							<Divider key="divider-actions" />,
							<MenuItem key="update" onClick={() => { openUpdateDialog(inv); closeMenu(); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:file-pen-line</FuseSvgIcon></ListItemIcon>
								Update invoice
							</MenuItem>
						);
						return items;
					}}
				/>
			}
			mobile={
				<>
					{rows.map((inv) => (
						<MobileListItem key={inv.id}
							leading={<TileAvatar label={inv.invoice_number ?? 'I'} color={accent.solid} size={40} icon="lucide:printer" />}
							onClick={() => openPrint(inv.id!, 'original')}
							ariaLabel={`Print ${inv.invoice_number}`}>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 700, fontFamily: 'monospace' }}>{inv.invoice_number}</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5 }}>
								{inv.customer_name} · {inv.invoice_date}
							</Typography>
							<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
								<Chip label={inv.status ?? 'draft'} size="small"
									color={STATUS_COLOR[inv.status ?? 'draft'] ?? 'default'}
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, textTransform: 'capitalize' }} />
								<Chip label={`₹ ${parseFloat(inv.grand_total ?? '0').toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
									size="small"
									sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: accent.tint, color: accent.solid }} />
							</Stack>
						</MobileListItem>
					))}
				</>
			}
		/>
	);

	return (
		<>
			<Root
				header={pageHeader}
				content={content}
				scroll={isMobile ? 'page' : 'content'}
			/>

			{updateDialogInvoice && (
				<Dialog open onClose={() => setUpdateDialogInvoice(null)} maxWidth="lg" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
					<DialogTitle sx={{ fontWeight: 700 }}>
						Update invoice — {updateDialogInvoice.invoice_number}
					</DialogTitle>
					<DialogContent dividers>
						{updateError && <Alert severity="error" sx={{ mb: 2 }}>{updateError}</Alert>}
						<Stack spacing={2}>
							<TextField label="Remarks" value={updateRemarks}
								onChange={e => setUpdateRemarks(e.target.value)}
								multiline rows={2} fullWidth />
							<Divider />
							<Typography variant="subtitle2" fontWeight={600}>Item details</Typography>
							<Table size="small">
								<TableHead>
									<TableRow>
										<TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
										<TableCell sx={{ fontWeight: 700 }}>Qty</TableCell>
										<TableCell sx={{ fontWeight: 700, width: 80 }}>Boxes</TableCell>
										<TableCell sx={{ fontWeight: 700, width: 180 }}>Customer product code</TableCell>
										<TableCell sx={{ fontWeight: 700, width: 180 }}>Customer PO number</TableCell>
									</TableRow>
								</TableHead>
								<TableBody>
									{updateDialogInvoice.items.map((item, idx) => (
										<TableRow key={item.id}>
											<TableCell>
												<Typography variant="body2" fontWeight={600}>{item.product_name}</Typography>
												<Typography variant="caption" color="text.secondary">{item.product_code}</Typography>
											</TableCell>
											<TableCell>
												<Typography variant="body2" fontFamily="monospace">{item.quantity} {item.uom_code}</Typography>
											</TableCell>
											<TableCell>
												<TextField size="small" type="number" value={updateItems[idx]?.num_boxes ?? 0}
													onChange={e => setUpdateItems(prev => prev.map((it, i) => i === idx ? { ...it, num_boxes: parseInt(e.target.value) || 0 } : it))}
													inputProps={{ min: 0 }} sx={{ width: 80 }} />
											</TableCell>
											<TableCell>
												<TextField size="small" value={updateItems[idx]?.customer_product_code ?? ''}
													onChange={e => setUpdateItems(prev => prev.map((it, i) => i === idx ? { ...it, customer_product_code: e.target.value } : it))}
													placeholder="Customer code" sx={{ width: 160 }} />
											</TableCell>
											<TableCell>
												<TextField size="small" value={updateItems[idx]?.customer_po_number ?? ''}
													onChange={e => setUpdateItems(prev => prev.map((it, i) => i === idx ? { ...it, customer_po_number: e.target.value } : it))}
													placeholder="PO number" sx={{ width: 160 }} />
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</Stack>
					</DialogContent>
					<DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
						<Button onClick={() => setUpdateDialogInvoice(null)} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
						<GradientButton accent={accent} onClick={handleUpdateSave} disabled={updateDetailsMutation.isPending}>
							Save changes
						</GradientButton>
					</DialogActions>
				</Dialog>
			)}
		</>
	);
}