// inventory/components/views/reports/WhStockReportPage.tsx
import { useMemo, useState } from 'react';
import {
	Box, FormControl, InputLabel, LinearProgress,
	MenuItem, Select, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import { useWarehouseStockReport, useWarehousesMinimal } from '../../../api/hooks/useInventory';
import { groupByUom, ItemFilter, UomTotalsSummary, ReportShell } from './shared';
import { InventoryDataTable } from '../../ui/InventoryShell';

export default function WhStockReportPage() {
	const [warehouse, setWarehouse] = useState('');
	const [product, setProduct] = useState('');
	const [productType, setProductType] = useState('');
	const [productCategory, setProductCategory] = useState('');
	const { data: warehouses } = useWarehousesMinimal();

	const params: Record<string, string> = {};
	if (warehouse) params.warehouse = warehouse;
	if (product) params.product = product;
	if (productType) params.product_type = productType;
	if (productCategory) params.category = productCategory;
	const { data, isLoading } = useWarehouseStockReport(params);

	const uomTotals = useMemo(
		() => groupByUom((data as unknown[]) ?? [], 'total_qty', 'uom__code'),
		[data]
	);

	const columns: MRT_ColumnDef<object>[] = [
		{ accessorKey: 'warehouse__name', header: 'Warehouse', size: 170 },
		{
			accessorKey: 'warehouse__code', header: 'WH Code', size: 100,
			Cell: ({ cell }) => <Typography variant="caption" fontFamily="monospace" fontWeight={700}>{cell.getValue<string>()}</Typography>
		},
		{ accessorKey: 'product__name', header: 'Product', size: 220 },
		{
			accessorKey: 'product__product_code', header: 'Code', size: 120,
			Cell: ({ cell }) => <Typography variant="caption" fontFamily="monospace">{cell.getValue<string>()}</Typography>
		},
		{
			accessorKey: 'total_qty', header: 'Stock Qty', size: 130,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['total_qty']} ${r['uom__code']}`;
			}
		},
		{
			accessorKey: 'packing_qty', header: 'Packed Qty', size: 135,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['packing_qty']} ${r['uom__code']}`;
			}
		},
		{
			accessorKey: 'cdc_reserved_qty', header: 'CDC Reserved', size: 130,
			Cell: ({ cell, row }) => {
				const r = row.original as Record<string, string>;
				const val = Number(cell.getValue<string>() ?? 0);
				return (
					<Typography variant="body2"
						color={val > 0 ? 'error.main' : 'text.disabled'}
						fontWeight={val > 0 ? 700 : 400}>
						{cell.getValue<string>()} {r['uom__code']}
					</Typography>
				);
			}
		},
		{
			accessorKey: 'so_reserved_qty', header: 'SO Reserved', size: 130,
			Cell: ({ cell, row }) => {
				const r = row.original as Record<string, string>;
				const val = Number(cell.getValue<string>() ?? 0);
				return (
					<Typography variant="body2"
						color={val > 0 ? 'warning.main' : 'text.disabled'}
						fontWeight={val > 0 ? 700 : 400}>
						{cell.getValue<string>()} {r['uom__code']}
					</Typography>
				);
			}
		},
		{
			accessorKey: 'reserved_qty', header: 'Total Reserved', size: 140,
			Cell: ({ cell, row }) => {
				const r = row.original as Record<string, string>;
				const val = Number(cell.getValue<string>() ?? 0);
				return (
					<Typography variant="body2"
						color={val > 0 ? 'error.main' : 'text.disabled'}
						fontWeight={val > 0 ? 700 : 400}>
						{cell.getValue<string>()} {r['uom__code']}
					</Typography>
				);
			}
		},
		{
			accessorKey: 'available_qty', header: 'Available Qty', size: 140,
			Cell: ({ cell, row }) => {
				const r = row.original as Record<string, string>;
				const val = Number(cell.getValue<string>() ?? 0);
				return (
					<Typography variant="body2" fontWeight={700}
						color={val > 0 ? 'success.main' : 'error.main'}>
						{cell.getValue<string>()} {r['uom__code']}
					</Typography>
				);
			}
		},
		{
			accessorKey: 'unpacked_qty', header: 'Unpacked Qty', size: 140,
			Cell: ({ row }) => {
				const r = row.original as Record<string, string>;
				return `${r['unpacked_qty']} ${r['uom__code']}`;
			}
		}
	];

	return (
		<ReportShell
			icon="lucide:warehouse"
			title="Warehouse Stock Report"
			subtitle="Warehouse-level stock with CDC & SO reservations"
			kpis={
				uomTotals.length > 0
					? uomTotals.slice(0, 4).map(t => ({ label: `Total ${t.uom}`, value: t.total.toLocaleString('en-IN', { maximumFractionDigits: 3 }) }))
					: undefined
			}
			filters={
				<>
					<FormControl size="small" sx={{ minWidth: 160 }}>
						<InputLabel>Warehouse</InputLabel>
						<Select label="Warehouse" value={warehouse} onChange={(e) => setWarehouse(e.target.value)}>
							<MenuItem value="">All</MenuItem>
							{warehouses?.map((w) => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
						</Select>
					</FormControl>
					<ItemFilter value={product} onChange={setProduct}
						onTypeChange={setProductType} onCategoryChange={setProductCategory} />
				</>
			}
		>
			{isLoading && <LinearProgress sx={{ mb: 2 }} />}
			<UomTotalsSummary totals={uomTotals} />
			<Box sx={{ mt: 2 }}>
				<InventoryDataTable
					data={(data as object[]) ?? []}
					rowCount={(data as unknown[])?.length ?? 0}
					columns={columns}
				/>
			</Box>
		</ReportShell>
	);
}