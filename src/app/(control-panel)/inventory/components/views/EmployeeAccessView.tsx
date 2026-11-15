// inventory/components/views/EmployeeAccessView.tsx
import { useState } from 'react';
import {
	Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
	FormControl, FormControlLabel, FormGroup, IconButton, InputLabel, MenuItem,
	Select, Stack, Tooltip, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import {
	useAccessList, useCreateAccess, useUpdateAccess, useDeleteAccess,
	useDepartmentsMinimal, useWarehousesMinimal
} from '../../api/hooks/useInventory';
import type { EmployeeDepartmentAccess } from '../../api/types';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/utils/api';
import {
	InventoryShell, InventoryDataTable, InventoryActionButton
} from '../ui/InventoryShell';

interface UserOption { id: number; username: string; first_name?: string; last_name?: string; }

function useUsers() {
	return useQuery<{ results: UserOption[] }>({
		queryKey: ['users', 'minimal'],
		queryFn: () => api.get('users/users/?page_size=10000').json()
	});
}

type FormState = {
	user: number;
	department: number;
	can_view: boolean;
	can_create: boolean;
	can_edit: boolean;
	can_report: boolean;
};
const EMPTY: FormState = {
	user: 0, department: 0,
	can_view: true, can_create: false, can_edit: false, can_report: false
};

export default function EmployeeAccessView() {
	const [filterUser] = useState('');
	const [filterWarehouse, setFilterWarehouse] = useState('');
	const [filterDept, setFilterDept] = useState('');
	const [dialog, setDialog] = useState<{ open: boolean; row?: EmployeeDepartmentAccess }>({ open: false });
	const [form, setForm] = useState<FormState>(EMPTY);

	const params: Record<string, string> = {};
	if (filterUser) params.user = filterUser;
	if (filterWarehouse) params.warehouse = filterWarehouse;
	if (filterDept) params.department = filterDept;

	const { data: accessList, isLoading } = useAccessList(params);
	const { data: warehouses } = useWarehousesMinimal();
	const { data: departments } = useDepartmentsMinimal(filterWarehouse ? Number(filterWarehouse) : undefined);
	const { data: users } = useUsers();
	const createMutation = useCreateAccess();
	const updateMutation = useUpdateAccess();
	const deleteMutation = useDeleteAccess();

	function openCreate() { setForm(EMPTY); setDialog({ open: true }); }
	function openEdit(row: EmployeeDepartmentAccess) {
		setForm({
			user: row.user,
			department: row.department,
			can_view: row.can_view,
			can_create: row.can_create,
			can_edit: row.can_edit,
			can_report: row.can_report
		});
		setDialog({ open: true, row });
	}

	async function handleSave() {
		if (!form.user || !form.department) return;
		if (dialog.row) await updateMutation.mutateAsync({ id: dialog.row.id, data: form });
		else await createMutation.mutateAsync(form);
		setDialog({ open: false });
	}

	const columns: MRT_ColumnDef<EmployeeDepartmentAccess>[] = [
		{ accessorKey: 'user_full_name', header: 'Employee', size: 200 },
		{
			accessorKey: 'username', header: 'Username', size: 140,
			Cell: ({ cell }) => (
				<Typography variant="caption" fontFamily="monospace">{cell.getValue<string>()}</Typography>
			)
		},
		{ accessorKey: 'warehouse_name', header: 'Warehouse', size: 160 },
		{ accessorKey: 'department_name', header: 'Department', size: 180 },
		{
			id: 'permissions', header: 'Permissions', size: 300,
			Cell: ({ row }) => (
				<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
					{row.original.can_view   && <Chip label="View"   size="small" color="info"    />}
					{row.original.can_create && <Chip label="Create" size="small" color="success" />}
					{row.original.can_edit   && <Chip label="Edit"   size="small" color="warning" />}
					{row.original.can_report && <Chip label="Report" size="small" color="primary" />}
				</Stack>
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
					<Tooltip title="Remove Access">
						<IconButton
							size="small" color="error"
							onClick={() => {
								if (confirm('Remove this access mapping?')) {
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
			icon="lucide:user-check"
			title="Employee Department Access"
			subtitle="Grant per-department permissions (view, create, edit, report)"
			kpis={[
				{ label: 'Access Mappings', value: accessList?.length ?? 0 },
				{ label: 'Employees', value: users?.results?.length ?? 0 },
				{ label: 'Departments', value: departments?.length ?? 0 }
			]}
			filters={
				<>
					<FormControl size="small" sx={{ minWidth: 180 }}>
						<InputLabel>Warehouse</InputLabel>
						<Select
							label="Warehouse"
							value={filterWarehouse}
							onChange={(e) => { setFilterWarehouse(e.target.value); setFilterDept(''); }}
						>
							<MenuItem value="">All</MenuItem>
							{warehouses?.map((w) => (
								<MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>
							))}
						</Select>
					</FormControl>
					<FormControl size="small" sx={{ minWidth: 180 }}>
						<InputLabel>Department</InputLabel>
						<Select
							label="Department"
							value={filterDept}
							onChange={(e) => setFilterDept(e.target.value)}
						>
							<MenuItem value="">All</MenuItem>
							{departments?.map((d) => (
								<MenuItem key={d.id} value={String(d.id)}>{d.name}</MenuItem>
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
					Grant Access
				</InventoryActionButton>
			}
		>
			<InventoryDataTable
				data={accessList ?? []}
				rowCount={accessList?.length ?? 0}
				columns={columns}
				state={{ isLoading }}
			/>

			<Dialog open={dialog.open} onClose={() => setDialog({ open: false })} maxWidth="sm" fullWidth>
				<DialogTitle>{dialog.row ? 'Edit Access' : 'Grant Department Access'}</DialogTitle>
				<DialogContent>
					<Stack spacing={2} sx={{ mt: 1 }}>
						<FormControl fullWidth>
							<InputLabel>Employee *</InputLabel>
							<Select
								label="Employee *"
								value={form.user || ''}
								onChange={(e) => setForm(f => ({ ...f, user: Number(e.target.value) }))}
							>
								{users?.results?.map((u) => (
									<MenuItem key={u.id} value={u.id}>
										{u.first_name} {u.last_name} ({u.username})
									</MenuItem>
								))}
							</Select>
						</FormControl>
						<FormControl fullWidth>
							<InputLabel>Department *</InputLabel>
							<Select
								label="Department *"
								value={form.department || ''}
								onChange={(e) => setForm(f => ({ ...f, department: Number(e.target.value) }))}
							>
								{departments?.map((d) => (
									<MenuItem key={d.id} value={d.id}>{d.warehouse_name} › {d.name}</MenuItem>
								))}
							</Select>
						</FormControl>
						<Typography variant="subtitle2" fontWeight={600}>Permissions</Typography>
						<FormGroup row>
							<FormControlLabel
								control={<Checkbox checked={form.can_view}
									onChange={(e) => setForm(f => ({ ...f, can_view: e.target.checked }))} />}
								label="View"
							/>
							<FormControlLabel
								control={<Checkbox checked={form.can_create}
									onChange={(e) => setForm(f => ({ ...f, can_create: e.target.checked }))} />}
								label="Create"
							/>
							<FormControlLabel
								control={<Checkbox checked={form.can_edit}
									onChange={(e) => setForm(f => ({ ...f, can_edit: e.target.checked }))} />}
								label="Edit"
							/>
							<FormControlLabel
								control={<Checkbox checked={form.can_report}
									onChange={(e) => setForm(f => ({ ...f, can_report: e.target.checked }))} />}
								label="Reports"
							/>
						</FormGroup>
					</Stack>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setDialog({ open: false })}>Cancel</Button>
					<Button
						variant="contained"
						onClick={handleSave}
						disabled={!form.user || !form.department || createMutation.isPending || updateMutation.isPending}
					>
						{dialog.row ? 'Update' : 'Grant'}
					</Button>
				</DialogActions>
			</Dialog>
		</InventoryShell>
	);
}