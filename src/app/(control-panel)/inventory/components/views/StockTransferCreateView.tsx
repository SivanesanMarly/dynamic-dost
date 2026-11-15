import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
	Alert, Box, FormControl, IconButton, InputLabel, MenuItem, Select, Stack, TextField, Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import {
	useCreateTransfer, useWarehousesMinimal, useDepartmentsMinimal
} from '../../api/hooks/useInventory';
import { useProducts } from '../../../products/api/hooks/useProducts';
import { useUoms } from '../../../products/api/hooks/useUoms';
import type { StockTransfer, StockTransferItem } from '../../api/types';
import { InventoryShell, InventoryActionButton } from '../ui/InventoryShell';

type TransferType = StockTransfer['transfer_type'];

type ItemRow = { product: string; quantity: string; uom: string };

const emptyItem = (): ItemRow => ({ product: '', quantity: '', uom: '' });

async function parseApiError(e: unknown): Promise<string> {
	if (e && typeof e === 'object' && 'response' in e) {
		try {
			const body = await (e as { response: Response }).response.json();
			if (body?.detail) return String(body.detail);
			return JSON.stringify(body);
		} catch {
			/* fall through */
		}
	}
	return e instanceof Error ? e.message : 'An unexpected error occurred.';
}

export default function StockTransferCreateView() {
	const navigate = useNavigate();
	const createMutation = useCreateTransfer();
	const { data: warehouses } = useWarehousesMinimal();
	const { data: departments } = useDepartmentsMinimal();
	const { data: products } = useProducts();
	const { data: uoms } = useUoms();

	const [transferType, setTransferType] = useState<TransferType>('WH_TO_WH');
	const [warehouse, setWarehouse] = useState('');
	const [toWarehouse, setToWarehouse] = useState('');
	const [fromDept, setFromDept] = useState('');
	const [toDept, setToDept] = useState('');
	const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
	const [remarks, setRemarks] = useState('');
	const [items, setItems] = useState<ItemRow[]>([emptyItem()]);
	const [error, setError] = useState('');

	const needsFromDept = transferType === 'DEPT_TO_WH' || transferType === 'DEPT_TO_DEPT';
	const needsToDept = transferType === 'WH_TO_DEPT' || transferType === 'DEPT_TO_DEPT';
	const needsToWh = transferType === 'WH_TO_WH';

	function updateItem(index: number, patch: Partial<ItemRow>) {
		setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));
	}

	async function handleSave() {
		setError('');
		const valid = items.filter((i) => i.product && i.quantity && i.uom);
		if (!warehouse) return setError('Select a warehouse.');
		if (needsToWh && !toWarehouse) return setError('Select the destination warehouse.');
		if (needsFromDept && !fromDept) return setError('Select the source department.');
		if (needsToDept && !toDept) return setError('Select the destination department.');
		if (valid.length === 0) return setError('Add at least one complete item.');

		const payload: Partial<StockTransfer> = {
			transfer_type: transferType,
			delivery_mode: 'loose',
			warehouse: Number(warehouse),
			to_warehouse: needsToWh ? Number(toWarehouse) : null,
			from_department: needsFromDept ? Number(fromDept) : null,
			to_department: needsToDept ? Number(toDept) : null,
			transfer_date: date,
			remarks,
			items: valid.map(
				(i): StockTransferItem => ({ product: Number(i.product), quantity: i.quantity, uom: Number(i.uom) })
			)
		};

		try {
			const created = await createMutation.mutateAsync(payload);
			navigate(`/apps/inventory/transfers/${created.id}`);
		} catch (e) {
			setError(await parseApiError(e));
		}
	}

	return (
		<InventoryShell
			icon="lucide:arrow-left-right"
			title="New Stock Transfer"
			subtitle="Create a loose-stock transfer"
			actions={
				<Stack direction="row" spacing={1}>
					<InventoryActionButton
						startIcon={<FuseSvgIcon size={16}>lucide:arrow-left</FuseSvgIcon>}
						onClick={() => navigate('/apps/inventory/transfers')}
					>
						Back
					</InventoryActionButton>
					<InventoryActionButton
						startIcon={<FuseSvgIcon size={16}>lucide:save</FuseSvgIcon>}
						onClick={handleSave}
					>
						Save
					</InventoryActionButton>
				</Stack>
			}
		>
			{error && (
				<Alert severity="error" onClose={() => setError('')}>
					{error}
				</Alert>
			)}
			<Stack spacing={3} sx={{ overflow: 'auto' }}>
				<Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}>
					<FormControl size="small">
						<InputLabel>Transfer Type</InputLabel>
						<Select
							label="Transfer Type"
							value={transferType}
							onChange={(e) => setTransferType(e.target.value as TransferType)}
						>
							<MenuItem value="WH_TO_WH">Warehouse → Warehouse</MenuItem>
							<MenuItem value="DEPT_TO_WH">Dept → Warehouse</MenuItem>
							<MenuItem value="WH_TO_DEPT">Warehouse → Dept</MenuItem>
							<MenuItem value="DEPT_TO_DEPT">Dept → Dept</MenuItem>
						</Select>
					</FormControl>
					<TextField
						size="small"
						type="date"
						label="Date"
						value={date}
						onChange={(e) => setDate(e.target.value)}
						slotProps={{ inputLabel: { shrink: true } }}
					/>
					<TextField size="small" label="Remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
					<FormControl size="small">
						<InputLabel>{needsToWh || transferType === 'WH_TO_DEPT' ? 'From Warehouse' : 'Warehouse'}</InputLabel>
						<Select
							label={needsToWh || transferType === 'WH_TO_DEPT' ? 'From Warehouse' : 'Warehouse'}
							value={warehouse}
							onChange={(e) => setWarehouse(e.target.value)}
						>
							{warehouses?.map((w) => (
								<MenuItem key={w.id} value={String(w.id)}>
									{w.name}
								</MenuItem>
							))}
						</Select>
					</FormControl>
					{needsToWh && (
						<FormControl size="small">
							<InputLabel>To Warehouse</InputLabel>
							<Select label="To Warehouse" value={toWarehouse} onChange={(e) => setToWarehouse(e.target.value)}>
								{warehouses?.map((w) => (
									<MenuItem key={w.id} value={String(w.id)}>
										{w.name}
									</MenuItem>
								))}
							</Select>
						</FormControl>
					)}
					{needsFromDept && (
						<FormControl size="small">
							<InputLabel>From Department</InputLabel>
							<Select label="From Department" value={fromDept} onChange={(e) => setFromDept(e.target.value)}>
								{departments?.map((d) => (
									<MenuItem key={d.id} value={String(d.id)}>
										{d.name}
									</MenuItem>
								))}
							</Select>
						</FormControl>
					)}
					{needsToDept && (
						<FormControl size="small">
							<InputLabel>To Department</InputLabel>
							<Select label="To Department" value={toDept} onChange={(e) => setToDept(e.target.value)}>
								{departments?.map((d) => (
									<MenuItem key={d.id} value={String(d.id)}>
										{d.name}
									</MenuItem>
								))}
							</Select>
						</FormControl>
					)}
				</Box>

				<Box>
					<Typography variant="subtitle2" sx={{ mb: 1 }}>
						Items
					</Typography>
					<Stack spacing={1.5}>
						{items.map((it, i) => (
							<Stack key={i} direction={{ xs: 'column', md: 'row' }} spacing={1} alignItems="center">
								<FormControl size="small" sx={{ flex: 2, width: '100%' }}>
									<InputLabel>Product</InputLabel>
									<Select
										label="Product"
										value={it.product}
										onChange={(e) => updateItem(i, { product: e.target.value })}
									>
										{products?.map((p) => (
											<MenuItem key={p.id} value={String(p.id)}>
												{p.product_code} — {p.name}
											</MenuItem>
										))}
									</Select>
								</FormControl>
								<TextField
									size="small"
									label="Quantity"
									type="number"
									value={it.quantity}
									onChange={(e) => updateItem(i, { quantity: e.target.value })}
									sx={{ flex: 1, width: '100%' }}
								/>
								<FormControl size="small" sx={{ flex: 1, width: '100%' }}>
									<InputLabel>UOM</InputLabel>
									<Select label="UOM" value={it.uom} onChange={(e) => updateItem(i, { uom: e.target.value })}>
										{uoms?.map((u) => (
											<MenuItem key={u.id} value={String(u.id)}>
												{u.code}
											</MenuItem>
										))}
									</Select>
								</FormControl>
								<IconButton
									color="error"
									disabled={items.length === 1}
									onClick={() => setItems((prev) => prev.filter((_, idx) => idx !== i))}
								>
									<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
								</IconButton>
							</Stack>
						))}
					</Stack>
					<Box sx={{ mt: 1.5 }}>
						<InventoryActionButton
							startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
							onClick={() => setItems((prev) => [...prev, emptyItem()])}
						>
							Add Item
						</InventoryActionButton>
					</Box>
				</Box>
			</Stack>
		</InventoryShell>
	);
}
