'use client';

import { useMemo, useState } from 'react';
import { type MRT_ColumnDef } from 'material-react-table';
import {
	Alert, Autocomplete, Box, Button, Chip, Dialog, DialogActions, DialogContent,
	DialogTitle, Divider, FormControl, IconButton, InputLabel, ListItemIcon,
	MenuItem, Paper, Select, Stack, TextField, Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import FusePageCarded from '@fuse/core/FusePageCarded';
import { styled } from '@mui/material/styles';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/utils/api';
import DataTable from 'src/components/data-table/DataTable';
import {
	ADMIN_ACCENTS, AdminListLayout, AdminPageHeader, GradientButton, KpiTile,
	MobileListItem, TileAvatar
} from '@/components/admin/AdminUI';
import {
	usePackingBoxes, useCreatePackingBox, useUpdatePackingBox,
	useDeletePackingBox, usePackBox, useStockAvailability, useStockAvailabilityAll
} from '../../api/hooks/useDelivery';
import type { PackingBox } from '../../api/types';

const accent = ADMIN_ACCENTS.packing;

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

function useWarehouses() {
	return useQuery<Array<{ id: number; name: string; code: string }>>({
		queryKey: ['warehouses', 'minimal'],
		queryFn: () => api.get('inventory/warehouses/minimal/').json()
	});
}
function useDepartments(warehouseId: number | null) {
	return useQuery<Array<{ id: number; name: string; code: string }>>({
		queryKey: ['departments', 'minimal', warehouseId],
		queryFn: () => api.get(`inventory/departments/minimal/${warehouseId ? `?warehouse=${warehouseId}` : ''}`).json()
	});
}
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

type ItemForm = { product: number; quantity: string; uom: number; remarks: string };
type FormState = { warehouse: number; department: number | null; remarks: string; items: ItemForm[] };
const EMPTY_ITEM: ItemForm = { product: 0, quantity: '', uom: 0, remarks: '' };
const EMPTY: FormState = { warehouse: 0, department: null, remarks: '', items: [{ ...EMPTY_ITEM }] };

type ChipColor = 'default' | 'warning' | 'success' | 'info' | 'error';
const DELIVERY_STATUS_MAP: Record<string, { label: string; color: ChipColor }> = {
	open: { label: 'Open', color: 'warning' },
	packed: { label: 'Packed', color: 'info' },
	pending_dc: { label: 'Pending DC', color: 'info' },
	part_delivered: { label: 'Part Delivered', color: 'warning' },
	partial_dispatch: { label: 'Partial Dispatch', color: 'warning' },
	dispatched: { label: 'Dispatched', color: 'info' },
	fully_dispatched: { label: 'Fully Dispatched', color: 'success' },
	delivered: { label: 'Delivered', color: 'success' }
};
function getBoxStatus(box: PackingBox) {
	return DELIVERY_STATUS_MAP[box.delivery_status ?? box.status] ?? { label: box.status, color: 'default' as ChipColor };
}

async function parseApiError(e: unknown): Promise<string> {
	if (e && typeof e === 'object' && 'response' in e) {
		try {
			const body = await (e as { response: Response }).response.json();
			const detail = body?.detail;
			if (typeof detail === 'string') {
				const match = detail.match(/ErrorDetail\(string='([^']+)'/);
				return match ? match[1] : detail;
			}
			return JSON.stringify(body);
		} catch { /* fall through */ }
	}
	if (e instanceof Error) return e.message;
	return 'An unexpected error occurred.';
}

function BarcodeDisplay({ value }: { value: string }) {
	if (!value) return null;
	const chars = value.split('').map(c => c.charCodeAt(0));
	const bars: number[] = [];
	chars.forEach(code => { for (let b = 7; b >= 0; b--) bars.push((code >> b) & 1); });
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', p: 1, border: '1px solid #ddd', borderRadius: 1, bgcolor: '#fff', width: 'fit-content' }}>
			<Box sx={{ display: 'flex', height: 40, gap: '1px' }}>
				{bars.map((bar, i) => (
					<Box key={i} sx={{ width: bar ? 2 : 1, bgcolor: bar ? '#000' : 'transparent', height: '100%' }} />
				))}
			</Box>
			<Typography variant="caption" sx={{ mt: 0.5, fontFamily: 'monospace', letterSpacing: 2 }}>{value}</Typography>
		</Box>
	);
}

type BoxItemRowProps = {
	item: ItemForm; idx: number; warehouseId: number | null;
	products: Array<{ id: number; name: string; product_code: string }>;
	uoms: Array<{ id: number; name: string; code: string }>;
	onUpdate: (idx: number, field: keyof ItemForm, value: string | number) => void;
	onRemove: (idx: number) => void; canRemove: boolean;
};

function BoxItemRow({ item, idx, warehouseId, products, uoms, onUpdate, onRemove, canRemove }: BoxItemRowProps) {
	const { data: avail } = useStockAvailability(warehouseId || null, item.product || null, item.uom || null);
	const { data: availAll } = useStockAvailabilityAll(warehouseId || null, item.product || null);
	const available = avail ? parseFloat(avail.available) : null;
	const qty = parseFloat(item.quantity);
	const overStock = available !== null && !isNaN(qty) && qty > available;
	const selectedProduct = products.find(p => p.id === item.product);

	return (
		<Paper variant="outlined" sx={{ p: 1.5, borderColor: overStock ? 'error.main' : 'divider', borderRadius: 2 }}>
			<Stack direction="row" spacing={1} alignItems="flex-start">
				<Autocomplete disablePortal size="small" sx={{ minWidth: 260 }} options={products}
					getOptionLabel={(p) => `[${p.id}] ${p.product_code} – ${p.name}`}
					value={selectedProduct ?? null}
					onChange={(_, p) => onUpdate(idx, 'product', p?.id ?? 0)}
					renderInput={(params) => <TextField {...params} label="Product *" required />} />
				<Stack sx={{ width: 120 }}>
					<TextField label="Qty *" value={item.quantity} size="small"
						onChange={e => onUpdate(idx, 'quantity', e.target.value)}
						inputProps={{ type: 'number', min: 0 }} error={overStock} />
					{available !== null && (
						<Typography variant="caption" sx={{ mt: 0.3, color: overStock ? 'error.main' : 'success.main', fontFamily: 'monospace', lineHeight: 1.2 }}>
							Avail: {available} {avail?.uom_code}
						</Typography>
					)}
				</Stack>
				<FormControl sx={{ minWidth: 90 }} required>
					<InputLabel>UOM *</InputLabel>
					<Select value={item.uom || ''} label="UOM *"
						onChange={e => onUpdate(idx, 'uom', Number(e.target.value))} size="small">
						{uoms.map(u => <MenuItem key={u.id} value={u.id}>{u.code}</MenuItem>)}
					</Select>
				</FormControl>
				<TextField label="Remarks" value={item.remarks} size="small" sx={{ flex: 1 }}
					onChange={e => onUpdate(idx, 'remarks', e.target.value)} />
				{canRemove && (
					<IconButton size="small" color="error" onClick={() => onRemove(idx)}>
						<FuseSvgIcon size={16}>lucide:x</FuseSvgIcon>
					</IconButton>
				)}
			</Stack>
			{item.product > 0 && (
				<Box sx={{ mt: 1, pt: 1, borderTop: '1px dashed', borderColor: 'divider' }}>
					<Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
						<Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mr: 0.5 }}>Available Stock:</Typography>
						{availAll && availAll.length > 0 ? (
							availAll.map(s => (
								<Chip key={s.uom_id} label={`${Number(s.available).toFixed(3)} ${s.uom_code}`} size="small"
									color={item.uom === s.uom_id ? 'primary' : 'info'}
									variant={item.uom === s.uom_id ? 'filled' : 'outlined'}
									sx={{ fontFamily: 'monospace', fontWeight: 600, fontSize: '0.72rem' }} />
							))
						) : (
							<Typography variant="caption" color="warning.main" fontWeight={600}>No stock available in selected warehouse</Typography>
						)}
					</Stack>
				</Box>
			)}
			{overStock && (
				<Typography variant="caption" color="error" sx={{ mt: 0.5, display: 'block' }}>
					Insufficient stock — only {available} {avail?.uom_code} available
				</Typography>
			)}
		</Paper>
	);
}

export default function PackingBoxView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('md'));

	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(20);
	const [filterWarehouse, setFilterWarehouse] = useState('');
	const [filterStatus, setFilterStatus] = useState('');
	const [filterDateFrom, setFilterDateFrom] = useState('');
	const [filterDateTo, setFilterDateTo] = useState('');
	const [filterItemSearch, setFilterItemSearch] = useState('');
	const [createOpen, setCreateOpen] = useState(false);
	const [editBox, setEditBox] = useState<PackingBox | null>(null);
	const [barcodeBox, setBarcodeBox] = useState<PackingBox | null>(null);
	const [form, setForm] = useState<FormState>(EMPTY);
	const [error, setError] = useState('');
	const [actionError, setActionError] = useState('');

	const params: Record<string, string> = { page: String(page + 1), page_size: String(pageSize) };
	if (filterWarehouse) params.warehouse = filterWarehouse;
	if (filterStatus) params.status = filterStatus;
	if (filterDateFrom) params.date_from = filterDateFrom;
	if (filterDateTo) params.date_to = filterDateTo;
	if (filterItemSearch) params.item_search = filterItemSearch;

	const { data, isLoading, refetch, isFetching } = usePackingBoxes(params);
	const { data: warehouses } = useWarehouses();
	const { data: departments } = useDepartments(form.warehouse || null);
	const { data: products } = useProducts();
	const { data: uoms } = useUOMs();

	const createMutation = useCreatePackingBox();
	const updateMutation = useUpdatePackingBox();
	const deleteMutation = useDeletePackingBox();
	const packMutation = usePackBox();

	const rows = data?.results ?? [];
	const totalCount = data?.count ?? 0;
	const packedCount = rows.filter(r => r.status === 'packed').length;
	const openCount = rows.filter(r => r.status === 'open').length;

	const activeFilterCount =
		(filterWarehouse ? 1 : 0) + (filterStatus ? 1 : 0) +
		(filterDateFrom ? 1 : 0) + (filterDateTo ? 1 : 0) + (filterItemSearch ? 1 : 0);

	function clearFilters() {
		setFilterWarehouse(''); setFilterStatus('');
		setFilterDateFrom(''); setFilterDateTo(''); setFilterItemSearch('');
		setPage(0);
	}

	function addItem() { setForm(f => ({ ...f, items: [...f.items, { ...EMPTY_ITEM }] })); }
	function removeItem(idx: number) { setForm(f => ({ ...f, items: f.items.filter((_, i) => i !== idx) })); }
	function updateItem(idx: number, field: keyof ItemForm, value: string | number) {
		setForm(f => ({ ...f, items: f.items.map((it, i) => i === idx ? { ...it, [field]: value } : it) }));
	}

	function openEdit(box: PackingBox) {
		setEditBox(box);
		setForm({
			warehouse: box.warehouse,
			department: box.department,
			remarks: box.remarks,
			items: box.items.length > 0
				? box.items.map(it => ({ product: it.product, quantity: it.quantity, uom: it.uom, remarks: it.remarks }))
				: [{ ...EMPTY_ITEM }]
		});
		setError('');
		setCreateOpen(true);
	}

	async function handleSave() {
		setError('');
		if (!form.warehouse) { setError('Please select a warehouse.'); return; }
		const validItems = form.items.filter(it => it.product && it.quantity && it.uom);
		if (validItems.length === 0) { setError('Add at least one item.'); return; }
		const payload = {
			warehouse: form.warehouse,
			department: form.department || null,
			 remarks: form.remarks,
			items: validItems.map(it => ({ product: it.product, quantity: it.quantity, uom: it.uom, remarks: it.remarks }))
		};
		try {
			if (editBox) await updateMutation.mutateAsync({ id: editBox.id, data: payload });
			else await createMutation.mutateAsync(payload);
			setCreateOpen(false); setEditBox(null); setForm(EMPTY);
			refetch();
		} catch (e) { setError(await parseApiError(e)); }
	}

	async function handlePack(id: number) {
		if (!confirm('Seal this box as Packed?')) return;
		setActionError('');
		try { await packMutation.mutateAsync(id); refetch(); }
		catch (e) { setActionError(await parseApiError(e)); }
	}
	async function handleDelete(id: number) {
		if (!confirm('Delete this packing box?')) return;
		setActionError('');
		try { await deleteMutation.mutateAsync(id); refetch(); }
		catch (e) { setActionError(await parseApiError(e)); }
	}

	const columns = useMemo<MRT_ColumnDef<PackingBox>[]>(() => [
		{ header: '#', id: 'index', size: 56, enableSorting: false,
			Cell: ({ row }) => (
				<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
					{page * pageSize + row.index + 1}
				</Typography>
			),
			muiTableHeadCellProps: { align: 'center' }, muiTableBodyCellProps: { align: 'center' } },
		{ accessorKey: 'box_number', header: 'Box No.', size: 160,
			Cell: ({ row }) => (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
					<TileAvatar label={row.original.box_number} color={accent.solid} icon="lucide:box" />
					<Box sx={{ minWidth: 0 }}>
						<Typography noWrap sx={{ fontSize: 13.5, fontWeight: 700, fontFamily: 'monospace' }}>{row.original.box_number}</Typography>
						<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', fontFamily: 'monospace' }}>{row.original.barcode}</Typography>
					</Box>
				</Box>
			) },
		{ accessorKey: 'warehouse_name', header: 'Warehouse', size: 150 },
		{ accessorKey: 'department_name', header: 'Department', size: 140,
			Cell: ({ row }) => <Typography variant="caption" color="text.secondary">{row.original.department_name || '—'}</Typography> },
		{ accessorKey: 'category_name', header: 'Category', size: 130,
			Cell: ({ row }) => <Typography variant="caption" color="text.secondary">{row.original.category_name || '—'}</Typography> },
		{ id: 'status', header: 'Status', size: 140, enableSorting: false,
			Cell: ({ row }) => {
				const { label, color } = getBoxStatus(row.original);
				const isPartial = (row.original.delivery_status ?? row.original.status) === 'partial_dispatch';
				return <Chip label={label} size="small" color={isPartial ? 'warning' : color}
					sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />;
			} },
		{ id: 'items', header: 'Items & qty tracking', size: 460, enableSorting: false,
			Cell: ({ row }) => {
				const items = row.original.items ?? [];
				if (items.length === 0) return <Typography variant="caption" color="text.secondary">—</Typography>;
				return (
					<Stack spacing={1}>
						{items.map((it, i) => {
							const packed = Number(it.quantity);
							const dispatched = Number(it.dispatched_qty ?? 0);
							const pending = Number(it.pending_qty ?? 0);
							const balance = Number(it.balance_qty ?? packed);
							const fullyGone = balance <= 0;
							const pctDispatched = packed > 0 ? Math.round((dispatched / packed) * 100) : 0;
							const pctPending = packed > 0 ? Math.round((pending / packed) * 100) : 0;
							const pctBalance = packed > 0 ? Math.round((balance / packed) * 100) : 0;
							return (
								<Box key={i}>
									<Typography variant="caption" sx={{ fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
										<Box component="span" fontWeight={700}>{it.product_code}</Box>{' '}
										<Box component="span" color="text.secondary">{it.product_name}</Box>
									</Typography>
									{packed > 0 && (
										<Box sx={{ display: 'flex', height: 6, borderRadius: 3, overflow: 'hidden', my: 0.4, bgcolor: 'action.hover', width: '100%', maxWidth: 260 }}>
											{pctDispatched > 0 && <Box sx={{ width: `${pctDispatched}%`, bgcolor: 'info.main' }} />}
											{pctPending > 0 && <Box sx={{ width: `${pctPending}%`, bgcolor: 'warning.main' }} />}
											{pctBalance > 0 && <Box sx={{ width: `${pctBalance}%`, bgcolor: fullyGone ? 'action.disabled' : 'success.light' }} />}
										</Box>
									)}
									<Stack direction="row" spacing={1.5} flexWrap="wrap">
										<Typography variant="caption" color="text.secondary" fontFamily="monospace">
											Packed: <Box component="span" fontWeight={600} color="text.primary">{packed.toFixed(3)}</Box> {it.uom_code}
										</Typography>
										{dispatched > 0 && (
											<Typography variant="caption" fontFamily="monospace" color="info.main">
												Dispatched: <Box component="span" fontWeight={600}>{dispatched.toFixed(3)}</Box>
											</Typography>
										)}
										{pending > 0 && (
											<Typography variant="caption" fontFamily="monospace" color="warning.main">
												Pending: <Box component="span" fontWeight={600}>{pending.toFixed(3)}</Box>
											</Typography>
										)}
										<Typography variant="caption" fontFamily="monospace"
											color={fullyGone ? 'text.disabled' : balance < packed ? 'warning.main' : 'success.main'} fontWeight={700}>
											Bal: {balance.toFixed(3)}
										</Typography>
									</Stack>
								</Box>
							);
						})}
					</Stack>
				);
			} }
	], [page, pageSize]);

	const headerExtra = (
		<>
			{actionError && <Alert severity="error" sx={{ mx: 2.5, mt: 2 }} onClose={() => setActionError('')}>{actionError}</Alert>}
			<Box sx={{ px: { xs: 2, sm: 2.5 }, pt: 2, pb: 2 }}>
				<Box sx={{
					display: 'grid', gap: 1.5, alignItems: 'center',
					gridTemplateColumns: {
						xs: '1fr', sm: 'repeat(2, minmax(0,1fr))',
						md: 'repeat(3, minmax(0,1fr))', lg: 'repeat(5, minmax(0,1fr))'
					}
				}}>
					<FormControl size="small" fullWidth>
						<InputLabel>Warehouse</InputLabel>
						<Select value={filterWarehouse} label="Warehouse"
							onChange={e => { setFilterWarehouse(e.target.value); setPage(0); }}>
							<MenuItem value="">All</MenuItem>
							{warehouses?.map(w => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
						</Select>
					</FormControl>
					<FormControl size="small" fullWidth>
						<InputLabel>Status</InputLabel>
						<Select value={filterStatus} label="Status"
							onChange={e => { setFilterStatus(e.target.value); setPage(0); }}>
							<MenuItem value="">All</MenuItem>
							<MenuItem value="open">Open</MenuItem>
							<MenuItem value="packed">Packed</MenuItem>
							<MenuItem value="partial_dispatch">Partial Dispatch</MenuItem>
							<MenuItem value="dispatched">Dispatched</MenuItem>
							<MenuItem value="delivered">Delivered</MenuItem>
						</Select>
					</FormControl>
					<TextField size="small" label="From date" type="date" value={filterDateFrom}
						onChange={e => { setFilterDateFrom(e.target.value); setPage(0); }}
						InputLabelProps={{ shrink: true }} />
					<TextField size="small" label="To date" type="date" value={filterDateTo}
						onChange={e => { setFilterDateTo(e.target.value); setPage(0); }}
						InputLabelProps={{ shrink: true }} />
					<TextField size="small" label="Item name / code" placeholder="Search by product…"
						value={filterItemSearch}
						onChange={e => { setFilterItemSearch(e.target.value); setPage(0); }} />
				</Box>
				{activeFilterCount > 0 && (
					<Stack direction="row" sx={{ mt: 1.5 }}>
						<Button size="small" variant="outlined" color="inherit" onClick={clearFilters}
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
			icon="lucide:box"
			title="Packing Entry Boxes"
			subtitle="Seal, track and dispatch packed boxes across warehouses"
			actions={
				<GradientButton accent={accent}
					onClick={() => { setEditBox(null); setForm(EMPTY); setError(''); setCreateOpen(true); }}
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}>
					New box
				</GradientButton>
			}
		/>
	);

	const content = (
		<AdminListLayout
			accent={accent}
			title="All packing boxes"
			totalCount={totalCount}
			searchValue={filterItemSearch}
			onSearchChange={(v) => { setFilterItemSearch(v); setPage(0); }}
			searchPlaceholder="Search box, barcode or product…"
			isLoading={isLoading}
			isFetching={isFetching}
			onRefresh={() => refetch()}
			isEmpty={rows.length === 0}
			emptyIcon="lucide:box"
			emptyTitle={activeFilterCount > 0 ? 'No boxes match your filters' : 'No packing boxes yet'}
			emptyHint={activeFilterCount > 0 ? 'Try a different warehouse, status or date range.' : 'Create your first packing box to start tracking packed stock.'}
			emptyAction={
				<GradientButton accent={accent}
					onClick={() => { setEditBox(null); setForm(EMPTY); setError(''); setCreateOpen(true); }}
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}>
					New box
				</GradientButton>
			}
			kpis={
				<>
					<KpiTile icon="lucide:box" label="Total boxes" value={totalCount.toLocaleString()}
						color={accent.solid} tint={accent.tint} isLoading={isLoading} />
					<KpiTile icon="lucide:circle-check" label="Packed" hint="On this page"
						value={packedCount.toLocaleString()} color="#10b981" tint="rgba(16,185,129,0.12)" isLoading={isLoading} />
					<KpiTile icon="lucide:package-open" label="Open" hint="On this page"
						value={openCount.toLocaleString()} color="#f59e0b" tint="rgba(245,158,11,0.14)" isLoading={isLoading} />
				</>
			}
			headerExtra={headerExtra}
			pagination={{ pageIndex: page, pageSize, totalRows: totalCount,
				onPageChange: setPage, onPageSizeChange: (s) => { setPageSize(s); setPage(0); } }}
			desktop={
				<DataTable<PackingBox>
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
					muiTableProps={{ sx: { minWidth: 1100 } }}
					muiTableHeadCellProps={{ sx: {
						fontSize: 12, fontWeight: 700, color: 'text.secondary',
						backgroundColor: 'background.paper',
						backgroundImage: 'linear-gradient(rgba(128,128,128,0.10), rgba(128,128,128,0.10))',
						position: 'sticky', top: 0, zIndex: 3, py: 1.25, whiteSpace: 'nowrap'
					} }}
					muiTableBodyCellProps={{ sx: { py: 1.25, borderColor: 'divider' } }}
					muiTableBodyRowProps={({ row }) => ({
						onClick: () => setBarcodeBox(row.original),
						sx: { cursor: 'pointer', '&:hover td': { bgcolor: 'action.hover' } }
					})}
					displayColumnDefOptions={{ 'mrt-row-actions': {
						header: '', size: 56,
						muiTableHeadCellProps: { align: 'right' },
						muiTableBodyCellProps: { align: 'right' }
					} }}
					renderRowActionMenuItems={({ closeMenu, row }) => {
						const box = row.original;
						const items = [
							<MenuItem key="barcode" onClick={() => { setBarcodeBox(box); closeMenu(); }}>
								<ListItemIcon><FuseSvgIcon size={16}>lucide:qr-code</FuseSvgIcon></ListItemIcon>
								View barcode
							</MenuItem>
						];
						if (box.status === 'open') {
							items.push(
								<MenuItem key="edit" onClick={() => { openEdit(box); closeMenu(); }}>
									<ListItemIcon><FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon></ListItemIcon>
									Edit box
								</MenuItem>,
								<MenuItem key="pack" onClick={() => { handlePack(box.id); closeMenu(); }}>
									<ListItemIcon><FuseSvgIcon size={16}>lucide:package-check</FuseSvgIcon></ListItemIcon>
									Pack (seal)
								</MenuItem>,
								<MenuItem key="del" onClick={() => { handleDelete(box.id); closeMenu(); }}>
									<ListItemIcon><FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon></ListItemIcon>
									Delete
								</MenuItem>
							);
						}
						return items;
					}}
				/>
			}
			mobile={
				<>
					{rows.map((b) => {
						const { label, color } = getBoxStatus(b);
						return (
							<MobileListItem key={b.id}
								leading={<TileAvatar label={b.box_number} color={accent.solid} size={40} icon="lucide:box" />}
								onClick={() => setBarcodeBox(b)}
								ariaLabel={`View ${b.box_number}`}>
								<Typography noWrap sx={{ fontSize: 14, fontWeight: 700, fontFamily: 'monospace' }}>{b.box_number}</Typography>
								<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mb: 0.5 }}>
									{b.warehouse_name} · {b.items.length} item{b.items.length !== 1 ? 's' : ''}
								</Typography>
								<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
									<Chip label={label} size="small" color={color}
										sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25 }} />
									<Chip label={b.category_name ?? 'No category'} size="small"
										sx={{ height: 22, fontSize: 11.5, fontWeight: 600, borderRadius: 1.25, bgcolor: accent.tint, color: accent.solid }} />
								</Stack>
							</MobileListItem>
						);
					})}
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

			<Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
				<DialogTitle sx={{ fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
					<span>{editBox ? `Edit box – ${editBox.box_number}` : 'New packing entry box'}</span>
					<Button size="small" variant="outlined"
						startIcon={<FuseSvgIcon size={14}>lucide:warehouse</FuseSvgIcon>}
						href="/apps/inventory/reports/wh-stock" target="_blank" rel="noopener noreferrer"
						sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}>
						View stock list
					</Button>
				</DialogTitle>
				<DialogContent dividers>
					{error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
					<Stack spacing={2}>
						<Stack direction="row" spacing={2} alignItems="center">
							<FormControl fullWidth required>
								<InputLabel>Warehouse *</InputLabel>
								<Select value={form.warehouse || ''} label="Warehouse *"
									onChange={e => setForm(f => ({ ...f, warehouse: Number(e.target.value), department: null }))}>
									{warehouses?.map(w => <MenuItem key={w.id} value={w.id}>{w.name}</MenuItem>)}
								</Select>
							</FormControl>
							<FormControl fullWidth>
								<InputLabel>Department</InputLabel>
								<Select value={form.department ?? ''} label="Department"
									onChange={e => setForm(f => ({ ...f, department: e.target.value ? Number(e.target.value) : null }))}>
									<MenuItem value="">None</MenuItem>
									{departments?.map(d => <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>)}
								</Select>
							</FormControl>
						</Stack>
						<Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
							Box No. prefix is auto-derived from the first item&apos;s product category
						</Typography>
						<TextField label="Remarks" value={form.remarks}
							onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))}
							multiline rows={2} fullWidth />
						<Divider />
						<Stack direction="row" justifyContent="space-between" alignItems="center">
							<Typography variant="subtitle1" fontWeight={600}>Box items</Typography>
							<Button size="small" startIcon={<FuseSvgIcon size={14}>lucide:plus</FuseSvgIcon>} onClick={addItem}
								sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}>
								Add item
							</Button>
						</Stack>
						{form.items.map((item, idx) => (
							<BoxItemRow key={idx} idx={idx} item={item}
								warehouseId={form.warehouse || null}
								products={products?.results ?? []}
								uoms={uoms?.results ?? []}
								onUpdate={updateItem} onRemove={removeItem}
								canRemove={form.items.length > 1} />
						))}
					</Stack>
				</DialogContent>
				<DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
					<Button onClick={() => setCreateOpen(false)} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
					<GradientButton accent={accent} onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
						{editBox ? 'Update box' : 'Create box'}
					</GradientButton>
				</DialogActions>
			</Dialog>

			<Dialog open={!!barcodeBox} onClose={() => setBarcodeBox(null)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
				<DialogTitle sx={{ fontWeight: 700 }}>Barcode – {barcodeBox?.box_number}</DialogTitle>
				<DialogContent>
					<Stack alignItems="center" spacing={2} py={2}>
						<BarcodeDisplay value={barcodeBox?.barcode ?? ''} />
						<Typography variant="body2" color="text.secondary">Box number: {barcodeBox?.box_number}</Typography>
						<Typography variant="body2" color="text.secondary">Status: {barcodeBox?.status}</Typography>
						<Typography variant="body2" color="text.secondary">Warehouse: {barcodeBox?.warehouse_name}</Typography>
					</Stack>
				</DialogContent>
				<DialogActions sx={{ px: 3, pb: 2.5 }}>
					<Button onClick={() => setBarcodeBox(null)} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>Close</Button>
				</DialogActions>
			</Dialog>
		</>
	);
}