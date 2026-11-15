import { useState } from 'react';
import {
	Alert, Autocomplete, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
	FormControl, IconButton, InputLabel, MenuItem, Paper, Select, Stack,
	TextField, Tooltip, Typography,
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import DataTable from 'src/components/data-table/DataTable';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/utils/api';
import { useCustomersMinimal } from 'src/app/(control-panel)/customers/api/hooks/useCustomers';
import type { CustomerMinimal } from 'src/app/(control-panel)/customers/api/types';
import {
	useCustomerItemRatesPage,
	useCreateCustomerItemRate,
	useUpdateCustomerItemRate,
	useDeleteCustomerItemRate,
} from '../../api/hooks/useSales';
import type { CustomerItemRate } from '../../api/types';

const STATUS_COLOR: Record<string, 'success' | 'error' | 'info'> = {
	active: 'success',
	expired: 'error',
	future: 'info',
};

function useProducts() {
	return useQuery<{ results: Array<{ id: number; name: string; product_code: string }> }>({
		queryKey: ['products', 'minimal'],
		queryFn: () => api.get('products/products/?page_size=10000').json(),
	});
}

function useUOMs() {
	return useQuery<{ results: Array<{ id: number; name: string; code: string }> }>({
		queryKey: ['uoms', 'minimal'],
		queryFn: () => api.get('products/units-of-measure/?page_size=10000').json(),
	});
}

type RateForm = {
	customer: number | '';
	product: number | '';
	uom: number | '';
	rate: string;
	effective_from: string;
	effective_to: string;
	remarks: string;
};

const today = new Date().toISOString().split('T')[0];
const EMPTY_FORM: RateForm = {
	customer: '', product: '', uom: '', rate: '',
	effective_from: today, effective_to: '', remarks: '',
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

export default function CustomerItemRateView() {
	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(20);
	const [filterCustomer, setFilterCustomer] = useState('');
	const [filterActive, setFilterActive] = useState('');
	const [dialogOpen, setDialogOpen] = useState(false);
	const [editRate, setEditRate] = useState<CustomerItemRate | null>(null);
	const [form, setForm] = useState<RateForm>(EMPTY_FORM);
	const [error, setError] = useState('');

	const filterParams: Record<string, string> = {};
	if (filterCustomer) filterParams.customer = filterCustomer;
	if (filterActive === 'true') filterParams.active_only = 'true';

	const { data, isLoading } = useCustomerItemRatesPage(page, pageSize, filterParams);
	const { data: customers } = useCustomersMinimal();
	const { data: products } = useProducts();
	const { data: uoms } = useUOMs();

	const createMutation = useCreateCustomerItemRate();
	const updateMutation = useUpdateCustomerItemRate();
	const deleteMutation = useDeleteCustomerItemRate();

	function openCreate() {
		setEditRate(null);
		setForm(EMPTY_FORM);
		setError('');
		setDialogOpen(true);
	}

	function openEdit(rate: CustomerItemRate) {
		setEditRate(rate);
		setForm({
			customer: rate.customer,
			product: rate.product,
			uom: rate.uom,
			rate: rate.rate,
			effective_from: rate.effective_from,
			effective_to: rate.effective_to ?? '',
			remarks: rate.remarks,
		});
		setError('');
		setDialogOpen(true);
	}

	async function handleSave() {
		setError('');
		if (!form.customer) { setError('Customer is required.'); return; }
		if (!form.product) { setError('Product is required.'); return; }
		if (!form.uom) { setError('UOM is required.'); return; }
		if (!form.rate || isNaN(Number(form.rate))) { setError('Valid rate is required.'); return; }
		if (!form.effective_from) { setError('Effective from date is required.'); return; }

		const payload = {
			customer: Number(form.customer),
			product: Number(form.product),
			uom: Number(form.uom),
			rate: form.rate,
			effective_from: form.effective_from,
			effective_to: form.effective_to || null,
			remarks: form.remarks,
		};

		try {
			if (editRate) {
				await updateMutation.mutateAsync({ ...editRate, ...payload });
			} else {
				await createMutation.mutateAsync(payload);
			}
			setDialogOpen(false);
		} catch (e) {
			setError(await parseApiError(e));
		}
	}

	async function handleDelete(id: number) {
		if (!confirm('Delete this rate entry?')) return;
		try {
			await deleteMutation.mutateAsync(id);
		} catch (e) {
			alert(await parseApiError(e));
		}
	}

	const columns: MRT_ColumnDef<CustomerItemRate>[] = [
		{ accessorKey: 'customer_code', header: 'Customer Code', size: 130 },
		{ accessorKey: 'customer_name', header: 'Customer', size: 180 },
		{ accessorKey: 'product_code', header: 'Product Code', size: 130 },
		{ accessorKey: 'product_name', header: 'Product', size: 180 },
		{ accessorKey: 'uom_code', header: 'UOM', size: 80 },
		{
			accessorKey: 'rate', header: 'Rate', size: 100,
			Cell: ({ cell }) => <Typography fontFamily="monospace">{cell.getValue<string>()}</Typography>,
		},
		{ accessorKey: 'effective_from', header: 'From', size: 110 },
		{
			accessorKey: 'effective_to', header: 'To', size: 110,
			Cell: ({ cell }) => cell.getValue<string | null>() ?? <Typography variant="caption" color="text.secondary">Open</Typography>,
		},
		{
			accessorKey: 'status_label', header: 'Status', size: 100,
			Cell: ({ cell }) => (
				<Chip
					label={cell.getValue<string>()}
					size="small"
					color={STATUS_COLOR[cell.getValue<string>()] ?? 'default'}
				/>
			),
		},
		{
			id: 'actions', header: 'Actions', size: 100,
			Cell: ({ row }) => (
				<Stack direction="row" spacing={0.5}>
					<Tooltip title="Edit">
						<IconButton size="small" onClick={() => openEdit(row.original)}>
							<FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon>
						</IconButton>
					</Tooltip>
					<Tooltip title="Delete">
						<IconButton size="small" color="error" onClick={() => handleDelete(row.original.id)}>
							<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
						</IconButton>
					</Tooltip>
				</Stack>
			),
		},
	];

	return (
		<Box sx={{ p: 3 }}>
			<Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
				<Typography variant="h5" fontWeight={700}>Customer Item Rates</Typography>
				<Button
					variant="contained"
					startIcon={<FuseSvgIcon size={18}>lucide:plus</FuseSvgIcon>}
					onClick={openCreate}
				>
					New Rate
				</Button>
			</Stack>

			{/* Filters */}
			<Paper sx={{ p: 2, mb: 2 }}>
				<Stack direction="row" spacing={2}>
					<FormControl size="small" sx={{ minWidth: 220 }}>
						<InputLabel>Customer</InputLabel>
						<Select value={filterCustomer} label="Customer" onChange={e => { setFilterCustomer(e.target.value); setPage(0); }}>
							<MenuItem value="">All Customers</MenuItem>
							{customers?.map((c: CustomerMinimal) => (
								<MenuItem key={c.id} value={String(c.id)}>{c.customer_code} – {c.name}</MenuItem>
							))}
						</Select>
					</FormControl>
					<FormControl size="small" sx={{ minWidth: 140 }}>
						<InputLabel>Status</InputLabel>
						<Select value={filterActive} label="Status" onChange={e => { setFilterActive(e.target.value); setPage(0); }}>
							<MenuItem value="">All</MenuItem>
							<MenuItem value="true">Active Only</MenuItem>
						</Select>
					</FormControl>
				</Stack>
			</Paper>

			<DataTable
				data={data?.results ?? []}
				rowCount={data?.count ?? 0}
				columns={columns}
				state={{ isLoading, pagination: { pageIndex: page, pageSize } }}
				manualPagination
				onPaginationChange={(updater) => {
					const next = typeof updater === 'function' ? updater({ pageIndex: page, pageSize }) : updater;
					setPage(next.pageIndex);
					setPageSize(next.pageSize);
				}}
			/>

			<Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
				<DialogTitle>{editRate ? 'Edit Rate' : 'New Customer Rate'}</DialogTitle>
				<DialogContent dividers>
					{error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
					<Stack spacing={2} sx={{ pt: 1 }}>
						<FormControl fullWidth required>
							<InputLabel>Customer *</InputLabel>
							<Select value={form.customer} label="Customer *" onChange={e => setForm(f => ({ ...f, customer: Number(e.target.value) }))}>
								{customers?.map((c: CustomerMinimal) => (
									<MenuItem key={c.id} value={c.id}>{c.customer_code} – {c.name}</MenuItem>
								))}
							</Select>
						</FormControl>
						<Autocomplete
							disablePortal
							fullWidth size="small"
							options={products?.results ?? []}
							getOptionLabel={(p) => `[${p.id}] ${p.product_code} – ${p.name}`}
							value={products?.results?.find(p => p.id === form.product) ?? null}
							onChange={(_, p) => setForm(f => ({ ...f, product: p?.id ?? 0 }))}
							renderInput={(params) => <TextField {...params} label="Product *" required />}
						/>
						<FormControl fullWidth required>
							<InputLabel>UOM *</InputLabel>
							<Select value={form.uom} label="UOM *" onChange={e => setForm(f => ({ ...f, uom: Number(e.target.value) }))}>
								{uoms?.results?.map(u => (
									<MenuItem key={u.id} value={u.id}>{u.code} – {u.name}</MenuItem>
								))}
							</Select>
						</FormControl>
						<TextField
							label="Rate *"
							value={form.rate}
							onChange={e => setForm(f => ({ ...f, rate: e.target.value }))}
							inputProps={{ type: 'number', min: 0, step: '0.0001' }}
							required
						/>
						<Stack direction="row" spacing={2}>
							<TextField
								label="Effective From *"
								type="date"
								value={form.effective_from}
								onChange={e => setForm(f => ({ ...f, effective_from: e.target.value }))}
								InputLabelProps={{ shrink: true }}
								required
								sx={{ flex: 1 }}
							/>
							<TextField
								label="Effective To (leave blank = open)"
								type="date"
								value={form.effective_to}
								onChange={e => setForm(f => ({ ...f, effective_to: e.target.value }))}
								InputLabelProps={{ shrink: true }}
								sx={{ flex: 1 }}
							/>
						</Stack>
						<TextField
							label="Remarks"
							value={form.remarks}
							onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))}
							multiline
							rows={2}
						/>
					</Stack>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setDialogOpen(false)}>Cancel</Button>
					<Button
						variant="contained"
						onClick={handleSave}
						disabled={createMutation.isPending || updateMutation.isPending}
					>
						{editRate ? 'Update' : 'Create'}
					</Button>
				</DialogActions>
			</Dialog>
		</Box>
	);
}
