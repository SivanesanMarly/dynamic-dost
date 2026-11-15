// inventory/components/views/OpeningStockView.tsx
import { useState } from 'react';
import {
	Alert, Autocomplete, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
	Divider, FormControl, IconButton, InputLabel, MenuItem, Select,
	Stack, TextField, Tooltip, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/utils/api';
import {
	useOpeningStocks, useCreateOpeningStock, useUpdateOpeningStock,
	useDeleteOpeningStock, usePostOpeningStock,
	useWarehousesMinimal, useDepartmentsMinimal
} from '../../api/hooks/useInventory';
import type { StockOpening, StockOpeningItem } from '../../api/types';
import {
	InventoryShell, InventoryDataTable, InventoryActionButton
} from '../ui/InventoryShell';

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

async function parseApiError(e: unknown): Promise<string> {
	if (e && typeof e === 'object' && 'response' in e) {
		try {
			const body = await (e as { response: Response }).response.json();
			const detail = body?.detail;
			if (typeof detail === 'string') {
				const match = detail.match(/ErrorDetail\(string='([^']+)'/);
				return match ? match[1] : detail;
			}
		} catch { /* fall through */ }
	}
	if (e instanceof Error) return e.message;
	return 'An unexpected error occurred.';
}

type ItemForm = { product: number; quantity: string; unit_price: string; uom: number };
type FormState = {
	warehouse: number;
	department: number | null;
	as_of_date: string;
	remarks: string;
	items: ItemForm[];
};
const today = new Date().toISOString().split('T')[0];
const EMPTY_ITEM: ItemForm = { product: 0, quantity: '', unit_price: '', uom: 0 };
const EMPTY: FormState = {
	warehouse: 0, department: null, as_of_date: today, remarks: '', items: [{ ...EMPTY_ITEM }]
};

export default function OpeningStockView() {
	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(20);
	const [filterWarehouse, setFilterWarehouse] = useState('');
	const [filterStatus, setFilterStatus] = useState('');

	const [dialogOpen, setDialogOpen] = useState(false);
	const [editingId, setEditingId] = useState<number | null>(null);
	const [form, setForm] = useState<FormState>(EMPTY);
	const [formError, setFormError] = useState('');
	const [actionError, setActionError] = useState('');

	const params: Record<string, string> = { page: String(page + 1), page_size: String(pageSize) };
	if (filterWarehouse) params.warehouse = filterWarehouse;
	if (filterStatus) params.status = filterStatus;

	const { data, isLoading } = useOpeningStocks(params);
	const { data: warehouses } = useWarehousesMinimal();
	const { data: departments } = useDepartmentsMinimal(form.warehouse || undefined);
	const { data: products } = useProducts();
	const { data: uoms } = useUOMs();

	const createMutation = useCreateOpeningStock();
	const updateMutation = useUpdateOpeningStock();
	const deleteMutation = useDeleteOpeningStock();
	const postMutation = usePostOpeningStock();

	function openCreate() {
		setEditingId(null);
		setForm(EMPTY);
		setFormError('');
		setDialogOpen(true);
	}
	function openEdit(row: StockOpening) {
		setEditingId(row.id);
		setForm({
			warehouse: row.warehouse,
			department: row.department,
			as_of_date: row.as_of_date,
			remarks: row.remarks,
			items: row.items.map(it => ({
				product: it.product,
				quantity: it.quantity,
				unit_price: it.unit_price ?? '',
				uom: it.uom
			}))
		});
		setFormError('');
		setDialogOpen(true);
	}
	function closeDialog() {
		setDialogOpen(false);
		setForm(EMPTY);
		setFormError('');
		setEditingId(null);
	}
	function addItem() { setForm(f => ({ ...f, items: [...f.items, { ...EMPTY_ITEM }] })); }
	function removeItem(idx: number) { setForm(f => ({ ...f, items: f.items.filter((_, i) => i !== idx) })); }
	function updateItem(idx: number, field: keyof ItemForm, value: string | number) {
		setForm(f => ({
			...f,
			items: f.items.map((it, i) => i === idx ? { ...it, [field]: value } : it)
		}));
	}

	async function handleSave() {
		setFormError('');
		if (!form.warehouse) { setFormError('Please select a warehouse.'); return; }
		if (form.items.some(it => !it.product || !it.quantity || !it.uom)) {
			setFormError('All items require product, quantity and UOM.');
			return;
		}
		const payload: Partial<StockOpening> = {
			warehouse: form.warehouse,
			department: form.department,
			as_of_date: form.as_of_date,
			remarks: form.remarks,
			items: form.items.map(it => ({
				product: it.product,
				quantity: it.quantity,
				unit_price: it.unit_price || null,
				uom: it.uom
			} as StockOpeningItem))
		};
		try {
			if (editingId) await updateMutation.mutateAsync({ id: editingId, data: payload });
			else await createMutation.mutateAsync(payload);
			closeDialog();
		} catch (e) { setFormError(await parseApiError(e)); }
	}

	async function handlePost(id: number) {
		if (!confirm('Post this opening stock? This action cannot be undone.')) return;
		setActionError('');
		try { await postMutation.mutateAsync(id); }
		catch (e) { setActionError(await parseApiError(e)); }
	}
	async function handleDelete(id: number) {
		if (!confirm('Delete this draft opening stock entry?')) return;
		setActionError('');
		try { await deleteMutation.mutateAsync(id); }
		catch (e) { setActionError(await parseApiError(e)); }
	}

	const columns: MRT_ColumnDef<StockOpening>[] = [
		{
			accessorKey: 'opening_number', header: 'Number', size: 170,
			Cell: ({ cell }) => (
				<Typography variant="caption" fontFamily="monospace" fontWeight={700}>
					{cell.getValue<string>()}
				</Typography>
			)
		},
		{ accessorKey: 'as_of_date', header: 'As-of Date', size: 120 },
		{ accessorKey: 'warehouse_name', header: 'Warehouse', size: 180 },
		{
			accessorKey: 'department_name', header: 'Department', size: 160,
			Cell: ({ cell }) => cell.getValue<string>()
				|| <Typography variant="body2" color="text.secondary">—</Typography>
		},
		{
			id: 'item_count', header: 'Items', size: 80,
			Cell: ({ row }) => <Chip label={row.original.items?.length ?? 0} size="small" variant="outlined" />
		},
		{
			accessorKey: 'status', header: 'Status', size: 150,
			Cell: ({ row }) => {
				const r = row.original;
				if (r.status === 'draft') {
					return (
						<Tooltip title="Click to Post Opening Stock">
							<Chip
								label="Draft — Click to Post"
								color="warning"
								size="small"
								clickable
								icon={<FuseSvgIcon size={14}>lucide:upload</FuseSvgIcon>}
								onClick={() => handlePost(r.id)}
							/>
						</Tooltip>
					);
				}
				return (
					<Tooltip title={r.posted_by_name ? `Posted by ${r.posted_by_name}` : 'Posted'}>
						<Chip
							label="Posted"
							color="success"
							size="small"
							icon={<FuseSvgIcon size={14}>lucide:circle-check</FuseSvgIcon>}
						/>
					</Tooltip>
				);
			}
		},
		{
			id: 'actions', header: 'Actions', size: 180,
			Cell: ({ row }) => {
				const r = row.original;
				if (r.status === 'posted') {
					return (
						<Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'right' }}>
							{r.posted_at ? new Date(r.posted_at).toLocaleDateString() : '—'}
						</Typography>
					);
				}
				return (
					<Stack direction="row" spacing={0.5} justifyContent="flex-end">
						<Tooltip title="Edit">
							<IconButton size="small" onClick={() => openEdit(r)}>
								<FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon>
							</IconButton>
						</Tooltip>
						<Button
							size="small"
							variant="contained"
							color="success"
							startIcon={<FuseSvgIcon size={14}>lucide:upload</FuseSvgIcon>}
							onClick={() => handlePost(r.id)}
							disabled={postMutation.isPending}
							sx={{ fontSize: 11, px: 1, py: 0.5, minWidth: 0 }}
						>
							Post
						</Button>
						<Tooltip title="Delete">
							<IconButton size="small" color="error" onClick={() => handleDelete(r.id)}>
								<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
							</IconButton>
						</Tooltip>
					</Stack>
				);
			}
		}
	];

	return (
		<InventoryShell
			icon="lucide:box"
			title="Opening Stock"
			subtitle="Seed initial stock balances for warehouses and departments"
			kpis={[
				{ label: 'Total Entries', value: data?.count ?? 0 },
				{
					label: 'Drafts',
					value: data?.results?.filter(r => r.status === 'draft').length ?? 0,
					color: '#f59e0b', tint: 'rgba(245, 158, 11, 0.12)'
				},
				{
					label: 'Posted',
					value: data?.results?.filter(r => r.status === 'posted').length ?? 0,
					color: '#10b981', tint: 'rgba(16, 185, 129, 0.12)'
				}
			]}
			filters={
				<>
					<FormControl size="small" sx={{ minWidth: 180 }}>
						<InputLabel>Warehouse</InputLabel>
						<Select
							label="Warehouse"
							value={filterWarehouse}
							onChange={e => { setFilterWarehouse(e.target.value); setPage(0); }}
						>
							<MenuItem value="">All</MenuItem>
							{warehouses?.map(w => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
						</Select>
					</FormControl>
					<FormControl size="small" sx={{ minWidth: 150 }}>
						<InputLabel>Status</InputLabel>
						<Select
							label="Status"
							value={filterStatus}
							onChange={e => { setFilterStatus(e.target.value); setPage(0); }}
						>
							<MenuItem value="">All</MenuItem>
							<MenuItem value="draft">Draft</MenuItem>
							<MenuItem value="posted">Posted</MenuItem>
						</Select>
					</FormControl>
				</>
			}
			actions={
				<InventoryActionButton
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					onClick={openCreate}
				>
					New Opening Stock
				</InventoryActionButton>
			}
		>
			{actionError && (
				<Alert severity="error" onClose={() => setActionError('')} sx={{ m: 2 }}>
					{actionError}
				</Alert>
			)}
			<InventoryDataTable
				data={data?.results ?? []}
				rowCount={data?.count ?? 0}
				columns={columns}
				state={{ isLoading, pagination: { pageIndex: page, pageSize } }}
				manualPagination
				onPaginationChange={updater => {
					const next = typeof updater === 'function' ? updater({ pageIndex: page, pageSize }) : updater;
					setPage(next.pageIndex);
					setPageSize(next.pageSize);
				}}
			/>

			<Dialog open={dialogOpen} onClose={closeDialog} maxWidth="md" fullWidth>
				<DialogTitle>{editingId ? 'Edit Opening Stock' : 'New Opening Stock'}</DialogTitle>
				<DialogContent>
					<Stack spacing={2} sx={{ mt: 1 }}>
						{formError && <Alert severity="error">{formError}</Alert>}
						<Alert severity="info" icon={<FuseSvgIcon>lucide:info</FuseSvgIcon>}>
							Opening stock seeds initial balances. Once <strong>posted</strong> it cannot be edited or deleted.
							Leave <strong>Department</strong> empty to post directly to warehouse stock.
						</Alert>
						<Stack direction="row" spacing={2}>
							<FormControl fullWidth>
								<InputLabel>Warehouse *</InputLabel>
								<Select
									label="Warehouse *"
									value={form.warehouse || ''}
									onChange={e => setForm(f => ({
										...f,
										warehouse: Number(e.target.value),
										department: null
									}))}
								>
									{warehouses?.map(w => (
										<MenuItem key={w.id} value={w.id}>{w.code} – {w.name}</MenuItem>
									))}
								</Select>
							</FormControl>
							<FormControl fullWidth>
								<InputLabel>Department (optional)</InputLabel>
								<Select
									label="Department (optional)"
									value={form.department || ''}
									onChange={e => setForm(f => ({
										...f,
										department: e.target.value ? Number(e.target.value) : null
									}))}
									disabled={!form.warehouse}
								>
									<MenuItem value="">— Warehouse level —</MenuItem>
									{departments?.map(d => (
										<MenuItem key={d.id} value={d.id}>{d.code} – {d.name}</MenuItem>
									))}
								</Select>
							</FormControl>
						</Stack>
						<Stack direction="row" spacing={2}>
							<TextField
								label="As-of Date *"
								type="date"
								value={form.as_of_date}
								onChange={e => setForm(f => ({ ...f, as_of_date: e.target.value }))}
								InputLabelProps={{ shrink: true }}
								fullWidth
							/>
							<TextField
								label="Remarks"
								value={form.remarks}
								onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))}
								fullWidth
							/>
						</Stack>
						<Divider />
						<Stack direction="row" justifyContent="space-between" alignItems="center">
							<Typography variant="subtitle2" fontWeight={600}>Stock Items</Typography>
							<Button
								size="small"
								variant="outlined"
								startIcon={<FuseSvgIcon>lucide:plus</FuseSvgIcon>}
								onClick={addItem}
							>
								Add Item
							</Button>
						</Stack>
						{form.items.map((item, idx) => (
							<Stack key={idx} direction="row" spacing={1} alignItems="center">
								<Autocomplete
									disablePortal
									size="small"
									sx={{ flex: 3, minWidth: 260 }}
									options={products?.results ?? []}
									getOptionLabel={(p) => `[${p.id}] ${p.product_code} – ${p.name}`}
									value={products?.results?.find(p => p.id === item.product) ?? null}
									onChange={(_, p) => updateItem(idx, 'product', p?.id ?? 0)}
									renderInput={(params) => <TextField {...params} label="Product *" />}
								/>
								<TextField
									label="Qty *"
									size="small"
									type="number"
									value={item.quantity}
									onChange={e => updateItem(idx, 'quantity', e.target.value)}
									sx={{ flex: 1 }}
									inputProps={{ min: 0 }}
								/>
								<FormControl sx={{ flex: 1 }}>
									<InputLabel>UOM *</InputLabel>
									<Select
										label="UOM *"
										size="small"
										value={item.uom || ''}
										onChange={e => updateItem(idx, 'uom', Number(e.target.value))}
									>
										{uoms?.results?.map(u => (
											<MenuItem key={u.id} value={u.id}>{u.code}</MenuItem>
										))}
									</Select>
								</FormControl>
								<TextField
									label="Unit Price"
									size="small"
									type="number"
									value={item.unit_price}
									onChange={e => updateItem(idx, 'unit_price', e.target.value)}
									sx={{ flex: 1 }}
									inputProps={{ min: 0 }}
								/>
								<IconButton
									size="small"
									color="error"
									onClick={() => removeItem(idx)}
									disabled={form.items.length === 1}
								>
									<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
								</IconButton>
							</Stack>
						))}
					</Stack>
				</DialogContent>
				<DialogActions>
					<Button onClick={closeDialog}>Cancel</Button>
					<Button
						variant="contained"
						onClick={handleSave}
						disabled={createMutation.isPending || updateMutation.isPending}
					>
						{editingId ? 'Save Changes' : 'Create Draft'}
					</Button>
				</DialogActions>
			</Dialog>
		</InventoryShell>
	);
}