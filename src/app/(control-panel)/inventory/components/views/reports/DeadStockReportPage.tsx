// inventory/components/views/reports/DeadStockReportPage.tsx
import { useMemo, useState } from 'react';
import {
	Box, FormControl, InputLabel, LinearProgress,
	MenuItem, Select, TextField, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import { useDeadStock, useWarehousesMinimal } from '../../../api/hooks/useInventory';
import { groupByUom, ItemFilter, UomTotalsSummary, ReportShell } from './shared';
import { InventoryDataTable } from '../../ui/InventoryShell';

export default function DeadStockReportPage() {
	const [warehouse, setWarehouse] = useState('');
	const [days, setDays] = useState('90');
	const [product, setProduct] = useState('');
	const [productType, setProductType] = useState('');
	const [productCategory, setProductCategory] = useState('');
	const { data: warehouses } = useWarehousesMinimal();

	const params: Record<string, string> = { days };
	if (warehouse) params.warehouse = warehouse;
	if (product) params.product = product;
	if (productType) params.product_type = productType;
	if (productCategory) params.category = productCategory;
	const { data, isLoading } = useDeadStock(params);

	const uomTotals = useMemo(
		() => groupByUom((data?.rows as unknown[]) ?? [], 'quantity', 'uom'),
		[data?.rows]
	);

	const columns: MRT_ColumnDef<object>[] = [
		{
			accessorKey: 'product_code', header: 'Code', size: 120,
			Cell: ({ cell }) => <Typography variant="caption" fontFamily="monospace" fontWeight={700}>{cell.getValue<string>()}</Typography>
		},
		{ accessorKey: 'product_name', header: 'Product', size: 240 },
		{ accessorKey: 'warehouse', header: 'Warehouse', size: 160 },
		{
			accessorKey: 'quantity', header: 'Stock Qty', size: 130,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['quantity']} ${r['uom']}`;
			}
		},
		{
			accessorKey: 'packing_qty', header: 'Packed Qty', size: 135,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['packing_qty']} ${r['uom']}`;
			}
		},
		{
			accessorKey: 'reserved_qty', header: 'Reserved', size: 130,
			Cell: ({ cell, row }) => {
				const r = row.original as Record<string, string>;
				return (
					<Typography variant="body2"
						color={Number(cell.getValue<string>()) > 0 ? 'error.main' : 'text.disabled'}
						fontWeight={Number(cell.getValue<string>()) > 0 ? 700 : 400}>
						{cell.getValue<string>()} {r['uom']}
					</Typography>
				);
			}
		},
		{
			accessorKey: 'unpacked_qty', header: 'Available Qty', size: 140,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['unpacked_qty']} ${r['uom']}`;
			}
		}
	];

	return (
		<ReportShell
			icon="lucide:triangle-alert"
			title="Dead Stock Report"
			subtitle="Items with no stock movement in the configured window"
			kpis={[
				{ label: 'Dead Stock Rows', value: (data?.rows as unknown[])?.length ?? 0 },
				{ label: 'Threshold (days)', value: data?.dead_stock_threshold_days ?? Number(days) }
			]}
			filters={
				<>
					<FormControl size="small" sx={{ minWidth: 160 }}>
						<InputLabel>Warehouse</InputLabel>
						<Select label="Warehouse" value={warehouse}
							onChange={(e) => setWarehouse(e.target.value)}>
							<MenuItem value="">All</MenuItem>
							{warehouses?.map((w) => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
						</Select>
					</FormControl>
					<TextField
						label="No Movement (days)"
						size="small"
						type="number"
						value={days}
						onChange={(e) => setDays(e.target.value)}
						sx={{ width: 180 }}
					/>
					<ItemFilter
						value={product}
						onChange={setProduct}
						onTypeChange={setProductType}
						onCategoryChange={setProductCategory}
					/>
				</>
			}
		>
			{isLoading && <LinearProgress sx={{ mb: 2 }} />}
			{data && (
				<Typography variant="body2" mb={1} color="text.secondary">
					Items with no stock movement in the last {data.dead_stock_threshold_days} days
				</Typography>
			)}
			<UomTotalsSummary totals={uomTotals} />
			<Box sx={{ mt: 2 }}>
				<InventoryDataTable
					data={(data?.rows as object[]) ?? []}
					rowCount={(data?.rows as unknown[])?.length ?? 0}
					columns={columns}
				/>
			</Box>
		</ReportShell>
	);
}