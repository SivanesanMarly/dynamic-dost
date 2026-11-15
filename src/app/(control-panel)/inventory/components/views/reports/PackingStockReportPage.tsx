// inventory/components/views/reports/PackingStockReportPage.tsx
import { useMemo, useState } from 'react';
import {
	Box, FormControl, InputLabel, LinearProgress, MenuItem,
	Paper, Select, Stack, Tab, Tabs, Typography
} from '@mui/material';
import { type MRT_ColumnDef } from 'material-react-table';
import { usePackingStockReport, useWarehousesMinimal } from '../../../api/hooks/useInventory';
import { fmtQty, ReportShell } from './shared';
import { InventoryDataTable } from '../../ui/InventoryShell';

type OverallRow = {
	product_id: number; product_code: string; product_name: string;
	warehouse_name: string; uom_code: string;
	quantity: string; packing_qty: string; reserved_qty: string; unpacked_qty: string;
};
type PackingRow = {
	product_id: number; product_code: string; product_name: string;
	warehouse_name: string; uom_code: string; quantity: string;
};

export default function PackingStockReportPage() {
	const [warehouse, setWarehouse] = useState('');
	const [activeSection, setActiveSection] = useState<'overall' | 'packing' | 'unpacked'>('overall');
	const { data: warehouses } = useWarehousesMinimal();
	const params: Record<string, string> = {};
	if (warehouse) params.warehouse = warehouse;
	const { data, isLoading } = usePackingStockReport(params);

	const overallRows: OverallRow[] = (data?.overall as OverallRow[]) ?? [];
	const packingRows: PackingRow[] = (data?.packing as PackingRow[]) ?? [];
	const unpackedRows: PackingRow[] = (data?.unpacked as PackingRow[]) ?? [];

	const overallColumns: MRT_ColumnDef<OverallRow>[] = [
		{
			accessorKey: 'product_code', header: 'Code', size: 120,
			Cell: ({ cell }) => <Typography variant="caption" fontFamily="monospace" fontWeight={700}>{cell.getValue<string>()}</Typography>
		},
		{ accessorKey: 'product_name', header: 'Product', size: 240 },
		{ accessorKey: 'warehouse_name', header: 'Warehouse', size: 170 },
		{
			accessorKey: 'quantity', header: 'Stock Qty', size: 140,
			Cell: ({ cell, row }) => `${fmtQty(cell.getValue<string>())} ${row.original.uom_code}`
		},
		{
			accessorKey: 'packing_qty', header: 'Packed Qty', size: 140,
			Cell: ({ cell, row }) => (
				<Typography variant="body2"
					color={Number(cell.getValue<string>()) > 0 ? 'warning.main' : 'text.primary'}
					fontWeight={Number(cell.getValue<string>()) > 0 ? 700 : 400}>
					{fmtQty(cell.getValue<string>())} {row.original.uom_code}
				</Typography>
			)
		},
		{
			accessorKey: 'reserved_qty', header: 'Reserved', size: 130,
			Cell: ({ cell, row }) => (
				<Typography variant="body2"
					color={Number(cell.getValue<string>()) > 0 ? 'error.main' : 'text.disabled'}
					fontWeight={Number(cell.getValue<string>()) > 0 ? 700 : 400}>
					{fmtQty(cell.getValue<string>())} {row.original.uom_code}
				</Typography>
			)
		},
		{
			accessorKey: 'unpacked_qty', header: 'Available Qty', size: 140,
			Cell: ({ cell, row }) => (
				<Typography variant="body2" color="success.main" fontWeight={700}>
					{fmtQty(cell.getValue<string>())} {row.original.uom_code}
				</Typography>
			)
		}
	];

	const packingColumns: MRT_ColumnDef<PackingRow>[] = [
		{
			accessorKey: 'product_code', header: 'Code', size: 120,
			Cell: ({ cell }) => <Typography variant="caption" fontFamily="monospace" fontWeight={700}>{cell.getValue<string>()}</Typography>
		},
		{ accessorKey: 'product_name', header: 'Product', size: 240 },
		{ accessorKey: 'warehouse_name', header: 'Warehouse', size: 170 },
		{
			accessorKey: 'quantity', header: 'Qty in Boxes', size: 150,
			Cell: ({ cell, row }) => `${fmtQty(cell.getValue<string>())} ${row.original.uom_code}`
		}
	];

	const unpackedColumns: MRT_ColumnDef<PackingRow>[] = [
		{
			accessorKey: 'product_code', header: 'Code', size: 120,
			Cell: ({ cell }) => <Typography variant="caption" fontFamily="monospace" fontWeight={700}>{cell.getValue<string>()}</Typography>
		},
		{ accessorKey: 'product_name', header: 'Product', size: 240 },
		{ accessorKey: 'warehouse_name', header: 'Warehouse', size: 170 },
		{
			accessorKey: 'quantity', header: 'Available Qty', size: 150,
			Cell: ({ cell, row }) => `${fmtQty(cell.getValue<string>())} ${row.original.uom_code}`
		}
	];

	const uomTotals = useMemo(() => {
		const rows = activeSection === 'overall' ? overallRows
			: activeSection === 'packing' ? packingRows
			: unpackedRows;
		const map: Record<string, number> = {};
		for (const r of rows) {
			const qty = activeSection === 'overall'
				? Number((r as OverallRow).quantity)
				: Number((r as PackingRow).quantity);
			map[r.uom_code] = (map[r.uom_code] || 0) + qty;
		}
		return Object.entries(map);
	}, [activeSection, overallRows, packingRows, unpackedRows]);

	return (
		<ReportShell
			icon="lucide:package"
			title="Packing Stock Report"
			subtitle="Overall stock, in-boxes and available quantities"
			kpis={[
				{ label: 'Overall Rows', value: overallRows.length },
				{ label: 'In Boxes Rows', value: packingRows.length },
				{ label: 'Available Rows', value: unpackedRows.length }
			]}
			filters={
				<>
					<FormControl size="small" sx={{ minWidth: 180 }}>
						<InputLabel>Warehouse</InputLabel>
						<Select label="Warehouse" value={warehouse}
							onChange={(e) => setWarehouse(e.target.value)}>
							<MenuItem value="">All Warehouses</MenuItem>
							{warehouses?.map((w) => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
						</Select>
					</FormControl>
					<Tabs value={activeSection} onChange={(_, v) => setActiveSection(v)}>
						<Tab value="overall" label={`Overall (${overallRows.length})`} />
						<Tab value="packing" label={`In Boxes (${packingRows.length})`} />
						<Tab value="unpacked" label={`Available (${unpackedRows.length})`} />
					</Tabs>
				</>
			}
		>
			{isLoading && <LinearProgress sx={{ mb: 1 }} />}
			{uomTotals.length > 0 && (
				<Paper variant="outlined" sx={{ p: 1.5, mb: 2, bgcolor: 'grey.50' }}>
					<Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.5}>
						UOM Wise Total
					</Typography>
					<Stack direction="row" spacing={3} flexWrap="wrap">
						{uomTotals.map(([uom, total]) => (
							<Box key={uom} sx={{ textAlign: 'center', minWidth: 64 }}>
								<Typography variant="body2" fontWeight={700}>
									{total.toLocaleString('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
								</Typography>
								<Typography variant="caption" color="primary.main" fontWeight={600}>{uom}</Typography>
							</Box>
						))}
					</Stack>
				</Paper>
			)}
			{activeSection === 'overall'  && <InventoryDataTable data={overallRows}  rowCount={overallRows.length}  columns={overallColumns  as MRT_ColumnDef<object>[]} />}
			{activeSection === 'packing'  && <InventoryDataTable data={packingRows}  rowCount={packingRows.length}  columns={packingColumns  as MRT_ColumnDef<object>[]} />}
			{activeSection === 'unpacked' && <InventoryDataTable data={unpackedRows} rowCount={unpackedRows.length} columns={unpackedColumns as MRT_ColumnDef<object>[]} />}
		</ReportShell>
	);
}