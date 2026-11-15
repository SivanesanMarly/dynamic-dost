// Inventory browse + selection dialog for Pre-Delivery form.
// Fetches available warehouse/department stock with permission filtering,
// supports checkbox-based multi-select, and fires onAddItems with the chosen rows.

import { useState, useCallback } from 'react';
import {
	Alert,
	Autocomplete,
	Box,
	Button,
	Checkbox,
	Chip,
	CircularProgress,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Divider,
	IconButton,
	InputAdornment,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableRow,
	TextField,
	Typography,
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/utils/api';
import { useWarehousesMinimal, useDepartmentsMinimal } from 'src/app/(control-panel)/inventory/api/hooks/useInventory';

// ── Types ─────────────────────────────────────────────────────────────────────

interface InventoryBrowseItem {
	stock_id: number;
	source: 'warehouse' | 'department';
	product: number;
	product_name: string;
	product_code: string;
	category: number | null;
	category_name: string | null;
	warehouse: number;
	warehouse_name: string;
	department: number | null;
	department_name: string | null;
	available: string;
	uom: number;
	uom_code: string;
}

interface InventoryPage {
	count: number;
	results: InventoryBrowseItem[];
}

interface ProductCategory {
	id: number;
	name: string;
}

export interface SelectedInventoryItem {
	product: number;
	product_name: string;
	product_code: string;
	uom: number;
	uom_code: string;
	warehouse: number;
	warehouse_name: string;
	department: number | null;
	department_name: string | null;
	available: string;
}

interface Props {
	open: boolean;
	onClose: () => void;
	onAddItems: (items: SelectedInventoryItem[]) => void;
	// Pass existing product+uom pairs to highlight duplicates
	existingKeys?: Set<string>;
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function InventorySelectionDialog({ open, onClose, onAddItems, existingKeys }: Props) {
	const [search, setSearch]           = useState('');
	const [warehouseId, setWarehouseId] = useState<number | null>(null);
	const [departmentId, setDepartmentId] = useState<number | null>(null);
	const [categoryId, setCategoryId]   = useState<number | null>(null);
	const [page, setPage]               = useState(1);
	const PAGE_SIZE                     = 20;

	const [selected, setSelected] = useState<Map<string, InventoryBrowseItem>>(new Map());

	const { data: warehouses }  = useWarehousesMinimal();
	const { data: departments } = useDepartmentsMinimal(warehouseId ?? undefined);

	const { data: categories } = useQuery<{ results: ProductCategory[] }>({
		queryKey: ['product-categories', 'minimal'],
		queryFn: () => api.get('products/categories/?page_size=1000').json(),
		staleTime: 5 * 60 * 1000,
	});

	const params = new URLSearchParams({ page_size: String(PAGE_SIZE), page: String(page) });
	if (search)       params.set('search', search);
	if (warehouseId)  params.set('warehouse', String(warehouseId));
	if (departmentId) params.set('department', String(departmentId));
	if (categoryId)   params.set('category', String(categoryId));

	const { data, isLoading } = useQuery<InventoryPage>({
		queryKey: ['delivery', 'inventory-browse', search, warehouseId, departmentId, categoryId, page],
		queryFn: () => api.get(`delivery/inventory-browse/?${params}`).json(),
		enabled: open,
		staleTime: 30_000,
	});

	const results    = data?.results ?? [];
	const totalCount = data?.count ?? 0;
	const totalPages = Math.ceil(totalCount / PAGE_SIZE);

	function rowKey(item: InventoryBrowseItem) {
		return `${item.product}-${item.uom}-${item.warehouse}-${item.department ?? 0}`;
	}

	function isDuplicate(item: InventoryBrowseItem) {
		// A duplicate means same product+uom is already in the DC items
		return existingKeys?.has(`${item.product}-${item.uom}`) ?? false;
	}

	const toggleRow = useCallback((item: InventoryBrowseItem) => {
		const key = rowKey(item);
		setSelected(prev => {
			const next = new Map(prev);
			if (next.has(key)) {
				next.delete(key);
			} else {
				next.set(key, item);
			}
			return next;
		});
	}, []);

	function toggleAll() {
		const nonDups = results.filter(r => !isDuplicate(r));
		const allSelected = nonDups.every(r => selected.has(rowKey(r)));
		if (allSelected) {
			setSelected(prev => {
				const next = new Map(prev);
				nonDups.forEach(r => next.delete(rowKey(r)));
				return next;
			});
		} else {
			setSelected(prev => {
				const next = new Map(prev);
				nonDups.forEach(r => next.set(rowKey(r), r));
				return next;
			});
		}
	}

	function handleAdd() {
		const items: SelectedInventoryItem[] = Array.from(selected.values()).map(s => ({
			product:         s.product,
			product_name:    s.product_name,
			product_code:    s.product_code,
			uom:             s.uom,
			uom_code:        s.uom_code,
			warehouse:       s.warehouse,
			warehouse_name:  s.warehouse_name,
			department:      s.department,
			department_name: s.department_name,
			available:       s.available,
		}));
		onAddItems(items);
		setSelected(new Map());
		onClose();
	}

	function handleClose() {
		setSelected(new Map());
		onClose();
	}

	const nonDupCount    = results.filter(r => !isDuplicate(r)).length;
	const allPageChecked = nonDupCount > 0 && results.filter(r => !isDuplicate(r)).every(r => selected.has(rowKey(r)));
	const someChecked    = results.some(r => selected.has(rowKey(r)));

	return (
		<Dialog open={open} onClose={handleClose} maxWidth="lg" fullWidth scroll="paper">
			<DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
				<Typography variant="h6" fontWeight={700}>Select from Inventory</Typography>
				<IconButton size="small" onClick={handleClose}>
					<FuseSvgIcon size={18}>lucide:x</FuseSvgIcon>
				</IconButton>
			</DialogTitle>

			<Divider />

			{/* ── Filters ── */}
			<Box sx={{ px: 3, py: 1.5, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
				<TextField
					size="small"
					placeholder="Search product name or code…"
					value={search}
					onChange={e => { setSearch(e.target.value); setPage(1); }}
					sx={{ width: 260 }}
					InputProps={{
						startAdornment: (
							<InputAdornment position="start">
								<FuseSvgIcon size={16}>lucide:search</FuseSvgIcon>
							</InputAdornment>
						),
					}}
				/>

				<Autocomplete
					size="small"
					options={warehouses ?? []}
					getOptionLabel={(o: { id: number; name: string }) => o.name}
					value={(warehouses ?? []).find((w: { id: number }) => w.id === warehouseId) ?? null}
					onChange={(_, v) => { setWarehouseId(v?.id ?? null); setDepartmentId(null); setPage(1); }}
					sx={{ width: 180 }}
					renderInput={p => <TextField {...p} label="Warehouse" />}
				/>

				<Autocomplete
					size="small"
					options={departments ?? []}
					getOptionLabel={(o: { id: number; name: string }) => o.name}
					value={(departments ?? []).find((d: { id: number }) => d.id === departmentId) ?? null}
					onChange={(_, v) => { setDepartmentId(v?.id ?? null); setPage(1); }}
					disabled={!warehouseId}
					sx={{ width: 180 }}
					renderInput={p => <TextField {...p} label="Department" />}
				/>

				<Autocomplete
					size="small"
					options={categories?.results ?? []}
					getOptionLabel={(o: ProductCategory) => o.name}
					value={(categories?.results ?? []).find(c => c.id === categoryId) ?? null}
					onChange={(_, v) => { setCategoryId(v?.id ?? null); setPage(1); }}
					sx={{ width: 200 }}
					renderInput={p => <TextField {...p} label="Item Group" />}
				/>

				{selected.size > 0 && (
					<Chip
						label={`${selected.size} selected`}
						color="primary"
						size="small"
						onDelete={() => setSelected(new Map())}
					/>
				)}
			</Box>

			<Divider />

			<DialogContent sx={{ p: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
				{isLoading ? (
					<Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 6 }}>
						<CircularProgress />
					</Box>
				) : results.length === 0 ? (
					<Alert severity="info" sx={{ m: 3 }}>
						No available stock found matching your filters.
					</Alert>
				) : (
					<Box sx={{ overflowY: 'auto', flex: 1 }}>
						<Table size="small" stickyHeader>
							<TableHead>
								<TableRow>
									<TableCell padding="checkbox" sx={{ width: 48 }}>
										<Checkbox
											size="small"
											indeterminate={someChecked && !allPageChecked}
											checked={allPageChecked}
											onChange={toggleAll}
										/>
									</TableCell>
									<TableCell sx={{ fontWeight: 700, minWidth: 80 }}>Code</TableCell>
									<TableCell sx={{ fontWeight: 700, minWidth: 200 }}>Product Name</TableCell>
									<TableCell sx={{ fontWeight: 700, minWidth: 120 }}>Item Group</TableCell>
									<TableCell sx={{ fontWeight: 700, minWidth: 140 }}>Warehouse</TableCell>
									<TableCell sx={{ fontWeight: 700, minWidth: 120 }}>Department</TableCell>
									<TableCell sx={{ fontWeight: 700, width: 100 }} align="right">Available</TableCell>
									<TableCell sx={{ fontWeight: 700, width: 60 }}>UOM</TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{results.map(item => {
									const key      = rowKey(item);
									const checked  = selected.has(key);
									const dupAlert = isDuplicate(item);
									return (
										<TableRow
											key={key}
											hover={!dupAlert}
											selected={checked}
											onClick={() => !dupAlert && toggleRow(item)}
											sx={{
												cursor: dupAlert ? 'default' : 'pointer',
												opacity: dupAlert ? 0.5 : 1,
												'&.Mui-selected': { bgcolor: 'primary.50' },
											}}
										>
											<TableCell padding="checkbox">
												<Checkbox
													size="small"
													checked={checked}
													disabled={dupAlert}
													onClick={e => e.stopPropagation()}
													onChange={() => !dupAlert && toggleRow(item)}
												/>
											</TableCell>
											<TableCell>
												<Typography variant="caption" fontFamily="monospace" fontWeight={600}>
													{item.product_code}
												</Typography>
											</TableCell>
											<TableCell>
												<Typography variant="body2">{item.product_name}</Typography>
												{dupAlert && (
													<Typography variant="caption" color="warning.main">Already added</Typography>
												)}
											</TableCell>
											<TableCell>
												<Typography variant="caption" color="text.secondary">
													{item.category_name ?? '—'}
												</Typography>
											</TableCell>
											<TableCell>
												<Typography variant="body2">{item.warehouse_name}</Typography>
											</TableCell>
											<TableCell>
												<Typography variant="body2" color="text.secondary">
													{item.department_name ?? '—'}
												</Typography>
											</TableCell>
											<TableCell align="right">
												<Typography
													variant="body2"
													fontWeight={700}
													fontFamily="monospace"
													color={Number(item.available) > 0 ? 'success.main' : 'error.main'}
												>
													{Number(item.available).toFixed(3)}
												</Typography>
											</TableCell>
											<TableCell>
												<Typography variant="caption" color="text.secondary">
													{item.uom_code}
												</Typography>
											</TableCell>
										</TableRow>
									);
								})}
							</TableBody>
						</Table>
					</Box>
				)}
			</DialogContent>

			{/* ── Pagination ── */}
			{totalPages > 1 && (
				<Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 1, py: 1, borderTop: '1px solid', borderColor: 'divider' }}>
					<Button size="small" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
						<FuseSvgIcon size={16}>lucide:chevron-left</FuseSvgIcon>
					</Button>
					<Typography variant="caption">
						Page {page} of {totalPages} ({totalCount} items)
					</Typography>
					<Button size="small" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
						<FuseSvgIcon size={16}>lucide:chevron-right</FuseSvgIcon>
					</Button>
				</Box>
			)}

			<Divider />

			<DialogActions sx={{ px: 3, py: 1.5 }}>
				<Button onClick={handleClose} color="inherit">Cancel</Button>
				<Button
					variant="contained"
					disabled={selected.size === 0}
					onClick={handleAdd}
					startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
				>
					Add {selected.size > 0 ? `${selected.size} Item${selected.size !== 1 ? 's' : ''}` : 'to List'}
				</Button>
			</DialogActions>
		</Dialog>
	);
}
