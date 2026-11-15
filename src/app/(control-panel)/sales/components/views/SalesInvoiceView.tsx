import { useState, useMemo } from 'react';
import {
	Alert, Autocomplete, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
	Divider, FormControl, IconButton, InputAdornment, InputLabel, ListItemIcon, MenuItem,
	Paper, Select, Stack, Table, TableBody, TableCell, TableHead, TableRow,
	TextField, Tooltip, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import { Link } from 'react-router';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import FusePageCarded from '@fuse/core/FusePageCarded';
import { styled } from '@mui/material/styles';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import DataTable from 'src/components/data-table/DataTable';
import {
	ADMIN_ACCENTS, AdminListLayout, AdminPageHeader, GradientButton, KpiTile,
	MobileListItem, TileAvatar, inputSx
} from '@/components/admin/AdminUI';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/utils/api';
import { useCustomersMinimal } from 'src/app/(control-panel)/customers/api/hooks/useCustomers';
import type { CustomerMinimal } from 'src/app/(control-panel)/customers/api/types';
import {
	useSalesInvoicesPage,
	useCreateSalesInvoice,
	useUpdateSalesInvoice,
	useDeleteSalesInvoice,
	useConfirmSalesInvoice,
	usePostSalesInvoice,
	useCancelSalesInvoice,
	useUpdateInvoiceDetails
} from '../../api/hooks/useSales';
import { salesApi } from '../../api/services/salesApi';
import type { SalesInvoice, SalesInvoiceItem } from '../../api/types';

const accent = ADMIN_ACCENTS.salesInvoice;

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

const RATE_SOURCE_COLOR: Record<string, 'success' | 'info' | 'warning'> = {
	customer_rate: 'success', product_default: 'info', manual_override: 'warning'
};
const RATE_SOURCE_LABEL: Record<string, string> = {
	customer_rate: 'Customer rate', product_default: 'Default price', manual_override: 'Manual'
};

function useProducts() {
	return useQuery<{ results: Array<{ id: number; name: string; product_code: string }> }>({
		queryKey: ['products', 'minimal'],
		queryFn: () => api.get('products/products/?page_size=10000').json()
	});
}
function useUOMs() {
	return useQuery<{ results: Array<{ id: number; name: string; code: string }> }>({
		queryKey: ['uoms', 'minimal'],
		queryFn: () => api.get('products/units-of-measure/?page_size=10000').json()
	});
}

type ItemForm = {
	product: number | ''; uom: number | ''; quantity: string; rate: string;
	rate_source: 'customer_rate' | 'product_default' | 'manual_override';
	discount_percent: string; tax_amount: string; remarks: string;
};
type FormState = {
	invoice_date: string; due_date: string; customer: number | '';
	discount_amount: string; remarks: string; items: ItemForm[];
};

const today = new Date().toISOString().split('T')[0];
const EMPTY_ITEM: ItemForm = {
	product: '', uom: '', quantity: '', rate: '',
	rate_source: 'manual_override', discount_percent: '0', tax_amount: '0', remarks: ''
};
const EMPTY_FORM: FormState = {
	invoice_date: today, due_date: '', customer: '',
	discount_amount: '0', remarks: '', items: [{ ...EMPTY_ITEM }]
};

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

function computeItemAmount(item: ItemForm): number {
	const qty = parseFloat(item.quantity) || 0;
	const rate = parseFloat(item.rate) || 0;
	const disc = parseFloat(item.discount_percent) || 0;
	return qty * rate * (1 - disc / 100);
}
function computeTotals(items: ItemForm[], discountAmount: string) {
	const subtotal = items.reduce((sum, it) => sum + computeItemAmount(it), 0);
	const taxTotal = items.reduce((sum, it) => sum + (parseFloat(it.tax_amount) || 0), 0);
	const grandTotal = subtotal + taxTotal - (parseFloat(discountAmount) || 0);
	return { subtotal, taxTotal, grandTotal };
}

export default function SalesInvoiceView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));

	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(20);
	const [filterStatus, setFilterStatus] = useState('');
	const [filterCustomer, setFilterCustomer] = useState('');
	const [search, setSearch] = useState('');
	const [dialogOpen, setDialogOpen] = useState(false);
	const [detailInvoice, setDetailInvoice] = useState<SalesInvoice | null>(null);
	const [editInvoice, setEditInvoice] = useState<SalesInvoice | null>(null);
	const [form, setForm] = useState<FormState>(EMPTY_FORM);
	const [error, setError] = useState('');
	const [actionError, setActionError] = useState('');
	const [rateFetching, setRateFetching] = useState<Record<number, boolean>>({});

	const filterParams: Record<string, string> = {};
	if (filterStatus) filterParams.status = filterStatus;
	if (filterCustomer) filterParams.customer = filterCustomer;
	if (search) filterParams.search = search;

	const { data, isLoading, refetch, isFetching } = useSalesInvoicesPage(page, pageSize, filterParams);
	const { data: customers } = useCustomersMinimal();
	const { data: products } = useProducts();
	const { data: uoms } = useUOMs();

	const [updateDialogInvoice, setUpdateDialogInvoice] = useState<SalesInvoice | null>(null);
	const [updateRemarks, setUpdateRemarks] = useState('');
	const [updateItems, setUpdateItems] = useState<Array<{ id: number; num_boxes: number; customer_product_code: string; customer_po_number: string }>>([]);
	const [updateError, setUpdateError] = useState('');

	const createMutation = useCreateSalesInvoice();
	const updateMutation = useUpdateSalesInvoice();
	const deleteMutation = useDeleteSalesInvoice();
	const confirmMutation = useConfirmSalesInvoice();
	const postMutation = usePostSalesInvoice();
	const cancelMutation = useCancelSalesInvoice();
	const updateDetailsMutation = useUpdateInvoiceDetails();

	const rows = data?.results ?? [];
	const totalCount = data?.count ?? 0;
	const postedCount = rows.filter(r => r.status === 'posted').length;
	const draftCount = rows.filter(r => r.status === 'draft').length;
	const activeFilterCount = (filterStatus ? 1 : 0) + (filterCustomer ? 1 : 0) + (search ? 1 : 0);

	function addItem() { setForm(f => ({ ...f, items: [...f.items, { ...EMPTY_ITEM }] })); }
	function removeItem(idx: number) { setForm(f => ({ ...f, items: f.items.filter((_, i) => i !== idx) })); }
	function updateItem(idx: number, field: keyof ItemForm, value: unknown) {
		setForm(f => ({ ...f, items: f.items.map((it, i) => i === idx ? { ...it, [field]: value } : it) }));
	}

	async function fetchRate(idx: number, customerId: number | '', productId: number | '', uomId: number | '') {
		if (!customerId || !productId || !uomId) return;
		setRateFetching(rf => ({ ...rf, [idx]: true }));
		try {
			const res = await salesApi.getActiveRate(
				Number(customerId), Number(productId), Number(uomId),
				form.invoice_date || today
			);
			setForm(f => ({
				...f,
				items: f.items.map((it, i) => i === idx ? { ...it, rate: res.rate, rate_source: res.source } : it)
			}));
		} catch { /* fall through */ }
		finally { setRateFetching(rf => ({ ...rf, [idx]: false })); }
	}

	function handleItemProductChange(idx: number, productId: number | '') {
		updateItem(idx, 'product', productId);
		fetchRate(idx, form.customer, productId, form.items[idx].uom);
	}
	function handleItemUomChange(idx: number, uomId: number | '') {
		updateItem(idx, 'uom', uomId);
		fetchRate(idx, form.customer, form.items[idx].product, uomId);
	}
	function handleCustomerChange(customerId: number | '') {
		setForm(f => ({ ...f, customer: customerId }));
		form.items.forEach((it, idx) => {
			if (it.product && it.uom) fetchRate(idx, customerId, it.product, it.uom);
		});
	}

	function openCreate() { setEditInvoice(null); setForm(EMPTY_FORM); setError(''); setDialogOpen(true); }
	function openEdit(invoice: SalesInvoice) {
		setEditInvoice(invoice);
		setForm({
			invoice_date: invoice.invoice_date,
			due_date: invoice.due_date ?? '',
			customer: invoice.customer,
			discount_amount: invoice.discount_amount,
			remarks: invoice.remarks,
			items: invoice.items.length > 0
				? invoice.items.map(it => ({
					product: it.product, uom: it.uom, quantity: it.quantity, rate: it.rate,
					rate_source: it.rate_source, discount_percent: it.discount_percent,
					tax_amount: it.tax_amount, remarks: it.remarks
				}))
				: [{ ...EMPTY_ITEM }]
		});
		setError('');
		setDialogOpen(true);
	}

	async function handleSave() {
		setError('');
		if (!form.customer) { setError('Please select a customer.'); return; }
		if (!form.invoice_date) { setError('Invoice date is required.'); return; }
		const validItems = form.items.filter(it => it.product && it.uom && it.quantity && it.rate);
		if (validItems.length === 0) { setError('Add at least one item with product, UOM, quantity, and rate.'); return; }
		const payload = {
			invoice_date: form.invoice_date,
			due_date: form.due_date || null,
			customer: Number(form.customer),
			discount_amount: form.discount_amount || '0',
			remarks: form.remarks,
			items: validItems.map(it => ({
				product: Number(it.product), uom: Number(it.uom), quantity: it.quantity, rate: it.rate,
				rate_source: it.rate_source, discount_percent: it.discount_percent || '0',
				tax_amount: it.tax_amount || '0', remarks: it.remarks
			}))
		};
		try {
			if (editInvoice?.id) await updateMutation.mutateAsync({ ...editInvoice, ...payload } as SalesInvoice);
			else await createMutation.mutateAsync(payload);
			setDialogOpen(false);
			setEditInvoice(null);
			setForm(EMPTY_FORM);
			refetch();
		} catch (e) { setError(await parseApiError(e)); }
	}

	function openUpdateDialog(invoice: SalesInvoice) {
		setUpdateDialogInvoice(invoice);
		setUpdateRemarks(invoice.remarks ?? '');
		setUpdateItems(invoice.items.map(it => ({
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

	async function handleAction(fn: (id: number) => Promise<unknown>, id: number, msg: string) {
		if (!confirm(msg)) return;
		setActionError('');
		try { await fn(id); refetch(); }
		catch (e) { setActionError(await parseApiError(e)); }
	}

	const { subtotal, taxTotal, grandTotal } = computeTotals(form.items, form.discount_amount);

	const columns = useMemo<MRT_ColumnDef<SalesInvoice>[]>(() => [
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
					<TileAvatar label={row.original.invoice_number ?? 'I'} color={accent.solid} icon="lucide:receipt" />
					<Box sx={{ minWidth: 0 }}>
						<Typography noWrap sx={{ fontSize: 13.5, fontWeight: 700, fontFamily: 'monospace' }}>{row.original.invoice_number}</Typography>
						<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{row.original.invoice_date}</Typography>
					</Box>
				</Box>
			) },
		{ accessorKey: 'customer_name', header: 'Customer', size: 220,
			Cell: ({ row }) => <Typography variant="body2" fontWeight={600}>{row.original.customer_name}</Typography> },
		{ accessorKey: 'grand_total', header: 'Grand total', size: 150,
			Cell: ({ cell }) => (
				<Typography fontFamily="monospace" fontWeight={600}>
					₹ {parseFloat(cell.getValue<string>()).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
				</Typography>
			) },
		{ accessorKey: 'status', header: 'Status', size: 130,
			Cell: ({ cell }) => (
				<Chip label={cell.getValue<string>()} size="small"
					color={STATUS_COLOR[cell.getValue<string>()] ?? 'default'}
					sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, textTransform: 'capitalize' }} />
			) }
	], [page, pageSize]);

	const headerExtra = (
		<>
			{actionError && <Alert severity="error" sx={{ mx: 2.5, mt: 2 }} onClose={() => setActionError('')}>{actionError}</Alert>}
			<Box sx={{ px: { xs: 2, sm: 2.5 }, pt: 2, pb: 2 }}>
				<Box sx={{
					display: 'grid', gap: 1.5, alignItems: 'center',
					gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0,1fr))', md: 'repeat(3, minmax(0,1fr))' }
				}}>
					<FormControl size="small" fullWidth>
						<InputLabel>Customer</InputLabel>
						<Select value={filterCustomer} label="Customer"
							onChange={e => { setFilterCustomer(e.target.value); setPage(0); }}>
							<MenuItem value="">All</MenuItem>
							{customers?.map((c: CustomerMinimal) => (
								<MenuItem key={c.id} value={String(c.id)}>{c.customer_code} – {c.name}</MenuItem>
							))}
						</Select>
					</FormControl>
					<FormControl size="small" fullWidth>
						<InputLabel>Status</InputLabel>
						<Select value={filterStatus} label="Status"
							onChange={e => { setFilterStatus(e.target.value); setPage(0); }}>
							<MenuItem value="">All</MenuItem>
							{['draft', 'confirmed', 'posted', 'cancelled'].map(s =>
								<MenuItem key={s} value={s} sx={{ textTransform: 'capitalize' }}>{s}</MenuItem>)}
						</Select>
					</FormControl>
				</Box>
				{activeFilterCount > 0 && (
					<Stack direction="row" sx={{ mt: 1.5 }}>
						<Button size="small" variant="outlined" color="inherit"
							onClick={() => { setFilterStatus(''); setFilterCustomer(''); setSearch(''); setPage(0); }}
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
			icon="lucide:receipt"
			title="Sales Invoices"
			subtitle="Manage draft, confirmed and posted customer invoices"
			actions={
				<GradientButton accent={accent} onClick={openCreate}
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}>
					New invoice
				</GradientButton>
			}
		/>
	);

	const content = (
		<AdminListLayout
			accent={accent}
			title="All sales invoices"
			totalCount={totalCount}
			searchValue={search}
			onSearchChange={(v) => { setSearch(v); setPage(0); }}
			searchPlaceholder="Search invoice no. or customer…"
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon="lucide:receipt"
			emptyTitle={activeFilterCount > 0 ? 'No invoices match your filters' : 'No invoices yet'}
			emptyHint={activeFilterCount > 0 ? 'Try a different customer or status.' : 'Create your first sales invoice.'}
			emptyAction={
				<GradientButton accent={accent} onClick={openCreate}
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}>
					New invoice
				</GradientButton>
			}
			kpis={
				<>
					<KpiTile icon="lucide:receipt" label="Total invoices" value={totalCount.toLocaleString()}
						color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:circle-check" label="Posted" hint="On this page"
						value={postedCount.toLocaleString()} color="#10b981" tint="rgba(16,185,129,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:file-pen" label="Drafts" hint="On this page"
						value={draftCount.toLocaleString()} color="#f59e0b" tint="rgba(245,158,11,0.14)" isLoading={isLoading} />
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
					muiTableProps={{ sx: { minWidth: 1000 } }}
					muiTableHeadCellProps={{ sx: {
						fontSize: 12, fontWeight: 700, color: 'text.secondary',
						backgroundColor: 'background.paper',
						backgroundImage: 'linear-gradient(rgba(128,128,128,0.10), rgba(128,128,128,0.10))',
						position: 'sticky', top: 0, zIndex: 3, py: 1.25, whiteSpace: 'nowrap'
					} }}
					muiTableBodyCellProps={{ sx: { py: 1.25, borderColor: 'divider' } }}
					muiTableBodyRowProps={({ row }) => ({
						onClick: () => setDetailInvoice(row.original),
						sx: { cursor: 'pointer', '&:hover td': { bgcolor: 'action.hover' } }
					})}
					displayColumnDefOptions={{ 'mrt-row-actions': {
						header: '', size: 56,
						muiTableHeadCellProps: { align: 'right' },
						muiTableBodyCellProps: { align: 'right' }
					} }}
					renderRowActionMenuItems={({ closeMenu, row }) => {
						const inv = row.original;
						const items = [
							<MenuItem key="view" onClick={() => { setDetailInvoice(inv); closeMenu(); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:eye</FuseSvgIcon></ListItemIcon>
								View details
							</MenuItem>,
							<MenuItem key="print" onClick={() => { window.open(`/apps/sales/invoices/${inv.id}/print`, '_blank'); closeMenu(); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:printer</FuseSvgIcon></ListItemIcon>
								Print invoice
							</MenuItem>
						];
						if (['draft', 'confirmed'].includes(inv.status ?? '')) {
							items.push(<MenuItem key="edit" onClick={() => { openEdit(inv); closeMenu(); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon></ListItemIcon>
								Edit
							</MenuItem>);
						}
						if (inv.status === 'posted') {
							items.push(<MenuItem key="update" onClick={() => { openUpdateDialog(inv); closeMenu(); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:file-pen-line</FuseSvgIcon></ListItemIcon>
								Update details
							</MenuItem>);
						}
						if (inv.status === 'draft') {
							items.push(
								<MenuItem key="confirm" onClick={() => { handleAction(confirmMutation.mutateAsync, inv.id!, 'Confirm this invoice?'); closeMenu(); }}>
									<ListItemIcon><FuseSvgIcon size={16}>lucide:circle-check</FuseSvgIcon></ListItemIcon>
									Confirm
								</MenuItem>,
								<MenuItem key="del" onClick={() => { handleAction(deleteMutation.mutateAsync as any, inv.id!, 'Delete this invoice?'); closeMenu(); }}>
									<ListItemIcon><FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon></ListItemIcon>
									Delete
								</MenuItem>
							);
						}
						if (inv.status === 'confirmed') {
							items.push(<MenuItem key="post" onClick={() => { handleAction(postMutation.mutateAsync, inv.id!, 'Post this invoice to the accounts ledger?'); closeMenu(); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:send</FuseSvgIcon></ListItemIcon>
								Post
							</MenuItem>);
						}
						if (['draft', 'confirmed'].includes(inv.status ?? '')) {
							items.push(<MenuItem key="cancel" onClick={() => { handleAction(cancelMutation.mutateAsync, inv.id!, 'Cancel this invoice?'); closeMenu(); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:circle-x</FuseSvgIcon></ListItemIcon>
								Cancel
							</MenuItem>);
						}
						return items;
					}}
				/>
			}
			mobile={
				<>
					{rows.map((inv) => (
						<MobileListItem key={inv.id}
							leading={<TileAvatar label={inv.invoice_number ?? 'I'} color={accent.solid} size={40} icon="lucide:receipt" />}
							onClick={() => setDetailInvoice(inv)}
							ariaLabel={`View ${inv.invoice_number}`}>
							<Typography noWrap sx={{ fontSize: 14, fontWeight: 700, fontFamily: 'monospace' }}>
								{inv.invoice_number}
							</Typography>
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

			{/* Create / Edit Dialog */}
			<Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="xl" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
				<DialogTitle sx={{ fontWeight: 700 }}>
					{editInvoice ? `Edit invoice – ${editInvoice.invoice_number}` : 'New sales invoice'}
				</DialogTitle>
				<DialogContent dividers>
					{error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
					<Stack spacing={2}>
						<Stack direction="row" spacing={2} flexWrap="wrap">
							<FormControl sx={{ minWidth: 260 }} required>
								<InputLabel>Customer *</InputLabel>
								<Select value={form.customer} label="Customer *"
									onChange={e => handleCustomerChange(Number(e.target.value) || '')}>
									{customers?.map((c: CustomerMinimal) => (
										<MenuItem key={c.id} value={c.id}>{c.customer_code} – {c.name}</MenuItem>
									))}
								</Select>
							</FormControl>
							<TextField label="Invoice date *" type="date" value={form.invoice_date}
								onChange={e => setForm(f => ({ ...f, invoice_date: e.target.value }))}
								InputLabelProps={{ shrink: true }} required sx={{ minWidth: 160 }} />
							<TextField label="Due date" type="date" value={form.due_date}
								onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))}
								InputLabelProps={{ shrink: true }} sx={{ minWidth: 160 }} />
							<TextField label="Remarks" value={form.remarks}
								onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))}
								sx={{ flex: 1, minWidth: 200 }} />
						</Stack>

						<Divider />

						<Stack direction="row" justifyContent="space-between" alignItems="center">
							<Typography variant="subtitle1" fontWeight={600}>Line items</Typography>
							<Button size="small" startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>} onClick={addItem}
								sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}>
								Add item
							</Button>
						</Stack>

						{form.items.map((item, idx) => (
							<Paper key={idx} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
								<Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
									<Autocomplete disablePortal size="small" sx={{ minWidth: 280 }} options={products?.results ?? []}
										getOptionLabel={(p) => `[${p.id}] ${p.product_code} – ${p.name}`}
										value={products?.results?.find(p => p.id === item.product) ?? null}
										onChange={(_, p) => handleItemProductChange(idx, p?.id ?? '')}
										renderInput={(params) => <TextField {...params} label="Product *" required />} />
									<FormControl sx={{ minWidth: 100 }} required>
										<InputLabel>UOM *</InputLabel>
										<Select value={item.uom} label="UOM *" size="small"
											onChange={e => handleItemUomChange(idx, Number(e.target.value) || '')}>
											{uoms?.results?.map(u => <MenuItem key={u.id} value={u.id}>{u.code}</MenuItem>)}
										</Select>
									</FormControl>
									<TextField label="Qty *" value={item.quantity} size="small" sx={{ width: 100 }}
										onChange={e => updateItem(idx, 'quantity', e.target.value)}
										inputProps={{ type: 'number', min: 0, step: '0.0001' }} />
									<TextField label="Rate *" value={item.rate} size="small" sx={{ width: 140 }}
										onChange={e => updateItem(idx, 'rate', e.target.value)}
										onFocus={() => {
											if (item.rate_source !== 'manual_override') updateItem(idx, 'rate_source', 'manual_override');
										}}
										inputProps={{ type: 'number', min: 0, step: '0.0001' }}
										InputProps={{
											endAdornment: rateFetching[idx] ? (
												<InputAdornment position="end">
													<Typography variant="caption" color="text.secondary">...</Typography>
												</InputAdornment>
											) : item.rate_source !== 'manual_override' ? (
												<InputAdornment position="end">
													<Chip label={RATE_SOURCE_LABEL[item.rate_source]} size="small"
														color={RATE_SOURCE_COLOR[item.rate_source]}
														sx={{ height: 18, fontSize: '0.65rem' }} />
												</InputAdornment>
											) : undefined
										}} />
									<TextField label="Disc %" value={item.discount_percent} size="small" sx={{ width: 80 }}
										onChange={e => updateItem(idx, 'discount_percent', e.target.value)}
										inputProps={{ type: 'number', min: 0, max: 100, step: '0.01' }} />
									<TextField label="Tax amt" value={item.tax_amount} size="small" sx={{ width: 100 }}
										onChange={e => updateItem(idx, 'tax_amount', e.target.value)}
										inputProps={{ type: 'number', min: 0, step: '0.01' }} />
									<Box sx={{ minWidth: 110, textAlign: 'right' }}>
										<Typography variant="caption" color="text.secondary">Amount</Typography>
										<Typography fontFamily="monospace" fontWeight={600}>
											{computeItemAmount(item).toFixed(2)}
										</Typography>
									</Box>
									<TextField label="Remarks" value={item.remarks} size="small" sx={{ flex: 1, minWidth: 120 }}
										onChange={e => updateItem(idx, 'remarks', e.target.value)} />
									{form.items.length > 1 && (
										<IconButton size="small" color="error" onClick={() => removeItem(idx)}>
											<FuseSvgIcon size={16}>lucide:x</FuseSvgIcon>
										</IconButton>
									)}
								</Stack>
							</Paper>
						))}

						<Divider />
						<Stack direction="row" justifyContent="flex-end">
							<Stack spacing={0.5} sx={{ minWidth: 220, textAlign: 'right' }}>
								<Stack direction="row" justifyContent="space-between">
									<Typography color="text.secondary">Subtotal</Typography>
									<Typography fontFamily="monospace">{subtotal.toFixed(2)}</Typography>
								</Stack>
								<Stack direction="row" justifyContent="space-between">
									<Typography color="text.secondary">Tax total</Typography>
									<Typography fontFamily="monospace">{taxTotal.toFixed(2)}</Typography>
								</Stack>
								<Stack direction="row" justifyContent="space-between" alignItems="center">
									<Typography color="text.secondary">Discount</Typography>
									<TextField value={form.discount_amount}
										onChange={e => setForm(f => ({ ...f, discount_amount: e.target.value }))}
										size="small" sx={{ width: 110 }}
										inputProps={{ type: 'number', min: 0, step: '0.01', style: { textAlign: 'right', fontFamily: 'monospace' } }} />
								</Stack>
								<Divider />
								<Stack direction="row" justifyContent="space-between">
									<Typography fontWeight={700}>Grand total</Typography>
									<Typography fontFamily="monospace" fontWeight={700} fontSize="1.1rem">
										{grandTotal.toFixed(2)}
									</Typography>
								</Stack>
							</Stack>
						</Stack>
					</Stack>
				</DialogContent>
				<DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
					<Button onClick={() => setDialogOpen(false)} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
					<GradientButton accent={accent} onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
						{editInvoice ? 'Update invoice' : 'Create invoice'}
					</GradientButton>
				</DialogActions>
			</Dialog>

			{/* Update Details Dialog */}
			{updateDialogInvoice && (
				<Dialog open onClose={() => setUpdateDialogInvoice(null)} maxWidth="lg" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
					<DialogTitle sx={{ fontWeight: 700 }}>
						<Stack direction="row" justifyContent="space-between" alignItems="center">
							<span>Update invoice — {updateDialogInvoice.invoice_number}</span>
							<Typography variant="caption" color="text.secondary">Limited fields only</Typography>
						</Stack>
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

			{/* Detail Dialog */}
			{detailInvoice && (
				<Dialog open onClose={() => setDetailInvoice(null)} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
					<DialogTitle sx={{ fontWeight: 700 }}>
						<Stack direction="row" justifyContent="space-between" alignItems="center">
							<span>{detailInvoice.invoice_number}</span>
							<Chip label={detailInvoice.status} size="small"
								color={STATUS_COLOR[detailInvoice.status ?? 'draft'] ?? 'default'}
								sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, textTransform: 'capitalize' }} />
						</Stack>
					</DialogTitle>
					<DialogContent dividers>
						<Stack spacing={2}>
							<Stack direction="row" spacing={4} flexWrap="wrap">
								<Box><Typography variant="caption" color="text.secondary">Customer</Typography><Typography fontWeight={600}>{detailInvoice.customer_name}</Typography></Box>
								<Box><Typography variant="caption" color="text.secondary">Date</Typography><Typography>{detailInvoice.invoice_date}</Typography></Box>
								{detailInvoice.due_date && <Box><Typography variant="caption" color="text.secondary">Due</Typography><Typography>{detailInvoice.due_date}</Typography></Box>}
								{detailInvoice.customer_gstin && <Box><Typography variant="caption" color="text.secondary">GSTIN</Typography><Typography>{detailInvoice.customer_gstin}</Typography></Box>}
							</Stack>
							{detailInvoice.customer_address && (
								<Typography variant="body2" color="text.secondary">{detailInvoice.customer_address}</Typography>
							)}
							<Divider />
							<Typography variant="subtitle2" fontWeight={600}>Items</Typography>
							{detailInvoice.items.map((it: SalesInvoiceItem, i: number) => (
								<Paper key={i} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
									<Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
										<Typography fontWeight={600}>{it.product_code} – {it.product_name}</Typography>
										<Typography color="text.secondary">{it.quantity} {it.uom_code}</Typography>
										<Typography>@ {it.rate}</Typography>
										{Number(it.discount_percent) > 0 && (
											<Chip label={`${it.discount_percent}% disc`} size="small" variant="outlined"
												sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
										)}
										<Chip label={RATE_SOURCE_LABEL[it.rate_source]} size="small"
											color={RATE_SOURCE_COLOR[it.rate_source]}
											sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
										<Typography fontFamily="monospace" fontWeight={600} sx={{ ml: 'auto' }}>{it.amount}</Typography>
									</Stack>
									{it.remarks && <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>{it.remarks}</Typography>}
								</Paper>
							))}
							<Divider />
							<Stack direction="row" justifyContent="flex-end">
								<Stack spacing={0.5} sx={{ minWidth: 220, textAlign: 'right' }}>
									<Stack direction="row" justifyContent="space-between">
										<Typography color="text.secondary">Subtotal</Typography>
										<Typography fontFamily="monospace">{detailInvoice.subtotal}</Typography>
									</Stack>
									<Stack direction="row" justifyContent="space-between">
										<Typography color="text.secondary">Tax total</Typography>
										<Typography fontFamily="monospace">{detailInvoice.tax_total}</Typography>
									</Stack>
									{Number(detailInvoice.discount_amount) > 0 && (
										<Stack direction="row" justifyContent="space-between">
											<Typography color="text.secondary">Discount</Typography>
											<Typography fontFamily="monospace">- {detailInvoice.discount_amount}</Typography>
										</Stack>
									)}
									<Divider />
									<Stack direction="row" justifyContent="space-between">
										<Typography fontWeight={700}>Grand total</Typography>
										<Typography fontFamily="monospace" fontWeight={700} fontSize="1.1rem">{detailInvoice.grand_total}</Typography>
									</Stack>
								</Stack>
							</Stack>
							{detailInvoice.remarks && <Typography variant="body2" color="text.secondary">Remarks: {detailInvoice.remarks}</Typography>}
							{detailInvoice.posted_by_name && (
								<Typography variant="caption" color="text.secondary">
									Posted by {detailInvoice.posted_by_name} at {detailInvoice.posted_at}
								</Typography>
							)}
						</Stack>
					</DialogContent>
					<DialogActions sx={{ px: 3, pb: 2.5 }}>
						<Button onClick={() => setDetailInvoice(null)} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>Close</Button>
					</DialogActions>
				</Dialog>
			)}
		</>
	);
}