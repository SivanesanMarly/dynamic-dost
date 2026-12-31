// inventory/components/views/WarehousesView.tsx
import { useState } from 'react';
import {
	Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
	IconButton, MenuItem, Stack, TextField, Tooltip, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import {
	useWarehouses, useCreateWarehouse, useUpdateWarehouse, useDeleteWarehouse
} from '../../api/hooks/useInventory';
import type { Warehouse, WarehouseType } from '../../api/types';
import {
	InventoryShell, InventoryDataTable, InventoryActionButton, InventorySearchField
} from '../ui/InventoryShell';

type FormState = {
	name: string;
	code: string;
	location: string;
	address: string;
	phone: string;
	contact_person: string;
	warehouse_type: WarehouseType;
	is_active: boolean;
};
const EMPTY: FormState = {
	name: '',
	code: '',
	location: '',
	address: '',
	phone: '',
	contact_person: '',
	warehouse_type: 'internal',
	is_active: true
};

const WAREHOUSE_TYPE_META: Record<WarehouseType, { label: string; color: 'info' | 'warning' | 'default' }> = {
	internal: { label: 'Internal', color: 'info' },
	external: { label: 'External', color: 'warning' },
	both: { label: 'General (Both)', color: 'default' }
};

export default function WarehousesView() {
	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(20);
	const [search, setSearch] = useState('');
	const [typeFilter, setTypeFilter] = useState<string>('');
	const [dialog, setDialog] = useState<{ open: boolean; row?: Warehouse }>({ open: false });
	const [form, setForm] = useState<FormState>(EMPTY);
	const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

	const params: Record<string, string> = { page: String(page + 1), page_size: String(pageSize) };
	if (search) params.search = search;
	if (typeFilter) params.warehouse_type = typeFilter;

	const { data, isLoading } = useWarehouses(params);
	const createMutation = useCreateWarehouse();
	const updateMutation = useUpdateWarehouse();
	const deleteMutation = useDeleteWarehouse();

	function openCreate() { setForm(EMPTY); setErrors({}); setDialog({ open: true }); }
	function openEdit(row: Warehouse) {
		setForm({
			name: row.name,
			code: row.code,
			location: row.location || '',
			address: row.address || '',
			phone: row.phone || '',
			contact_person: row.contact_person || '',
			warehouse_type: row.warehouse_type ?? 'both',
			is_active: row.is_active
		});
		setErrors({}); setDialog({ open: true, row });
	}

	function validate(): boolean {
		const e: Partial<Record<keyof FormState, string>> = {};
		if (!form.name.trim()) e.name = 'Name is required';
		if (!form.code.trim()) e.code = 'Code is required';
		setErrors(e);
		return Object.keys(e).length === 0;
	}

	async function handleSave() {
		if (!validate()) return;
		if (dialog.row) await updateMutation.mutateAsync({ id: dialog.row.id, data: form });
		else await createMutation.mutateAsync(form);
		setDialog({ open: false });
	}

	const columns: MRT_ColumnDef<Warehouse>[] = [
		{
			accessorKey: 'code', header: 'Code', size: 100,
			Cell: ({ cell }) => (
				<Typography variant="caption" fontFamily="monospace" fontWeight={700}>
					{cell.getValue<string>()}
				</Typography>
			)
		},
		{ accessorKey: 'name', header: 'Workshop / Warehouse Name', size: 220 },
		{
			accessorKey: 'warehouse_type', header: 'Type', size: 120,
			Cell: ({ cell }) => {
				const t = (cell.getValue<WarehouseType>() || 'both') as WarehouseType;
				const meta = WAREHOUSE_TYPE_META[t] ?? WAREHOUSE_TYPE_META.both;
				return <Chip label={meta.label} color={meta.color} size="small" sx={{ fontWeight: 700 }} />;
			}
		},
		{
			accessorKey: 'phone', header: 'Contact Number', size: 145,
			Cell: ({ row }) => (
				<Typography variant="body2">
					{row.original.phone || '—'}
				</Typography>
			)
		},
		{
			accessorKey: 'address', header: 'Address / Location', size: 240,
			Cell: ({ row }) => (
				<Typography variant="body2">
					{row.original.address || row.original.location || '—'}
				</Typography>
			)
		},
		{
			accessorKey: 'department_count', header: 'Departments', size: 110,
			Cell: ({ cell }) => <Chip label={cell.getValue<number>() ?? 0} size="small" variant="outlined" />
		},
		{
			accessorKey: 'is_active', header: 'Status', size: 95,
			Cell: ({ cell }) => (
				<Chip
					label={cell.getValue<boolean>() ? 'Active' : 'Inactive'}
					color={cell.getValue<boolean>() ? 'success' : 'default'}
					size="small"
				/>
			)
		},
		{
			id: 'actions', header: 'Actions', size: 100,
			Cell: ({ row }) => (
				<Stack direction="row" spacing={0.5} justifyContent="flex-end">
					<Tooltip title="Edit">
						<IconButton size="small" onClick={() => openEdit(row.original)}>
							<FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon>
						</IconButton>
					</Tooltip>
					<Tooltip title="Delete">
						<IconButton
							size="small" color="error"
							onClick={() => {
								if (confirm(`Delete warehouse "${row.original.name}"?`)) {
									deleteMutation.mutate(row.original.id);
								}
							}}
						>
							<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
						</IconButton>
					</Tooltip>
				</Stack>
			)
		}
	];

	const results = data?.results ?? [];

	return (
		<InventoryShell
			icon="lucide:warehouse"
			title="Warehouses (Internal & External)"
			subtitle="Manage Internal in-house factory stores, External job-work dispatch hubs, and shared warehouses"
			kpis={[
				{ label: 'Total Warehouses', value: data?.count ?? 0 },
				{ label: 'Internal', value: results.filter(w => w.warehouse_type === 'internal').length },
				{ label: 'External', value: results.filter(w => w.warehouse_type === 'external').length },
				{ label: 'Active', value: results.filter(w => w.is_active).length }
			]}
			filters={
				<Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
					<InventorySearchField
						value={search}
						onChange={(v) => { setSearch(v); setPage(0); }}
						placeholder="Search warehouse, phone, address…"
					/>
					<TextField
						select
						size="small"
						label="Warehouse Type"
						value={typeFilter}
						onChange={(e) => { setTypeFilter(e.target.value); setPage(0); }}
						sx={{ minWidth: 185 }}
					>
						<MenuItem value="">All Types</MenuItem>
						<MenuItem value="internal">Internal Warehouses</MenuItem>
						<MenuItem value="external">External Warehouses</MenuItem>
						<MenuItem value="both">General (Both)</MenuItem>
					</TextField>
				</Stack>
			}
			actions={
				<InventoryActionButton
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					onClick={openCreate}
				>
					New Warehouse
				</InventoryActionButton>
			}
		>
			<InventoryDataTable
				data={results}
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

			<Dialog open={dialog.open} onClose={() => setDialog({ open: false })} maxWidth="sm" fullWidth>
				<DialogTitle>{dialog.row ? 'Edit Warehouse' : 'New Warehouse'}</DialogTitle>
				<DialogContent>
					<Stack spacing={2} sx={{ mt: 1 }}>
						<TextField
							label={form.warehouse_type === 'external' ? 'Workshop / External Warehouse Name *' : 'Warehouse Name *'}
							value={form.name}
							onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
							error={!!errors.name}
							helperText={errors.name}
							fullWidth
						/>
						<TextField
							label="Code *"
							value={form.code}
							onChange={(e) => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
							error={!!errors.code}
							helperText={errors.code}
							fullWidth
						/>
						<TextField
							select
							label="Warehouse Type *"
							value={form.warehouse_type}
							onChange={(e) => setForm(f => ({ ...f, warehouse_type: e.target.value as WarehouseType }))}
							helperText="Controls which Job Work mode (Internal or External) automatically selects this warehouse"
							fullWidth
						>
							<MenuItem value="internal">Internal Warehouse (In-House Factory Store)</MenuItem>
							<MenuItem value="external">External Workshop / Warehouse (Outward Job Work)</MenuItem>
							<MenuItem value="both">General (Both Internal & External)</MenuItem>
						</TextField>
						<TextField
							label="Contact Number"
							value={form.phone}
							onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))}
							placeholder="e.g. +91 98422 12345"
							fullWidth
						/>
						<TextField
							label="Contact Person (optional)"
							value={form.contact_person}
							onChange={(e) => setForm(f => ({ ...f, contact_person: e.target.value }))}
							fullWidth
						/>
						<TextField
							label="Address"
							value={form.address}
							onChange={(e) => setForm(f => ({ ...f, address: e.target.value }))}
							placeholder="Full street address, area, city, pincode"
							multiline
							minRows={2}
							fullWidth
						/>
						<TextField
							label="City / Short Location"
							value={form.location}
							onChange={(e) => setForm(f => ({ ...f, location: e.target.value }))}
							fullWidth
						/>
					</Stack>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setDialog({ open: false })}>Cancel</Button>
					<Button
						variant="contained"
						onClick={handleSave}
						disabled={createMutation.isPending || updateMutation.isPending}
					>
						{dialog.row ? 'Update' : 'Create'}
					</Button>
				</DialogActions>
			</Dialog>
		</InventoryShell>
	);
}