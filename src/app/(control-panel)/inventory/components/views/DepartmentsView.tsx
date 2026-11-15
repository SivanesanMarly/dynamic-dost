// inventory/components/views/DepartmentsView.tsx
import { useState } from 'react';
import {
	Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
	FormControl, IconButton, InputLabel, MenuItem, Select, Stack, TextField, Tooltip, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import {
	useDepartments, useCreateDepartment, useUpdateDepartment, useDeleteDepartment,
	useWarehousesMinimal
} from '../../api/hooks/useInventory';
import type { Department } from '../../api/types';
import {
	InventoryShell, InventoryDataTable, InventoryActionButton, InventorySearchField
} from '../ui/InventoryShell';

type FormState = Pick<Department, 'warehouse' | 'name' | 'code' | 'is_active'>;
const EMPTY: FormState = { warehouse: 0, name: '', code: '', is_active: true };

export default function DepartmentsView() {
	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(20);
	const [search, setSearch] = useState('');
	const [filterWarehouse, setFilterWarehouse] = useState('');
	const [dialog, setDialog] = useState<{ open: boolean; row?: Department }>({ open: false });
	const [form, setForm] = useState<FormState>(EMPTY);
	const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

	const { data: warehouses } = useWarehousesMinimal();

	const params: Record<string, string> = { page: String(page + 1), page_size: String(pageSize) };
	if (search) params.search = search;
	if (filterWarehouse) params.warehouse = filterWarehouse;

	const { data, isLoading } = useDepartments(params);
	const createMutation = useCreateDepartment();
	const updateMutation = useUpdateDepartment();
	const deleteMutation = useDeleteDepartment();

	function openCreate() { setForm(EMPTY); setErrors({}); setDialog({ open: true }); }
	function openEdit(row: Department) {
		setForm({ warehouse: row.warehouse, name: row.name, code: row.code, is_active: row.is_active });
		setErrors({}); setDialog({ open: true, row });
	}

	function validate(): boolean {
		const e: Partial<Record<keyof FormState, string>> = {};
		if (!form.warehouse) e.warehouse = 'Warehouse is required';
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

	const columns: MRT_ColumnDef<Department>[] = [
		{
			accessorKey: 'warehouse_code', header: 'WH Code', size: 100,
			Cell: ({ cell }) => (
				<Typography variant="caption" fontFamily="monospace" fontWeight={700}>
					{cell.getValue<string>()}
				</Typography>
			)
		},
		{ accessorKey: 'warehouse_name', header: 'Warehouse', size: 180 },
		{
			accessorKey: 'code', header: 'Dept Code', size: 110,
			Cell: ({ cell }) => (
				<Typography variant="caption" fontFamily="monospace" fontWeight={700}>
					{cell.getValue<string>()}
				</Typography>
			)
		},
		{ accessorKey: 'name', header: 'Department', size: 220 },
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
								if (confirm(`Delete department "${row.original.name}"?`)) {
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
			icon="lucide:layers"
			title="Departments"
			subtitle="Departments grouped under warehouses; holds dept-wise stock"
			kpis={[
				{ label: 'Total Departments', value: data?.count ?? 0 },
				{ label: 'Warehouses', value: warehouses?.length ?? 0 }
			]}
			filters={
				<>
					<InventorySearchField
						value={search}
						onChange={(v) => { setSearch(v); setPage(0); }}
						placeholder="Search departments…"
					/>
					<FormControl size="small" sx={{ minWidth: 200 }}>
						<InputLabel>Filter by Warehouse</InputLabel>
						<Select
							label="Filter by Warehouse"
							value={filterWarehouse}
							onChange={(e) => { setFilterWarehouse(e.target.value); setPage(0); }}
						>
							<MenuItem value="">All Warehouses</MenuItem>
							{warehouses?.map((w) => (
								<MenuItem key={w.id} value={String(w.id)}>{w.code} – {w.name}</MenuItem>
							))}
						</Select>
					</FormControl>
				</>
			}
			actions={
				<InventoryActionButton
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					onClick={openCreate}
				>
					New Department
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
				<DialogTitle>{dialog.row ? 'Edit Department' : 'New Department'}</DialogTitle>
				<DialogContent>
					<Stack spacing={2} sx={{ mt: 1 }}>
						<FormControl fullWidth error={!!errors.warehouse}>
							<InputLabel>Warehouse *</InputLabel>
							<Select
								label="Warehouse *"
								value={form.warehouse || ''}
								onChange={(e) => setForm(f => ({ ...f, warehouse: Number(e.target.value) }))}
							>
								{warehouses?.map((w) => (
									<MenuItem key={w.id} value={w.id}>{w.code} – {w.name}</MenuItem>
								))}
							</Select>
							{errors.warehouse && (
								<Typography variant="caption" color="error">{errors.warehouse}</Typography>
							)}
						</FormControl>
						<TextField
							label="Department Name *"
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