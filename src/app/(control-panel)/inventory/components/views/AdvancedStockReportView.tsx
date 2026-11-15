// inventory/components/views/AdvancedStockReportView.tsx
import { useState, useCallback, useMemo, useEffect } from 'react';
import {
	Autocomplete, Box, Card, CardContent, Chip, Collapse, Divider, Grid,
	IconButton, InputAdornment, MenuItem, Paper, Skeleton,
	Stack, Table, TableBody, TableCell, TableContainer,
	TableFooter, TableHead, TablePagination, TableRow, TextField, Tooltip,
	Typography
} from '@mui/material';
import {
	Assignment as AssignmentIcon,
	CloudDownload as DownloadIcon,
	ExpandLess, ExpandMore,
	FilterList as FilterIcon,
	Inventory2 as InventoryIcon,
	Print as PrintIcon,
	Refresh as RefreshIcon,
	Search as SearchIcon,
	Warning as WarningIcon
} from '@mui/icons-material';
import { useAdvancedStockReport, useWarehousesMinimal, useDepartmentsMinimal } from '../../api/hooks/useInventory';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useCategories } from '@/app/(control-panel)/products/api/hooks/useCategories';
import { useProductTypes } from '@/app/(control-panel)/products/api/hooks/useProductTypes';
import type { AdvancedStockItem, AdvancedStockFilters } from '../../api/types';
import { ReportShell, ReportSkeletonRows, reportsAccent, type ReportKpi } from './reports/shared';

// ─── Item type labels ─────────────────────────────────────────
const ITEM_TYPE_LABELS: Record<string, string> = {
	raw: 'Raw', semi: 'Semi', finished: 'Finished', packing: 'Packing', waste: 'Waste'
};
const ITEM_TYPE_COLORS: Record<string, 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info'> = {
	raw: 'primary', semi: 'info', finished: 'success', packing: 'warning', waste: 'error'
};

// ─── Aging bucket helpers ─────────────────────────────────────
const BUCKET_LABELS: Record<string, string> = {
	'0_30': '0–30 days',
	'31_60': '31–60 days',
	'61_90': '61–90 days',
	'90_plus': '90+ days'
};
const BUCKET_COLORS: Record<string, 'success' | 'info' | 'warning' | 'error'> = {
	'0_30': 'success',
	'31_60': 'info',
	'61_90': 'warning',
	'90_plus': 'error'
};

function AgingChip({ bucket }: { bucket: string | null }) {
	if (!bucket) return <Typography variant="caption" color="text.secondary">—</Typography>;
	return (
		<Chip
			label={BUCKET_LABELS[bucket] ?? bucket}
			color={BUCKET_COLORS[bucket] ?? 'default'}
			size="small"
			variant="outlined"
		/>
	);
}

const fmt3 = (v: string | number | null | undefined) =>
	v == null ? '0.000' : Number(v).toLocaleString('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const fmt2 = (v: string | number | null | undefined) =>
	v == null ? '0.00' : Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ─── Filter panel (unchanged body) ────────────────────────────
function FilterPanel({
	filters, onChange
}: {
	filters: AdvancedStockFilters;
	onChange: (f: AdvancedStockFilters) => void;
}) {
	const { data: warehouses = [] } = useWarehousesMinimal();
	const warehouseId = filters.warehouse ? Number(filters.warehouse) : undefined;
	const { data: departments = [] } = useDepartmentsMinimal(warehouseId);
	const { data: allProducts = [] } = useProducts();
	const { data: categories = [] } = useCategories();
	const { data: productTypes = [] } = useProductTypes();

	const filteredProducts = useMemo(() =>
		allProducts.filter(p => {
			if (filters.product_type && p.product_type !== filters.product_type) return false;
			if (filters.category && String(p.category) !== filters.category) return false;
			return true;
		}), [allProducts, filters.product_type, filters.category]);

	const set = (key: keyof AdvancedStockFilters) =>
		(e: React.ChangeEvent<HTMLInputElement>) =>
			onChange({ ...filters, [key]: e.target.value || undefined });

	return (
		<Grid container spacing={2} alignItems="flex-end">
			<Grid size={{ xs: 12, sm: 6, md: 3 }}>
				<Autocomplete
					fullWidth size="small"
					options={productTypes}
					getOptionLabel={(t) => t.label}
					value={productTypes.find(t => t.value === filters.product_type) ?? null}
					onChange={(_, t) => onChange({ ...filters, product_type: t?.value || undefined, product: undefined })}
					renderInput={(params) => <TextField {...params} label="Item Type" />}
				/>
			</Grid>
			<Grid size={{ xs: 12, sm: 6, md: 3 }}>
				<Autocomplete
					fullWidth size="small"
					options={categories}
					getOptionLabel={(c) => c.name}
					value={categories.find(c => String(c.id) === filters.category) ?? null}
					onChange={(_, c) => onChange({ ...filters, category: c ? String(c.id) : undefined, product: undefined })}
					renderInput={(params) => <TextField {...params} label="Category" />}
				/>
			</Grid>
			<Grid size={{ xs: 12, sm: 6, md: 3 }}>
				<Autocomplete
					fullWidth size="small"
					options={filteredProducts}
					getOptionLabel={(p) => `[${p.id}] ${p.product_code} – ${p.name}`}
					value={filteredProducts.find(p => String(p.id) === filters.product)
						?? (allProducts.find(p => String(p.id) === filters.product) ?? null)}
					onChange={(_, p) => onChange({ ...filters, product: p ? String(p.id) : undefined })}
					renderInput={(params) => <TextField {...params} label="Item" />}
				/>
			</Grid>
			<Grid size={{ xs: 12, sm: 6, md: 3 }}>
				<TextField
					select fullWidth size="small" label="Warehouse"
					value={filters.warehouse ?? ''}
					onChange={e => onChange({ ...filters, warehouse: e.target.value || undefined, department: undefined })}
				>
					<MenuItem value="">All Warehouses</MenuItem>
					{warehouses.map(w => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
				</TextField>
			</Grid>
			<Grid size={{ xs: 12, sm: 6, md: 3 }}>
				<TextField
					select fullWidth size="small" label="Department"
					value={filters.department ?? ''}
					onChange={set('department')}
				>
					<MenuItem value="">All Departments</MenuItem>
					{departments.map(d => <MenuItem key={d.id} value={String(d.id)}>{d.name}</MenuItem>)}
				</TextField>
			</Grid>
			<Grid size={{ xs: 12, sm: 6, md: 2 }}>
				<TextField
					fullWidth size="small" label="Date From" type="date"
					value={filters.date_from ?? ''}
					onChange={set('date_from')}
					InputLabelProps={{ shrink: true }}
				/>
			</Grid>
			<Grid size={{ xs: 12, sm: 6, md: 2 }}>
				<TextField
					fullWidth size="small" label="Date To" type="date"
					value={filters.date_to ?? ''}
					onChange={set('date_to')}
					InputLabelProps={{ shrink: true }}
				/>
			</Grid>
			<Grid size={{ xs: 6, sm: 3, md: 1 }}>
				<TextField
					fullWidth size="small" label="Age ≥" type="number"
					placeholder="days"
					value={filters.age_above ?? ''}
					onChange={set('age_above')}
				/>
			</Grid>
			<Grid size={{ xs: 6, sm: 3, md: 1 }}>
				<TextField
					fullWidth size="small" label="Age ≤" type="number"
					placeholder="days"
					value={filters.age_below ?? ''}
					onChange={set('age_below')}
				/>
			</Grid>
			<Grid size={{ xs: 6, sm: 3, md: 2 }}>
				<TextField
					select fullWidth size="small" label="Stock Filter"
					value={filters.stock_gt_zero ?? '0'}
					onChange={e => onChange({ ...filters, stock_gt_zero: e.target.value as '0' | '1' })}
				>
					<MenuItem value="0">All (incl. zero)</MenuItem>
					<MenuItem value="1">In-stock only</MenuItem>
				</TextField>
			</Grid>
		</Grid>
	);
}

// ─── Main view ────────────────────────────────────────────────
export default function AdvancedStockReportView() {
	const [filters, setFilters] = useState<AdvancedStockFilters>({ stock_gt_zero: '1' });
	const [search, setSearch] = useState('');
	const [debouncedSearch, setDebouncedSearch] = useState('');
	const [showFilters, setShowFilters] = useState(true);
	const [expandAll, setExpandAll] = useState(false);
	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(25);
	const [baseFilters, setBaseFilters] = useState<Record<string, string> | undefined>(undefined);

	useEffect(() => {
		const t = setTimeout(() => {
			setDebouncedSearch(search);
			setPage(0);
		}, 350);
		return () => clearTimeout(t);
	}, [search]);

	const queryParams = useMemo(() => {
		if (!baseFilters) return undefined;
		const p: Record<string, string> = {
			...baseFilters,
			page: String(page + 1),
			page_size: String(pageSize)
		};
		if (debouncedSearch) p.search = debouncedSearch;
		return p;
	}, [baseFilters, page, pageSize, debouncedSearch]);

	const { data, isFetching, isError } = useAdvancedStockReport(queryParams, !!queryParams);

	const handleRun = useCallback(() => {
		const params: Record<string, string> = {};
		(Object.entries(filters) as [string, string | undefined][]).forEach(([k, v]) => {
			if (v !== undefined && v !== '') params[k] = v;
		});
		setPage(0);
		setBaseFilters(params);
	}, [filters]);

	const items = data?.items ?? [];

	const agingCounts = items.reduce<Record<string, number>>((acc, item) => {
		if (item.aging_bucket) acc[item.aging_bucket] = (acc[item.aging_bucket] ?? 0) + 1;
		return acc;
	}, {});

	const handleExport = (fmt: 'excel' | 'csv') => {
		const params: Record<string, string> = {};
		if (baseFilters) Object.assign(params, baseFilters);
		if (debouncedSearch) params.search = debouncedSearch;
		const url = `/api/inventory/reports/advanced-stock/export/?${new URLSearchParams({ ...params, format: fmt })}`;
		window.open(url, '_blank');
	};

	const kpis: ReportKpi[] | undefined = data ? [
		{ label: 'Total Items', value: data.count ?? data.total_items, icon: 'lucide:package', color: reportsAccent.solid, tint: reportsAccent.tint },
		{ label: 'Grand Total Qty', value: fmt3(data.grand_total_qty), icon: 'lucide:boxes', color: reportsAccent.solid, tint: reportsAccent.tint },
		{ label: 'Grand Total Value', value: `₹ ${fmt2(data.grand_total_value)}`, icon: 'lucide:indian-rupee', color: reportsAccent.solid, tint: reportsAccent.tint }
	] : undefined;

	return (
		<ReportShell
			icon="lucide:clipboard-list"
			title="Advanced Stock Report"
			subtitle="Item × Department stock with aging and value totals"
			kpis={kpis}
			actions={
				<Stack direction="row" spacing={1}>
					<Tooltip title="Toggle filters">
						<IconButton onClick={() => setShowFilters(s => !s)} size="small">
							<FilterIcon />
						</IconButton>
					</Tooltip>
					<Tooltip title="Export Excel">
						<IconButton onClick={() => handleExport('excel')} size="small" disabled={!data}>
							<DownloadIcon />
						</IconButton>
					</Tooltip>
					<Tooltip title="Export CSV">
						<IconButton onClick={() => handleExport('csv')} size="small" disabled={!data}>
							<AssignmentIcon />
						</IconButton>
					</Tooltip>
					<Tooltip title="Print">
						<IconButton onClick={() => window.print()} size="small" disabled={!data}>
							<PrintIcon />
						</IconButton>
					</Tooltip>
				</Stack>
			}
			filters={
				<Box sx={{ width: '100%' }}>
					<Collapse in={showFilters}>
						<Box sx={{ mb: 1 }}>
							<FilterPanel filters={filters} onChange={setFilters} />
						</Box>
					</Collapse>
					<Stack direction="row" spacing={1} justifyContent="flex-end">
						<Tooltip title="Clear filters">
							<IconButton size="small" onClick={() => {
								setFilters({ stock_gt_zero: '1' });
								setBaseFilters(undefined);
								setPage(0);
							}}>
								<RefreshIcon fontSize="small" />
							</IconButton>
						</Tooltip>
						<Chip
							label={isFetching ? 'Loading…' : 'Run Report'}
							color="primary"
							clickable
							onClick={handleRun}
							icon={<SearchIcon />}
							disabled={isFetching}
						/>
					</Stack>
				</Box>
			}
		>
			{isFetching && <ReportSkeletonRows rows={5} />}

			{isError && !isFetching && (
				<Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
					<WarningIcon color="error" sx={{ fontSize: 40, mb: 1 }} />
					<Typography color="error">Failed to load report. Please try again.</Typography>
				</Paper>
			)}

			{!isFetching && !isError && !data && (
				<Paper variant="outlined" sx={{ p: 6, textAlign: 'center', borderRadius: 3 }}>
					<InventoryIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1 }} />
					<Typography color="text.secondary">
						Set filters and click <strong>Run Report</strong> to load stock data.
					</Typography>
				</Paper>
			)}

			{data && !isFetching && (
				<Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
					<Stack direction="row" spacing={1} p={1.5} alignItems="center">
						<TextField
							size="small"
							placeholder="Search item name / code…"
							value={search}
							onChange={e => setSearch(e.target.value)}
							InputProps={{
								startAdornment: (
									<InputAdornment position="start">
										<SearchIcon fontSize="small" />
									</InputAdornment>
								)
							}}
							sx={{ width: 280 }}
						/>
						<Box flex={1} />
						<Typography variant="caption" color="text.secondary">
							{(data.count ?? data.total_items).toLocaleString()} item{(data.count ?? data.total_items) !== 1 ? 's' : ''}
						</Typography>
						<Chip
							label={expandAll ? 'Collapse All' : 'Expand All'}
							size="small"
							variant="outlined"
							clickable
							onClick={() => setExpandAll(e => !e)}
						/>
					</Stack>
					<Divider />

					<TableContainer sx={{ maxHeight: { xs: '70vh', md: 'calc(100vh - 360px)' }, overflowX: 'auto', overflowY: 'auto', overscrollBehavior: 'contain' }}>
						<Table size="small" stickyHeader>
							<TableHead>
								<TableRow sx={{ '& th': { fontWeight: 700, bgcolor: 'background.paper' } }}>
									<TableCell sx={{ minWidth: 260 }}>Item</TableCell>
									<TableCell sx={{ minWidth: 120 }}>Location</TableCell>
									<TableCell align="right" sx={{ minWidth: 100 }}>Qty</TableCell>
									<TableCell align="right" sx={{ minWidth: 110 }}>Avg Price</TableCell>
									<TableCell align="right" sx={{ minWidth: 120 }}>Value (₹)</TableCell>
									<TableCell sx={{ minWidth: 120 }}>Oldest GRN</TableCell>
									<TableCell align="right" sx={{ minWidth: 80 }}>Age (days)</TableCell>
									<TableCell sx={{ minWidth: 130 }}>Aging</TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{items.length === 0 ? (
									<TableRow>
										<TableCell colSpan={8} align="center" sx={{ py: 4 }}>
											<Typography color="text.secondary">No items found.</Typography>
										</TableCell>
									</TableRow>
								) : (
									items.map(item => (
										<ExpandableItemRow key={item.item_id} item={item} forceOpen={expandAll} />
									))
								)}
							</TableBody>
							<TableFooter>
								<TableRow sx={{ '& td': { fontWeight: 700, bgcolor: 'action.hover' } }}>
									<TableCell colSpan={2}>Grand Total (all pages)</TableCell>
									<TableCell align="right">{fmt3(data.grand_total_qty)}</TableCell>
									<TableCell />
									<TableCell align="right">₹ {fmt2(data.grand_total_value)}</TableCell>
									<TableCell colSpan={3} />
								</TableRow>
							</TableFooter>
						</Table>
					</TableContainer>
					<TablePagination
						component="div"
						count={data.count ?? data.total_items}
						page={page}
						onPageChange={(_, newPage) => setPage(newPage)}
						rowsPerPage={pageSize}
						onRowsPerPageChange={(e) => {
							setPageSize(Number(e.target.value));
							setPage(0);
						}}
						rowsPerPageOptions={[10, 25, 50, 100]}
					/>
				</Paper>
			)}

			{data && !isFetching && Object.keys(agingCounts).length > 0 && (
				<Card variant="outlined" sx={{ mt: 2, borderRadius: 3 }}>
					<CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
						<Typography variant="caption" color="text.secondary" display="block" mb={0.75}>
							Aging Breakdown (displayed items)
						</Typography>
						<Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
							{Object.entries(BUCKET_LABELS).map(([key, label]) => (
								<Chip
									key={key}
									label={`${label.split(' ')[0]}: ${agingCounts[key] ?? 0}`}
									color={BUCKET_COLORS[key]}
									size="small"
									variant="filled"
								/>
							))}
						</Stack>
					</CardContent>
				</Card>
			)}
		</ReportShell>
	);
}

// ─── Expandable item row (unchanged) ─────────────────────────
function ExpandableItemRow({ item, forceOpen }: { item: AdvancedStockItem; forceOpen: boolean }) {
	const [localOpen, setLocalOpen] = useState(false);
	const open = forceOpen || localOpen;

	return (
		<>
			<TableRow
				hover
				sx={{ cursor: 'pointer', '& td': { fontWeight: 600, py: 0.75 } }}
				onClick={() => setLocalOpen(o => !o)}
			>
				<TableCell>
					<Stack direction="row" spacing={1} alignItems="center">
						<IconButton size="small" onClick={e => { e.stopPropagation(); setLocalOpen(o => !o); }}>
							{open ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />}
						</IconButton>
						<Box>
							<Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap">
								<Typography variant="body2" fontWeight={600} lineHeight={1.4}>{item.item_name}</Typography>
								{item.item_type && (
									<Chip
										label={ITEM_TYPE_LABELS[item.item_type] ?? item.item_type}
										color={ITEM_TYPE_COLORS[item.item_type] ?? 'default'}
										size="small"
										variant="outlined"
										sx={{ height: 18, fontSize: '0.65rem', fontWeight: 600 }}
									/>
								)}
							</Stack>
							<Typography variant="caption" color="text.secondary" component="div">
								{item.item_code} · {item.uom_code}
								{item.category ? ` · ${item.category}` : ''}
							</Typography>
						</Box>
					</Stack>
				</TableCell>
				<TableCell>
					<Typography variant="caption" color="text.secondary">
						{item.departments.length} location{item.departments.length !== 1 ? 's' : ''}
					</Typography>
				</TableCell>
				<TableCell align="right">
					<Typography variant="body2" fontWeight={700}>{fmt3(item.total_qty)} {item.uom_code}</Typography>
				</TableCell>
				<TableCell align="right">
					<Typography variant="caption" color="text.secondary">—</Typography>
				</TableCell>
				<TableCell align="right">
					<Typography variant="body2" fontWeight={700}>₹ {fmt2(item.total_value)}</Typography>
				</TableCell>
				<TableCell>
					<Typography variant="caption">{item.oldest_entry_date ?? '—'}</Typography>
				</TableCell>
				<TableCell align="right">
					<Typography variant="caption">{item.age_days ?? '—'}</Typography>
				</TableCell>
				<TableCell><AgingChip bucket={item.aging_bucket} /></TableCell>
			</TableRow>

			{open && item.departments.map((d, i) => (
				<TableRow
					key={`${item.item_id}-${i}`}
					sx={{
						bgcolor: d.location_type === 'warehouse' ? 'grey.50' : 'background.paper',
						'& td': { fontSize: '0.78rem', py: 0.5, color: 'text.secondary' }
					}}
				>
					<TableCell sx={{ pl: 7 }}>
						<Stack direction="row" spacing={0.5} alignItems="center">
							<Chip
								label={d.location_type === 'department' ? 'Dept' : 'WH'}
								size="small"
								color={d.location_type === 'department' ? 'primary' : 'default'}
								variant="outlined"
								sx={{ height: 18, fontSize: '0.65rem' }}
							/>
							<Typography variant="caption">{d.dept_name ?? '—'}</Typography>
						</Stack>
					</TableCell>
					<TableCell>
						<Typography variant="caption">{d.warehouse_name ?? '—'}</Typography>
					</TableCell>
					<TableCell align="right">{fmt3(d.qty)} {item.uom_code}</TableCell>
					<TableCell align="right">{d.avg_price ? fmt2(d.avg_price) : '—'}</TableCell>
					<TableCell align="right">{fmt2(d.value)}</TableCell>
					<TableCell>{d.oldest_entry_date ?? '—'}</TableCell>
					<TableCell align="right">{d.age_days ?? '—'}</TableCell>
					<TableCell><AgingChip bucket={d.aging_bucket} /></TableCell>
				</TableRow>
			))}
		</>
	);
}