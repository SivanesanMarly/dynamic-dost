// FILE: frontend/src/app/(control-panel)/delivery/components/views/PreDeliveryFormView.tsx

import { useState, useCallback, useEffect } from 'react';
import {
	Alert,
	Autocomplete,
	Box,
	Button,
	Chip,
	CircularProgress,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Divider,
	FormControl,
	IconButton,
	InputAdornment,
	InputLabel,
	MenuItem,
	Paper,
	Select,
	Stack,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableRow,
	TextField,
	ToggleButton,
	ToggleButtonGroup,
	Tooltip,
	Typography,
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useNavigate, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSnackbar } from 'notistack';
import { api } from '@/utils/api';
import { useWarehousesMinimal } from 'src/app/(control-panel)/inventory/api/hooks/useInventory';
import type { PackingBox, CustomerDCItem } from '../../api/types';
import InventorySelectionDialog, { type SelectedInventoryItem } from '../dialogs/InventorySelectionDialog';

// ─── Error parser ─────────────────────────────────────────────────────────────

async function parseApiError(e: unknown): Promise<string> {
	if (e && typeof e === 'object' && 'response' in e) {
		try {
			const body = await (e as { response: Response }).response.json();
			if (body?.detail) return String(body.detail);
			const first = Object.values(body)[0];
			if (Array.isArray(first)) return String(first[0]);
			return JSON.stringify(body);
		} catch { /* fall through */ }
	}
	if (e instanceof Error) return e.message;
	return 'An unexpected error occurred.';
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface CustomerMinimal {
	id: number;
	name: string;
	customer_code: string;
}

interface CustomerAddress {
	id: number;
	name: string;
	city: string;
	address_line1: string;
}

interface ProductMinimal {
	id: number;
	name: string;
	product_code: string;
	product_type: string;
}

interface UOMMinimal {
	id: number;
	name: string;
	code: string;
}

interface WarehouseStock {
	product: number;
	quantity: string;
	uom_code: string;
}

interface CreditCheckResult {
	allowed: boolean;
	reason: string;
	credit_limit: string;
	outstanding: string;
	doc_amount: string;
	available_credit: string;
}

type StockMode = 'loose' | 'box';

let _keyCounter = 0;
const nextKey = () => ++_keyCounter;

interface LooseItem {
	_key: number;
	product: ProductMinimal | null;
	qty: string;
	uom: number | '';
	remarks: string;
}

type DCItem = CustomerDCItem & { _key: number; box_number?: string; product_name?: string; product_code?: string; uom_code?: string };

// ─── Component ───────────────────────────────────────────────────────────────

export default function PreDeliveryFormView() {
	const navigate = useNavigate();
	const { dcId } = useParams<{ dcId?: string }>();
	const editId = dcId ? Number(dcId) : null;
	const isEdit = !!editId;

	const { enqueueSnackbar } = useSnackbar();
	const queryClient = useQueryClient();

	// ── Form fields ──
	const [customer, setCustomer] = useState<CustomerMinimal | null>(null);
	const [deliveryAddress, setDeliveryAddress] = useState<number | ''>('');
	const [warehouse, setWarehouse] = useState<number | ''>('');
	const [dcDate, setDcDate] = useState(() => new Date().toISOString().split('T')[0]);
	const [remarks, setRemarks] = useState('');
	const [mode, setMode] = useState<StockMode>('loose');
	const [looseItems, setLooseItems] = useState<LooseItem[]>([{ _key: nextKey(), product: null, qty: '', uom: '', remarks: '' }]);
	const [boxItems, setBoxItems] = useState<DCItem[]>([]);
	const [error, setError] = useState('');
	const [savingPre, setSavingPre] = useState(false);
	const [savingDelivery, setSavingDelivery] = useState(false);
	const [isLocked, setIsLocked] = useState(false); // true when status is dispatched/delivered

	// Box picker state
	const [boxSearch, setBoxSearch] = useState('');
	const [boxPreviewOpen, setBoxPreviewOpen] = useState(false);
	const [boxPreviewItems, setBoxPreviewItems] = useState<DCItem[]>([]);

	// Inventory selection dialog
	const [inventoryDialogOpen, setInventoryDialogOpen] = useState(false);

	// Credit limit state
	const [creditCheck, setCreditCheck] = useState<CreditCheckResult | null>(null);
	const [checkingCredit, setCheckingCredit] = useState(false);

	// ── Reference data ──
	const { data: warehouses } = useWarehousesMinimal();

	const { data: customersData } = useQuery<{ results: CustomerMinimal[] }>({
		queryKey: ['customers', 'minimal'],
		queryFn: () => api.get('customers/customers/?page_size=10000').json(),
	});
	const customers = customersData?.results ?? [];

	const { data: customerAddresses } = useQuery<CustomerAddress[]>({
		queryKey: ['customer-addresses', customer?.id],
		queryFn: () => api.get(`customers/customers/${customer!.id}/addresses/`).json(),
		enabled: !!customer?.id,
	});

	const { data: productsData } = useQuery<{ results: ProductMinimal[] }>({
		queryKey: ['products', 'minimal'],
		queryFn: () => api.get('products/products/?page_size=10000').json(),
	});
	const products = productsData?.results ?? [];

	const { data: uomsData } = useQuery<{ results: UOMMinimal[] }>({
		queryKey: ['uoms', 'minimal'],
		queryFn: () => api.get('products/units-of-measure/?page_size=10000').json(),
	});
	const uoms = uomsData?.results ?? [];

	const { data: warehouseStock } = useQuery<WarehouseStock[]>({
		queryKey: ['inventory', 'warehouse-stock', warehouse],
		queryFn: () => api.get(`inventory/warehouses/${warehouse}/stock-summary/`).json(),
		enabled: !!warehouse,
	});

	const { data: availableBoxesData, isLoading: boxesLoading } = useQuery<{ results: PackingBox[] }>({
		queryKey: ['delivery', 'boxes', 'available', warehouse],
		queryFn: () => api.get(`delivery/packing-boxes/?page_size=500&status=open,packed,partial_dispatch&warehouse=${warehouse}`).json(),
		enabled: !!warehouse,
	});
	const availableBoxes = availableBoxesData?.results ?? [];

	// ── Load existing CDC for edit ──
	const { data: existingDC, isLoading: editLoading } = useQuery({
		queryKey: ['delivery', 'cdc', editId],
		queryFn: () => api.get(`delivery/customer-dc/${editId}/`).json<{
			dc_date: string;
			warehouse: number;
			customer: number;
			customer_name?: string;
			customer_code?: string;
			delivery_address: number | null;
			remarks: string;
			status: string;
			items: CustomerDCItem[];
		}>(),
		enabled: !!editId,
	});

	useEffect(() => {
		if (!existingDC) return;
		setDcDate(existingDC.dc_date);
		setWarehouse(existingDC.warehouse);
		setRemarks(existingDC.remarks ?? '');
		if (existingDC.delivery_address) setDeliveryAddress(existingDC.delivery_address);
		if (existingDC.customer) {
			setCustomer({
				id: existingDC.customer,
				name: existingDC.customer_name ?? '',
				customer_code: existingDC.customer_code ?? '',
			});
		}
		// Lock form for non-draft status
		if (existingDC.status && existingDC.status !== 'draft' && existingDC.status !== 'confirmed') {
			setIsLocked(true);
		}
		// Determine mode from items
		const hasPacking = existingDC.items.some(it => it.packing_box !== null);
		setMode(hasPacking ? 'box' : 'loose');

		if (hasPacking) {
			setBoxItems(existingDC.items.map(it => ({ ...it, _key: nextKey() } as DCItem)));
		} else {
			if (existingDC.items.length > 0) {
				setLooseItems(existingDC.items.map(it => ({
					_key: nextKey(),
					product: products.find(p => p.id === it.product) ?? { id: it.product, name: (it as any).product_name ?? '', product_code: (it as any).product_code ?? '', product_type: '' },
					qty: String(it.dc_quantity),
					uom: it.uom,
					remarks: it.remarks,
				})));
			}
		}
	// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [existingDC]);

	// ── Credit limit check ──
	async function checkCreditLimit(docAmount = 0) {
		if (!customer) return;
		setCheckingCredit(true);
		try {
			const result = await api.get(
				`delivery/credit-check/?customer=${customer.id}&amount=${docAmount}`
			).json<CreditCheckResult>();
			setCreditCheck(result);
		} catch {
			// Credit check failure doesn't block the form
		} finally {
			setCheckingCredit(false);
		}
	}

	// Estimate document total from loose items (qty × 1 as we don't have rate here)
	function estimateDocAmount() {
		if (mode === 'loose') {
			return looseItems.reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
		}
		return boxItems.reduce((sum, it) => sum + (Number(it.dc_quantity) || 0), 0);
	}

	// Re-check credit when customer changes or items change
	useEffect(() => {
		if (customer) {
			checkCreditLimit(estimateDocAmount());
		} else {
			setCreditCheck(null);
		}
	// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [customer?.id]);

	// ── Stock lookup helpers ──
	const getStock = useCallback((productId: number | undefined, uomCode?: string) => {
		if (!productId || !warehouseStock) return null;
		return warehouseStock.filter(s => s.product === productId && (!uomCode || s.uom_code === uomCode));
	}, [warehouseStock]);

	// ── Loose item handlers ──
	function addLooseItem() {
		setLooseItems(prev => [...prev, { _key: nextKey(), product: null, qty: '', uom: '', remarks: '' }]);
	}

	function removeLooseItem(key: number) {
		setLooseItems(prev => prev.filter(it => it._key !== key));
	}

	function updateLooseItem<K extends keyof LooseItem>(key: number, field: K, value: LooseItem[K]) {
		setLooseItems(prev => prev.map(it => it._key === key ? { ...it, [field]: value } : it));
	}

	// ── Inventory selection dialog handler ──
	function handleAddFromInventory(items: SelectedInventoryItem[]) {
		// Build the existing product+uom key set to prevent duplicates
		const existing = new Set(looseItems.map(it => `${it.product?.id}-${it.uom}`));
		const toAdd: LooseItem[] = [];
		for (const item of items) {
			const key = `${item.product}-${item.uom}`;
			if (!existing.has(key)) {
				toAdd.push({
					_key: nextKey(),
					product: {
						id: item.product,
						name: item.product_name,
						product_code: item.product_code,
						product_type: '',
					},
					qty: '',
					uom: item.uom,
					remarks: '',
				});
				existing.add(key);
			}
		}
		if (toAdd.length === 0) {
			enqueueSnackbar('All selected items are already in the list.', { variant: 'info' });
			return;
		}
		setLooseItems(prev => {
			// Replace the single empty row if it's the only one
			const hasOnlyEmpty = prev.length === 1 && !prev[0].product && !prev[0].qty;
			return hasOnlyEmpty ? toAdd : [...prev, ...toAdd];
		});
		enqueueSnackbar(`${toAdd.length} item${toAdd.length !== 1 ? 's' : ''} added to list.`, { variant: 'success' });
	}

	// Build the existing product+uom keys for duplicate detection in dialog
	const existingInventoryKeys = new Set(
		looseItems
			.filter(it => it.product && it.uom)
			.map(it => `${it.product!.id}-${it.uom}`)
	);

	// ── Box selection handlers ──
	function handleSelectBox(box: PackingBox) {
		const preview: DCItem[] = box.items.map(item => ({
			_key: nextKey(),
			packing_box: box.id,
			box_number: box.box_number,
			product: item.product,
			product_name: item.product_name,
			product_code: item.product_code,
			uom: item.uom,
			uom_code: item.uom_code,
			packed_quantity: item.quantity,
			dc_quantity: item.balance_qty ?? item.quantity,
			remarks: '',
		}));
		setBoxPreviewItems(preview);
		setBoxPreviewOpen(true);
	}

	function handleConfirmBoxPreview() {
		setBoxItems(prev => [...prev, ...boxPreviewItems]);
		setBoxPreviewItems([]);
		setBoxPreviewOpen(false);
	}

	function removeBoxGroup(boxId: number) {
		setBoxItems(prev => prev.filter(it => it.packing_box !== boxId));
	}

	function updateBoxItemDCQty(key: number, qty: string) {
		setBoxItems(prev => prev.map(it => it._key === key ? { ...it, dc_quantity: qty } : it));
	}

	function updatePreviewQty(key: number, qty: string) {
		setBoxPreviewItems(prev => prev.map(it => it._key === key ? { ...it, dc_quantity: qty } : it));
	}

	// ── Build payload ──
	function buildPayload() {
		const items = mode === 'loose'
			? looseItems
				.filter(it => it.product && it.qty && it.uom)
				.map(it => ({
					packing_box: null,
					product: it.product!.id,
					uom: Number(it.uom),
					packed_quantity: it.qty,
					dc_quantity: it.qty,
					remarks: it.remarks,
				}))
			: boxItems.map(it => ({
				packing_box: it.packing_box,
				product: it.product,
				uom: it.uom,
				packed_quantity: it.packed_quantity,
				dc_quantity: it.dc_quantity,
				remarks: it.remarks,
			}));

		return {
			dc_date: dcDate,
			warehouse: Number(warehouse),
			customer: customer!.id,
			delivery_address: deliveryAddress ? Number(deliveryAddress) : null,
			department: null,
			transport_name: '',
			lr_number: '',
			driver_name: '',
			mbl_number: '',
			remarks,
			items,
		};
	}

	function validateForm(): string | null {
		if (!customer) return 'Customer is required.';
		if (!warehouse) return 'Warehouse is required.';
		if (!dcDate) return 'DC Date is required.';
		if (mode === 'loose') {
			const valid = looseItems.filter(it => it.product && it.qty && it.uom);
			if (valid.length === 0) return 'Add at least one item with product, quantity and UOM.';
			const overStock = looseItems.some(it => {
				if (!it.product || !it.uom) return false;
				const selectedUOM = uoms.find(u => u.id === Number(it.uom));
				const stocks = getStock(it.product.id) ?? [];
				const matched = stocks.find(s => s.uom_code === selectedUOM?.code);
				return matched && Number(it.qty) > Number(matched.quantity);
			});
			if (overStock) return 'One or more items exceed available stock quantity.';
		} else {
			if (boxItems.length === 0) return 'Add at least one box.';
		}
		return null;
	}

	async function handleSaveAsPre() {
		const err = validateForm();
		if (err) { setError(err); return; }
		setError('');
		setSavingPre(true);
		try {
			const payload = buildPayload();
			if (isEdit) {
				await api.put(`delivery/customer-dc/${editId}/`, { json: payload }).json();
				enqueueSnackbar('Pre-Delivery updated.', { variant: 'success' });
			} else {
				await api.post('delivery/customer-dc/', { json: payload }).json();
				enqueueSnackbar('Pre-Delivery created.', { variant: 'success' });
			}
			queryClient.invalidateQueries({ queryKey: ['delivery', 'cdc'] });
			navigate('/apps/delivery/pre-delivery');
		} catch (e) {
			setError(await parseApiError(e));
		} finally {
			setSavingPre(false);
		}
	}

	async function handleSaveAsDelivery() {
		const err = validateForm();
		if (err) { setError(err); return; }
		// Re-check credit limit before dispatching
		if (creditCheck && !creditCheck.allowed) {
			setError(`Cannot save as Delivery: ${creditCheck.reason}`);
			return;
		}
		setError('');
		setSavingDelivery(true);
		try {
			const payload = buildPayload();
			if (isEdit) {
				await api.put(`delivery/customer-dc/${editId}/`, { json: payload }).json();
				await api.post(`delivery/customer-dc/${editId}/dispatch/`).json();
				enqueueSnackbar('Pre-Delivery saved and promoted to Delivery.', { variant: 'success' });
			} else {
				await api.post('delivery/customer-dc/save-as-delivery/', { json: payload }).json();
				enqueueSnackbar('Delivery created and dispatched.', { variant: 'success' });
			}
			queryClient.invalidateQueries({ queryKey: ['delivery', 'cdc'] });
			queryClient.invalidateQueries({ queryKey: ['inventory', 'warehouse-stock'] });
			navigate('/apps/delivery/pre-delivery?tab=delivery');
		} catch (e) {
			setError(await parseApiError(e));
		} finally {
			setSavingDelivery(false);
		}
	}

	// ── Box grouping for summary cards ──
	const boxGroups = boxItems.reduce<Map<number, DCItem[]>>((acc, item) => {
		const bid = item.packing_box ?? 0;
		if (!acc.has(bid)) acc.set(bid, []);
		acc.get(bid)!.push(item);
		return acc;
	}, new Map());

	const filteredBoxes = availableBoxes.filter(box => {
		const alreadyAdded = boxItems.some(it => it.packing_box === box.id);
		if (alreadyAdded) return false;
		const hasBalance = box.items.length === 0 || box.items.some(it => Number(it.balance_qty ?? it.quantity) > 0);
		if (!hasBalance) return false;
		if (!boxSearch) return true;
		const q = boxSearch.toLowerCase();
		return box.box_number.toLowerCase().includes(q) ||
			box.items.some(it =>
				(it.product_code ?? '').toLowerCase().includes(q) ||
				(it.product_name ?? '').toLowerCase().includes(q)
			);
	});

	if (isEdit && editLoading) {
		return (
			<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 6 }}>
				<CircularProgress />
			</Box>
		);
	}

	const saveAsDeliveryDisabled = savingPre || savingDelivery || (creditCheck !== null && !creditCheck.allowed);

	return (
		<Box sx={{ p: 3, maxWidth: 1400, mx: 'auto' }}>
			{/* Header */}
			<Stack direction="row" alignItems="center" justifyContent="space-between" mb={3}>
				<Stack direction="row" alignItems="center" spacing={1}>
					<IconButton onClick={() => navigate('/apps/delivery/pre-delivery')} size="small">
						<FuseSvgIcon size={20}>lucide:arrow-left</FuseSvgIcon>
					</IconButton>
					<Typography variant="h5" fontWeight={700}>
						{isEdit ? (isLocked ? 'View Delivery' : 'Edit Pre-Delivery') : 'New Pre-Delivery'}
					</Typography>
					{isLocked && (
						<Chip
							icon={<FuseSvgIcon size={14}>lucide:lock</FuseSvgIcon>}
							label="Locked – Dispatched"
							color="default"
							size="small"
						/>
					)}
				</Stack>
				{!isLocked && (
					<Stack direction="row" spacing={1.5}>
						<Button
							variant="outlined"
							onClick={handleSaveAsPre}
							disabled={savingPre || savingDelivery}
							startIcon={savingPre ? <CircularProgress size={16} /> : <FuseSvgIcon size={16}>lucide:save</FuseSvgIcon>}
						>
							{isEdit ? 'Save Changes' : 'Save As Pre-Delivery'}
						</Button>
						<Tooltip title={creditCheck && !creditCheck.allowed ? creditCheck.reason : ''}>
							<span>
								<Button
									variant="contained"
									color="primary"
									onClick={handleSaveAsDelivery}
									disabled={saveAsDeliveryDisabled}
									startIcon={savingDelivery
										? <CircularProgress size={16} />
										: checkingCredit
											? <CircularProgress size={16} />
											: <FuseSvgIcon size={16}>lucide:truck</FuseSvgIcon>}
								>
									Save As Delivery
								</Button>
							</span>
						</Tooltip>
					</Stack>
				)}
				{isLocked && (
					<Button
						variant="outlined"
						startIcon={<FuseSvgIcon size={16}>lucide:printer</FuseSvgIcon>}
						onClick={() => navigate(`/apps/delivery/pre-delivery/${editId}/print`)}
					>
						Print DC
					</Button>
				)}
			</Stack>

			{error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

			{/* Credit limit warning */}
			{creditCheck && !creditCheck.allowed && !isLocked && (
				<Alert severity="warning" sx={{ mb: 2 }}>
					<strong>Credit Limit Alert:</strong> {creditCheck.reason}
					<Box component="span" sx={{ ml: 2, fontSize: '0.8em', color: 'text.secondary' }}>
						(Limit: ₹{Number(creditCheck.credit_limit).toLocaleString('en-IN', { minimumFractionDigits: 2 })},
						Outstanding: ₹{Number(creditCheck.outstanding).toLocaleString('en-IN', { minimumFractionDigits: 2 })})
					</Box>
				</Alert>
			)}

			<Stack spacing={3}>
				{/* Header fields */}
				<Paper variant="outlined" sx={{ p: 2 }}>
					<Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} flexWrap="wrap">
						<Autocomplete<CustomerMinimal>
							options={customers}
							getOptionLabel={opt => `${opt.customer_code} – ${opt.name}`}
							value={customer}
							onChange={(_, val) => {
								setCustomer(val);
								setDeliveryAddress('');
								setCreditCheck(null);
								if (val) checkCreditLimit(estimateDocAmount());
							}}
							renderInput={params => <TextField {...params} label="Customer *" size="small" sx={{ minWidth: 260 }} />}
							isOptionEqualToValue={(a, b) => a.id === b.id}
							sx={{ minWidth: 260 }}
							disabled={isLocked}
						/>

						<FormControl size="small" sx={{ minWidth: 220 }}>
							<InputLabel>Delivery Address</InputLabel>
							<Select
								value={deliveryAddress}
								label="Delivery Address"
								onChange={e => setDeliveryAddress(Number(e.target.value) || '')}
								disabled={!customer || isLocked}
							>
								<MenuItem value="">None</MenuItem>
								{(customerAddresses ?? []).map(addr => (
									<MenuItem key={addr.id} value={addr.id}>
										{addr.name} – {addr.city}
									</MenuItem>
								))}
							</Select>
						</FormControl>

						<FormControl size="small" sx={{ minWidth: 200 }} required>
							<InputLabel>Warehouse *</InputLabel>
							<Select
								value={warehouse}
								label="Warehouse *"
								onChange={e => {
									setWarehouse(Number(e.target.value) || '');
									setBoxItems([]);
								}}
								disabled={isLocked}
							>
								{(warehouses ?? []).map((w: { id: number; name: string }) => (
									<MenuItem key={w.id} value={w.id}>{w.name}</MenuItem>
								))}
							</Select>
						</FormControl>

						<TextField
							label="DC Date *"
							type="date"
							size="small"
							value={dcDate}
							onChange={e => setDcDate(e.target.value)}
							InputLabelProps={{ shrink: true }}
							sx={{ minWidth: 160 }}
							disabled={isLocked}
						/>

						<TextField
							label="Remarks"
							size="small"
							value={remarks}
							onChange={e => setRemarks(e.target.value)}
							multiline
							maxRows={3}
							sx={{ flex: 1, minWidth: 200 }}
							disabled={isLocked}
						/>
					</Stack>
				</Paper>

				{/* ── LOCKED READ-ONLY VIEW ── */}
				{isLocked && (
					<Box>
						<Typography variant="subtitle1" fontWeight={600} mb={1.5}>
							Delivery Items (Read-Only)
						</Typography>
						<Paper variant="outlined" sx={{ overflow: 'hidden' }}>
							<Table size="small">
								<TableHead>
									<TableRow>
										<TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
										<TableCell sx={{ fontWeight: 700 }} align="right">DC Qty</TableCell>
										<TableCell sx={{ fontWeight: 700 }}>UOM</TableCell>
										<TableCell sx={{ fontWeight: 700 }}>Remarks</TableCell>
									</TableRow>
								</TableHead>
								<TableBody>
									{(existingDC?.items ?? []).map((it, idx) => (
										<TableRow key={idx}>
											<TableCell>
												<Typography variant="body2" fontWeight={600}>
													{(it as any).product_code} – {(it as any).product_name}
												</Typography>
											</TableCell>
											<TableCell align="right">
												<Typography variant="body2" fontFamily="monospace">
													{Number(it.dc_quantity).toFixed(3)}
												</Typography>
											</TableCell>
											<TableCell>
												<Typography variant="caption">{(it as any).uom_code}</Typography>
											</TableCell>
											<TableCell>
												<Typography variant="caption" color="text.secondary">{it.remarks}</Typography>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</Paper>
					</Box>
				)}

				{/* ── EDITABLE MODE ── */}
				{!isLocked && (
					<>
						{/* Stock Mode Toggle */}
						<Stack direction="row" alignItems="center" spacing={2}>
							<Typography variant="subtitle2" fontWeight={600} color="text.secondary">Item Mode:</Typography>
							<ToggleButtonGroup
								value={mode}
								exclusive
								onChange={(_, val) => { if (val) setMode(val); }}
								size="small"
							>
								<ToggleButton value="loose">
									<FuseSvgIcon size={16} className="mr-1">lucide:package</FuseSvgIcon>
									Loose Stock
								</ToggleButton>
								<ToggleButton value="box">
									<FuseSvgIcon size={16} className="mr-1">lucide:box</FuseSvgIcon>
									Box Stock
								</ToggleButton>
							</ToggleButtonGroup>
						</Stack>

						{/* ── LOOSE MODE ── */}
						{mode === 'loose' && (
							<Box>
								<Stack direction="row" alignItems="center" justifyContent="space-between" mb={1.5}>
									<Typography variant="subtitle1" fontWeight={600}>Items</Typography>
									<Button
										size="small"
										variant="outlined"
										startIcon={<FuseSvgIcon size={16}>lucide:list</FuseSvgIcon>}
										onClick={() => setInventoryDialogOpen(true)}
										disabled={!warehouse}
									>
										Select from Inventory
									</Button>
								</Stack>
								<Stack spacing={1.5}>
									{looseItems.map((item) => {
										const stockEntries = getStock(item.product?.id);
										const selectedUOM = uoms.find(u => u.id === Number(item.uom));
										const matchedStock = stockEntries?.find(s => s.uom_code === selectedUOM?.code);
										const available = matchedStock ? Number(matchedStock.quantity) : null;
										const requested = Number(item.qty) || 0;
										const overStock = available !== null && requested > available;

										return (
											<Paper key={item._key} variant="outlined" sx={{ p: 1.5 }}>
												<Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems="flex-start">
													<Autocomplete<ProductMinimal>
														options={products}
														getOptionLabel={opt => `${opt.product_code} – ${opt.name}`}
														value={item.product}
														onChange={(_, val) => updateLooseItem(item._key, 'product', val)}
														renderInput={params => (
															<TextField
																{...params}
																label="Product *"
																size="small"
																sx={{ minWidth: 280 }}
															/>
														)}
														isOptionEqualToValue={(a, b) => a.id === b.id}
														sx={{ minWidth: 280 }}
													/>

													{/* Stock chips */}
													{item.product && warehouseStock && (
														<Stack direction="row" spacing={0.5} flexWrap="wrap" alignItems="center" pt={0.5}>
															{(getStock(item.product.id) ?? []).length === 0 ? (
																<Chip label="No stock" size="small" color="error" variant="outlined" />
															) : (
																(getStock(item.product.id) ?? []).map(s => (
																	<Chip
																		key={s.uom_code}
																		label={`${Number(s.quantity).toFixed(2)} ${s.uom_code}`}
																		size="small"
																		color={overStock && s.uom_code === selectedUOM?.code ? 'error' : 'default'}
																		variant="outlined"
																	/>
																))
															)}
														</Stack>
													)}

													<TextField
														label="Qty *"
														size="small"
														type="number"
														value={item.qty}
														onChange={e => updateLooseItem(item._key, 'qty', e.target.value)}
														inputProps={{ min: 0.0001, step: '0.0001' }}
														error={overStock}
														helperText={overStock ? 'Exceeds stock' : undefined}
														sx={{ width: 120 }}
													/>

													<FormControl size="small" sx={{ minWidth: 120 }} required>
														<InputLabel>UOM *</InputLabel>
														<Select
															value={item.uom}
															label="UOM *"
															onChange={e => updateLooseItem(item._key, 'uom', Number(e.target.value) || '')}
														>
															{uoms.map(u => <MenuItem key={u.id} value={u.id}>{u.code}</MenuItem>)}
														</Select>
													</FormControl>

													<TextField
														label="Remarks"
														size="small"
														value={item.remarks}
														onChange={e => updateLooseItem(item._key, 'remarks', e.target.value)}
														sx={{ flex: 1, minWidth: 140 }}
													/>

													<IconButton
														size="small"
														color="error"
														onClick={() => removeLooseItem(item._key)}
														sx={{ mt: 0.5 }}
													>
														<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
													</IconButton>
												</Stack>
											</Paper>
										);
									})}
								</Stack>
								<Button
									startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
									onClick={addLooseItem}
									sx={{ mt: 1.5 }}
									variant="outlined"
									size="small"
								>
									Add Item
								</Button>
							</Box>
						)}

						{/* ── BOX MODE ── */}
						{mode === 'box' && (
							<Box>
								<Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
									<Typography variant="subtitle1" fontWeight={600}>Select Boxes</Typography>
									<TextField
										size="small"
										placeholder="Search box or product…"
										value={boxSearch}
										onChange={e => setBoxSearch(e.target.value)}
										sx={{ width: 260 }}
										InputProps={{
											startAdornment: (
												<InputAdornment position="start">
													<FuseSvgIcon size={16}>lucide:search</FuseSvgIcon>
												</InputAdornment>
											),
										}}
									/>
								</Stack>

								{/* Box picker table */}
								<Paper variant="outlined" sx={{ mb: 2, overflow: 'hidden' }}>
									{!warehouse ? (
										<Typography variant="body2" color="text.secondary" sx={{ p: 2, textAlign: 'center' }}>
											Select a warehouse to see available packing boxes.
										</Typography>
									) : boxesLoading ? (
										<Stack alignItems="center" py={3} spacing={1}>
											<CircularProgress size={24} />
											<Typography variant="caption" color="text.secondary">Loading boxes…</Typography>
										</Stack>
									) : filteredBoxes.length === 0 ? (
										<Typography variant="body2" color="text.secondary" sx={{ p: 2, textAlign: 'center' }}>
											{boxSearch ? 'No boxes match your search.' : 'No boxes with remaining balance available.'}
										</Typography>
									) : (
										<Box sx={{ maxHeight: 360, overflowY: 'auto' }}>
											<Table size="small" stickyHeader>
												<TableHead>
													<TableRow>
														<TableCell sx={{ fontWeight: 700, width: 140 }}>Box</TableCell>
														<TableCell sx={{ fontWeight: 700, width: 90 }}>Status</TableCell>
														<TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
														<TableCell sx={{ fontWeight: 700, width: 90 }} align="right">Packed</TableCell>
														<TableCell sx={{ fontWeight: 700, width: 90 }} align="right">Balance</TableCell>
														<TableCell sx={{ fontWeight: 700, width: 60 }} align="center">Add</TableCell>
													</TableRow>
												</TableHead>
												<TableBody>
													{filteredBoxes.map(box =>
														box.items.map((item, idx) => {
															const balance = Number(item.balance_qty ?? item.quantity);
															return (
																<TableRow key={`${box.id}-${idx}`} sx={{ bgcolor: idx % 2 === 1 ? 'action.hover' : undefined }}>
																	{idx === 0 && (
																		<TableCell rowSpan={box.items.length} sx={{ verticalAlign: 'top', pt: 1.5 }}>
																			<Typography variant="caption" fontWeight={700} fontFamily="monospace" display="block">
																				{box.box_number}
																			</Typography>
																			<Typography variant="caption" color="text.secondary">{box.warehouse_name}</Typography>
																		</TableCell>
																	)}
																	{idx === 0 && (
																		<TableCell rowSpan={box.items.length} sx={{ verticalAlign: 'top', pt: 1.5 }}>
																			<Chip label={box.status} size="small" color="default" />
																		</TableCell>
																	)}
																	<TableCell>
																		<Typography variant="caption" fontWeight={600} fontFamily="monospace">{item.product_code}</Typography>
																		<Typography variant="caption" color="text.secondary" display="block">{item.product_name}</Typography>
																	</TableCell>
																	<TableCell align="right">
																		<Typography variant="caption" fontFamily="monospace">
																			{Number(item.quantity).toFixed(3)} {item.uom_code}
																		</Typography>
																	</TableCell>
																	<TableCell align="right">
																		<Typography
																			variant="caption"
																			fontFamily="monospace"
																			fontWeight={700}
																			color={balance <= 0 ? 'text.disabled' : 'success.main'}
																		>
																			{balance.toFixed(3)}
																		</Typography>
																	</TableCell>
																	{idx === 0 && (
																		<TableCell rowSpan={box.items.length} align="center" sx={{ verticalAlign: 'top', pt: 1 }}>
																			<Tooltip title="Add box to DC">
																				<Button
																					size="small"
																					variant="contained"
																					color="secondary"
																					onClick={() => handleSelectBox(box)}
																				>
																					Add
																				</Button>
																			</Tooltip>
																		</TableCell>
																	)}
																</TableRow>
															);
														})
													)}
												</TableBody>
											</Table>
										</Box>
									)}
								</Paper>

								{/* Added boxes summary */}
								{boxGroups.size > 0 && (
									<>
										<Typography variant="subtitle2" fontWeight={600} color="text.secondary" mb={1}>
											Added Boxes ({boxGroups.size})
										</Typography>
										<Stack spacing={1.5}>
											{Array.from(boxGroups.entries()).map(([boxId, items]) => {
												const boxNumber = items[0]?.box_number ?? 'Box';
												return (
													<Paper key={boxId} variant="outlined" sx={{ p: 1.5 }}>
														<Stack direction="row" justifyContent="space-between" alignItems="flex-start">
															<Stack spacing={1} flex={1}>
																<Stack direction="row" spacing={1} alignItems="center">
																	<Chip label={boxNumber} size="small" color="primary" variant="outlined" />
																	<Typography variant="caption" color="text.secondary">
																		{items.length} item{items.length !== 1 ? 's' : ''}
																	</Typography>
																</Stack>
																{items.map(it => (
																	<Stack key={it._key} direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems="center">
																		<Typography variant="body2" sx={{ minWidth: 200 }}>
																			<strong>{it.product_code}</strong> {it.product_name}
																		</Typography>
																		<Typography variant="caption" color="text.secondary" sx={{ minWidth: 100 }}>
																			Packed: {it.packed_quantity} {it.uom_code}
																		</Typography>
																		<TextField
																			label="DC Qty"
																			size="small"
																			type="number"
																			value={it.dc_quantity}
																			onChange={e => updateBoxItemDCQty(it._key, e.target.value)}
																			inputProps={{ min: 0.0001, step: '0.0001', max: it.packed_quantity }}
																			sx={{ width: 110 }}
																		/>
																	</Stack>
																))}
															</Stack>
															<IconButton size="small" color="error" onClick={() => removeBoxGroup(boxId)}>
																<FuseSvgIcon size={16}>lucide:x</FuseSvgIcon>
															</IconButton>
														</Stack>
													</Paper>
												);
											})}
										</Stack>
									</>
								)}
							</Box>
						)}
					</>
				)}
			</Stack>

			{/* ── Inventory Selection Dialog ── */}
			<InventorySelectionDialog
				open={inventoryDialogOpen}
				onClose={() => setInventoryDialogOpen(false)}
				onAddItems={handleAddFromInventory}
				existingKeys={existingInventoryKeys}
			/>

			{/* Box Items Preview Dialog */}
			<Dialog open={boxPreviewOpen} onClose={() => setBoxPreviewOpen(false)} maxWidth="md" fullWidth>
				<DialogTitle>
					<Stack direction="row" justifyContent="space-between" alignItems="center">
						<span>Set DC Quantities</span>
						<Typography variant="caption" color="text.secondary">
							Adjust quantities to deliver partial amounts from this box
						</Typography>
					</Stack>
				</DialogTitle>
				<DialogContent dividers>
					<Stack spacing={1.5}>
						{boxPreviewItems.map(item => {
							const packed = Number(item.packed_quantity);
							const dc = Number(item.dc_quantity);
							const pct = packed > 0 ? Math.round((dc / packed) * 100) : 0;
							const remaining = packed - dc;
							return (
								<Paper key={item._key} variant="outlined" sx={{ p: 1.5 }}>
									<Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
										<Chip label={item.box_number ?? 'Box'} size="small" color="primary" variant="outlined" />
										<Box sx={{ minWidth: 200 }}>
											<Typography fontWeight={600} variant="body2">{item.product_code}</Typography>
											<Typography variant="caption" color="text.secondary">{item.product_name}</Typography>
										</Box>
										<Stack spacing={0.5} sx={{ minWidth: 120 }}>
											<Typography variant="caption" color="text.secondary">
												Box Qty: <strong>{item.packed_quantity} {item.uom_code}</strong>
											</Typography>
											<Typography variant="caption" color={remaining > 0 ? 'warning.main' : 'text.secondary'}>
												After DC: {remaining.toFixed(4)} remaining
											</Typography>
										</Stack>
										<TextField
											label="DC Qty *"
											value={item.dc_quantity}
											size="small"
											sx={{ width: 120 }}
											onChange={e => updatePreviewQty(item._key, e.target.value)}
											inputProps={{ type: 'number', min: 0.0001, step: '0.0001', max: item.packed_quantity }}
											helperText={`${pct}% of box`}
										/>
									</Stack>
								</Paper>
							);
						})}
						{boxPreviewItems.length === 0 && (
							<Typography color="text.secondary">No items in this box.</Typography>
						)}
					</Stack>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => { setBoxPreviewOpen(false); setBoxPreviewItems([]); }}>Cancel</Button>
					<Button
						variant="contained"
						onClick={handleConfirmBoxPreview}
						disabled={boxPreviewItems.length === 0}
					>
						Add {boxPreviewItems.length} Item{boxPreviewItems.length !== 1 ? 's' : ''}
					</Button>
				</DialogActions>
			</Dialog>

			{/* Bottom save bar for mobile convenience */}
			{!isLocked && (
				<>
					<Divider sx={{ mt: 4, mb: 2 }} />
					<Stack direction="row" justifyContent="flex-end" spacing={1.5}>
						<Button variant="outlined" onClick={() => navigate('/apps/delivery/pre-delivery')}>
							Cancel
						</Button>
						<Button
							variant="outlined"
							onClick={handleSaveAsPre}
							disabled={savingPre || savingDelivery}
							startIcon={savingPre ? <CircularProgress size={16} /> : undefined}
						>
							{isEdit ? 'Save Changes' : 'Save As Pre-Delivery'}
						</Button>
						<Tooltip title={creditCheck && !creditCheck.allowed ? creditCheck.reason : ''}>
							<span>
								<Button
									variant="contained"
									color="primary"
									onClick={handleSaveAsDelivery}
									disabled={saveAsDeliveryDisabled}
									startIcon={savingDelivery ? <CircularProgress size={16} /> : undefined}
								>
									Save As Delivery
								</Button>
							</span>
						</Tooltip>
					</Stack>
				</>
			)}
		</Box>
	);
}
