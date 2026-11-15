'use client';

import { useState, useMemo } from 'react';
import {
	Alert,
	Autocomplete,
	Box,
	Button,
	Checkbox,
	CircularProgress,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Skeleton,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableRow,
	TextField,
	Tooltip,
	Typography,
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useNavigate } from 'react-router';
import { useSnackbar } from 'notistack';
import { useLowStockItems } from '@/app/(control-panel)/inventory/api/hooks/useInventory';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';
import { purchasesApi } from '@/app/(control-panel)/purchases/api/services/purchasesApi';
import { LowStockItem } from '@/app/(control-panel)/inventory/api/types';

type RowKey = string; // `${product}_${uom}`

const rowKey = (item: LowStockItem) => `${item.product}_${item.uom}`;

export default function LowStockPanel() {
	const navigate = useNavigate();
	const { enqueueSnackbar } = useSnackbar();

	const { data: items = [], isLoading } = useLowStockItems();
	const { data: suppliers = [] } = useSuppliers();

	// Per-row "to purchase" qty override (default = shortage)
	const [toPurchase, setToPurchase] = useState<Record<RowKey, string>>({});
	const getQty = (item: LowStockItem) =>
		toPurchase[rowKey(item)] ?? Number(item.shortage).toLocaleString(undefined, { maximumFractionDigits: 3 });

	// Selection
	const [selected, setSelected] = useState<Set<RowKey>>(new Set());
	const allSelected = items.length > 0 && selected.size === items.length;
	const toggleAll = () =>
		setSelected(allSelected ? new Set() : new Set(items.map(rowKey)));
	const toggle = (key: RowKey) =>
		setSelected((prev) => {
			const next = new Set(prev);
			next.has(key) ? next.delete(key) : next.add(key);
			return next;
		});

	// Create PO dialog
	const [poDialog, setPoDialog] = useState(false);
	const [supplierId, setSupplierId] = useState<number | null>(null);
	const [creating, setCreating] = useState(false);

	const selectedItems = useMemo(
		() => items.filter((i) => selected.has(rowKey(i))),
		[items, selected]
	);

	const handleCreatePO = async () => {
		if (!supplierId) return;
		setCreating(true);
		try {
			const po = await purchasesApi.createPurchaseOrder({
				supplier: supplierId,
				order_number: '',
				status: 'draft',
				items: selectedItems.map((item) => ({
					product: item.product,
					product_detail: {} as any,
					uom: item.uom,
					quantity: Number(toPurchase[rowKey(item)] ?? item.shortage),
					rate: 0,
				})),
			} as any);
			enqueueSnackbar('Purchase order created', { variant: 'success' });
			setPoDialog(false);
			setSelected(new Set());
			navigate(`/apps/purchases/orders/${po.id}`);
		} catch {
			enqueueSnackbar('Failed to create purchase order', { variant: 'error' });
		} finally {
			setCreating(false);
		}
	};

	if (isLoading) {
		return (
			<Box sx={{ p: 2 }}>
				<Skeleton width={200} height={24} />
				<Skeleton width="100%" height={48} sx={{ mt: 1 }} />
				<Skeleton width="100%" height={48} />
			</Box>
		);
	}

	return (
		<Box>
			{/* Header */}
			<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
					<FuseSvgIcon size={18} color="error">lucide:triangle-alert</FuseSvgIcon>
					<Typography variant="overline" fontWeight={700} color="text.secondary" letterSpacing={1}>
						Low Stock Items
					</Typography>
					{items.length > 0 && (
						<Box
							component="span"
							sx={{
								display: 'inline-flex',
								alignItems: 'center',
								justifyContent: 'center',
								width: 22,
								height: 22,
								borderRadius: '50%',
								bgcolor: 'error.main',
								color: 'white',
								fontSize: '0.7rem',
								fontWeight: 700,
							}}
						>
							{items.length}
						</Box>
					)}
				</Box>
				{selected.size > 0 && (
					<Button
						size="small"
						variant="contained"
						color="warning"
						startIcon={<FuseSvgIcon size={16}>lucide:shopping-cart</FuseSvgIcon>}
						onClick={() => setPoDialog(true)}
					>
						Create PO ({selected.size})
					</Button>
				)}
			</Box>

			{items.length === 0 ? (
				<Alert severity="success" sx={{ borderRadius: 2 }}>
					All items are above their minimum stock levels.
				</Alert>
			) : (
				<Table size="small" sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}>
					<TableHead>
						<TableRow sx={{ bgcolor: 'grey.100' }}>
							<TableCell padding="checkbox">
								<Checkbox
									size="small"
									checked={allSelected}
									indeterminate={selected.size > 0 && !allSelected}
									onChange={toggleAll}
								/>
							</TableCell>
							<TableCell>Item Name</TableCell>
							<TableCell align="right">Min Stock</TableCell>
							<TableCell align="right">Current Stock</TableCell>
							<TableCell align="right" sx={{ minWidth: 130 }}>
								<Tooltip title="Editable — adjust qty to order">
									<span>To Purchase</span>
								</Tooltip>
							</TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{items.map((item) => {
							const key = rowKey(item);
							const isChecked = selected.has(key);
							const shortage = Number(item.shortage);
							const currentQtyStr = toPurchase[key] ?? String(shortage);

							return (
								<TableRow
									key={key}
									hover
									selected={isChecked}
									sx={{ cursor: 'pointer' }}
									onClick={() => toggle(key)}
								>
									<TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
										<Checkbox
											size="small"
											checked={isChecked}
											onChange={() => toggle(key)}
										/>
									</TableCell>
									<TableCell>
										<Typography variant="body2" fontWeight={600}>{item.product_name}</Typography>
										<Typography variant="caption" color="text.secondary">{item.product_code}</Typography>
									</TableCell>
									<TableCell align="right">
										<Typography variant="body2">
											{Number(item.minimum_stock).toLocaleString(undefined, { maximumFractionDigits: 3 })} {item.uom_code}
										</Typography>
									</TableCell>
									<TableCell align="right">
										<Typography variant="body2" color="error.main" fontWeight={600}>
											{Number(item.current_stock).toLocaleString(undefined, { maximumFractionDigits: 3 })} {item.uom_code}
										</Typography>
									</TableCell>
									<TableCell align="right" onClick={(e) => e.stopPropagation()}>
										<TextField
											size="small"
											type="number"
											value={currentQtyStr}
											onChange={(e) =>
												setToPurchase((prev) => ({ ...prev, [key]: e.target.value }))
											}
											inputProps={{ min: 0, step: 0.001, style: { textAlign: 'right', width: 90 } }}
											variant="standard"
											InputProps={{
												endAdornment: (
													<Typography variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>
														{item.uom_code}
													</Typography>
												),
											}}
										/>
									</TableCell>
								</TableRow>
							);
						})}
					</TableBody>
				</Table>
			)}

			{/* Create PO dialog */}
			<Dialog open={poDialog} onClose={() => setPoDialog(false)} maxWidth="sm" fullWidth>
				<DialogTitle>Create Purchase Order</DialogTitle>
				<DialogContent sx={{ pt: 2, overflow: 'visible', minHeight: 220 }}>
					<Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
						{selectedItems.length} item{selectedItems.length !== 1 ? 's' : ''} selected. Choose a supplier to raise a draft PO.
					</Typography>
					<Autocomplete
						disablePortal
						options={suppliers}
						value={suppliers.find((s) => s.id === supplierId) ?? null}
						onChange={(_, val) => setSupplierId(val?.id ?? null)}
						getOptionLabel={(s) => `${s.name}${s.supplier_code ? ` (${s.supplier_code})` : ''}`}
						renderInput={(params) => <TextField {...params} label="Supplier *" fullWidth />}
					/>

					{selectedItems.length > 0 && (
						<Table size="small" sx={{ mt: 2 }}>
							<TableHead>
								<TableRow sx={{ bgcolor: 'grey.50' }}>
									<TableCell>Item</TableCell>
									<TableCell align="right">Qty to Order</TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{selectedItems.map((item) => (
									<TableRow key={rowKey(item)}>
										<TableCell>
											<Typography variant="body2">{item.product_name}</Typography>
										</TableCell>
										<TableCell align="right">
											<Typography variant="body2" fontWeight={600}>
												{Number(toPurchase[rowKey(item)] ?? item.shortage).toLocaleString(undefined, { maximumFractionDigits: 3 })} {item.uom_code}
											</Typography>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setPoDialog(false)}>Cancel</Button>
					<Button
						variant="contained"
						color="primary"
						disabled={!supplierId || creating}
						startIcon={creating ? <CircularProgress size={16} /> : <FuseSvgIcon size={16}>lucide:shopping-cart</FuseSvgIcon>}
						onClick={handleCreatePO}
					>
						Create Draft PO
					</Button>
				</DialogActions>
			</Dialog>
		</Box>
	);
}
