// inventory/components/views/StockTransferView.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
	Alert, Chip, FormControl, IconButton, InputLabel, MenuItem, Select, Stack, Tooltip, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import {
	useTransfers, useExecuteTransfer, useCancelTransfer, useWarehousesMinimal
} from '../../api/hooks/useInventory';
import type { StockTransfer } from '../../api/types';
import {
	InventoryShell, InventoryDataTable, InventoryActionButton
} from '../ui/InventoryShell';

async function parseApiError(e: unknown): Promise<string> {
	if (e && typeof e === 'object' && 'response' in e) {
		try {
			const body = await (e as { response: Response }).response.json();
			if (body?.detail) return String(body.detail).replace(/ErrorDetail\(string='([^']+)'.*/, '$1');
			const first = Object.values(body)[0];
			if (Array.isArray(first)) return String(first[0]);
			return JSON.stringify(body);
		} catch { /* fall through */ }
	}
	if (e instanceof Error) return e.message;
	return 'An unexpected error occurred.';
}

const STATUS_COLOR: Record<string, 'default' | 'warning' | 'success' | 'error'> = {
	pending: 'warning', completed: 'success', cancelled: 'error'
};

export default function StockTransferView() {
	const navigate = useNavigate();
	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(20);
	const [filterWarehouse, setFilterWarehouse] = useState('');
	const [filterType, setFilterType] = useState('');
	const [actionError, setActionError] = useState('');

	const params: Record<string, string> = { page: String(page + 1), page_size: String(pageSize) };
	if (filterWarehouse) params.warehouse = filterWarehouse;
	if (filterType) params.transfer_type = filterType;

	const { data, isLoading } = useTransfers(params);
	const { data: warehouses } = useWarehousesMinimal();
	const executeMutation = useExecuteTransfer();
	const cancelMutation = useCancelTransfer();

	async function handleExecute(id: number) {
		if (!confirm('Approve this stock transfer? Stock will move immediately.')) return;
		setActionError('');
		try { await executeMutation.mutateAsync(id); }
		catch (e) { setActionError(await parseApiError(e)); }
	}
	async function handleCancel(id: number) {
		if (!confirm('Cancel this transfer?')) return;
		setActionError('');
		try { await cancelMutation.mutateAsync(id); }
		catch (e) { setActionError(await parseApiError(e)); }
	}

	const columns: MRT_ColumnDef<StockTransfer>[] = [
		{
			accessorKey: 'transfer_number', header: 'Number', size: 150,
			Cell: ({ cell }) => (
				<Typography variant="caption" fontFamily="monospace" fontWeight={700}>
					{cell.getValue<string>()}
				</Typography>
			)
		},
		{
			id: 'mode', header: 'Mode', size: 130,
			Cell: ({ row }) => {
				const t = row.original;
				const typeLbl = t.transfer_type === 'DEPT_TO_WH' ? 'Dept → WH'
					: t.transfer_type === 'WH_TO_DEPT' ? 'WH → Dept'
					: t.transfer_type === 'DEPT_TO_DEPT' ? 'Dept → Dept'
					: 'WH → WH';
				return (
					<Stack spacing={0.5}>
						<Chip label={typeLbl} size="small" variant="outlined" />
						<Chip
							label={t.delivery_mode === 'box' ? 'Box-wise' : 'Loose Stock'}
							size="small"
							color={t.delivery_mode === 'box' ? 'primary' : 'default'}
						/>
					</Stack>
				);
			}
		},
		{
			id: 'direction', header: 'From → To', size: 230,
			Cell: ({ row }) => {
				const t = row.original;
				if (t.transfer_type === 'DEPT_TO_WH') return <span>{t.from_department_name} → {t.warehouse_name}</span>;
				if (t.transfer_type === 'WH_TO_WH') return <span>{t.warehouse_name} → {t.to_warehouse_name}</span>;
				if (t.transfer_type === 'DEPT_TO_DEPT') return <span>{t.from_department_name} → {t.to_department_name}</span>;
				return <span>{t.warehouse_name} → {t.to_department_name}</span>;
			}
		},
		{
			id: 'items_summary', header: 'Items', size: 80,
			Cell: ({ row }) => <Chip label={row.original.items.length} size="small" variant="outlined" />
		},
		{ accessorKey: 'transfer_date', header: 'Date', size: 110 },
		{
			accessorKey: 'status', header: 'Status', size: 110,
			Cell: ({ cell }) => (
				<Chip
					label={cell.getValue<string>()}
					color={STATUS_COLOR[cell.getValue<string>()] ?? 'default'}
					size="small"
				/>
			)
		},
		{
			id: 'actions', header: 'Actions', size: 140,
			Cell: ({ row }) => {
				const t = row.original;
				return (
					<Stack direction="row" spacing={0.5} justifyContent="flex-end">
						<Tooltip title="View Details">
							<IconButton size="small" onClick={() => navigate(`/apps/inventory/transfers/${t.id}`)}>
								<FuseSvgIcon size={16}>lucide:eye</FuseSvgIcon>
							</IconButton>
						</Tooltip>
						{t.status === 'pending' && (
							<>
								<Tooltip title="Approve Stock Transfer">
									<IconButton size="small" color="success" onClick={() => handleExecute(t.id)}>
										<FuseSvgIcon size={16}>lucide:play</FuseSvgIcon>
									</IconButton>
								</Tooltip>
								<Tooltip title="Cancel">
									<IconButton size="small" color="error" onClick={() => handleCancel(t.id)}>
										<FuseSvgIcon size={16}>lucide:x</FuseSvgIcon>
									</IconButton>
								</Tooltip>
							</>
						)}
					</Stack>
				);
			}
		}
	];

	return (
		<InventoryShell
			icon="lucide:arrow-left-right"
			title="Stock Transfers"
			subtitle="Loose stock or box-wise transfers across warehouses and departments"
			kpis={[
				{ label: 'Total Transfers', value: data?.count ?? 0 },
				{
					label: 'Pending',
					value: data?.results?.filter(t => t.status === 'pending').length ?? 0,
					color: '#f59e0b', tint: 'rgba(245, 158, 11, 0.12)'
				},
				{
					label: 'Completed',
					value: data?.results?.filter(t => t.status === 'completed').length ?? 0,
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
							onChange={(e) => { setFilterWarehouse(e.target.value); setPage(0); }}
						>
							<MenuItem value="">All</MenuItem>
							{warehouses?.map(w => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
						</Select>
					</FormControl>
					<FormControl size="small" sx={{ minWidth: 180 }}>
						<InputLabel>Transfer Type</InputLabel>
						<Select
							label="Transfer Type"
							value={filterType}
							onChange={(e) => { setFilterType(e.target.value); setPage(0); }}
						>
							<MenuItem value="">All</MenuItem>
							<MenuItem value="DEPT_TO_WH">Dept → Warehouse</MenuItem>
							<MenuItem value="WH_TO_DEPT">Warehouse → Dept</MenuItem>
							<MenuItem value="WH_TO_WH">Warehouse → Warehouse</MenuItem>
							<MenuItem value="DEPT_TO_DEPT">Dept → Dept</MenuItem>
						</Select>
					</FormControl>
				</>
			}
			actions={
				<InventoryActionButton
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
					onClick={() => navigate('/apps/inventory/transfers/new')}
				>
					New Transfer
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
				onRowClick={(row) => navigate(`/apps/inventory/transfers/${row.id}`)}
			/>
		</InventoryShell>
	);
}