// inventory/components/views/WarehousesView.tsx
import { useState } from 'react';
import {
	Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
	IconButton, Stack, TextField, Tooltip, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import {
	useWarehouses, useCreateWarehouse, useUpdateWarehouse, useDeleteWarehouse
} from '../../api/hooks/useInventory';
import type { Warehouse } from '../../api/types';
import {
	InventoryShell, InventoryDataTable, InventoryActionButton, InventorySearchField
} from '../ui/InventoryShell';

type FormState = Pick<Warehouse, 'name' | 'code' | 'location' | 'is_active'>;
const EMPTY: FormState = { name: '', code: '', location: '', is_active: true };

export default function WarehousesView() {
	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(20);
	const [search, setSearch] = useState('');
	const [dialog, setDialog] = useState<{ open: boolean; row?: Warehouse }>({ open: false });
	const [form, setForm] = useState<FormState>(EMPTY);
	const [errors, setErrors] = useState<Partial<FormState>>({});

	const params: Record<string, string> = { page: String(page + 1), page_size: String(pageSize) };
	if (search) params.search = search;

	const { data, isLoading } = useWarehouses(params);
	const createMutation = useCreateWarehouse();
	const updateMutation = useUpdateWarehouse();
	const deleteMutation = useDeleteWarehouse();

	function openCreate() { setForm(EMPTY); setErrors({}); setDialog({ open: true }); }
	function openEdit(row: Warehouse) {
		setForm({ name: row.name, code: row.code, location: row.location, is_active: row.is_active });
		setErrors({}); setDialog({ open: true, row });
	}

	function validate(): boolean {
		const e: Partial<FormState> = {};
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
		{ accessorKey: 'name', header: 'Name', size: 220 },
		{ accessorKey: 'location', header: 'Location', size: 220 },
		{
			accessorKey: 'department_count', header: 'Departments', size: 130,
			Cell: ({ cell }) => <Chip label={cell.getValue<number>() ?? 0} size="small" variant="outlined" />
		},
		{
			accessorKey: 'is_active', header: 'Status', size: 110,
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

	return (
		<InventoryShell
			icon="lucide:warehouse"
			title="Warehouses"
			subtitle="Manage warehouses, their locations, and warehouse-level stock"
			kpis={[
				{ label: 'Total Warehouses', value: data?.count ?? 0 },
				{ label: 'Active', value: data?.results?.filter(w => w.is_active).length ?? 0 },
				{
					label: 'Departments',
					value: data?.results?.reduce((s, w) => s + (w.department_count ?? 0), 0) ?? 0
				}
			]}
			filters={
				<InventorySearchField
					value={search}
					onChange={(v) => { setSearch(v); setPage(0); }}
					placeholder="Search warehouses…"
				/>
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

			<Dialog open={dialog.open} onClose={() => setDialog({ open: false })} maxWidth="sm" fullWidth>
				<DialogTitle>{dialog.row ? 'Edit Warehouse' : 'New Warehouse'}</DialogTitle>
				<DialogContent>
					<Stack spacing={2} sx={{ mt: 1 }}>
						<TextField
							label="Warehouse Name *"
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
							label="Location"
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