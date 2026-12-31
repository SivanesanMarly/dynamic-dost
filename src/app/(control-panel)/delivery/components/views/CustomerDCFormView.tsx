import { useEffect, useRef, useState } from 'react';
import {
	Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
	Divider, FormControl, IconButton, InputAdornment, InputLabel, MenuItem, Paper,
	Select, Stack, Table, TableBody, TableCell, TableHead, TableRow,
	TextField, Tooltip, Typography,
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useNavigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/utils/api';
import { useCustomers } from 'src/app/(control-panel)/customers/api/hooks/useCustomers';
import { useWarehousesMinimal, useDepartmentsMinimal } from 'src/app/(control-panel)/inventory/api/hooks/useInventory';
import type { Customer, CustomerAddress } from 'src/app/(control-panel)/customers/api/types';
import {
	useCreateCustomerDC, useUpdateCustomerDC,
} from '../../api/hooks/useDelivery';
import { deliveryApi } from '../../api/services/deliveryApi';
import type { CustomerDeliveryChallan, CustomerDCItem, PackingBox } from '../../api/types';

async function parseApiError(e: unknown): Promise<string> {
	if (e && typeof e === 'object' && 'response' in e) {
		try {
			const body = await (e as { response: Response }).response.json();
			if (body?.detail) return String(body.detail);
			const first = Object.values(body)[0];
			if (Array.isArray(first)) return first[0] as string;
			return JSON.stringify(body);
		} catch { /* fall through */ }
	}
	if (e instanceof Error) return e.message;
	return 'An unexpected error occurred.';
}

type ItemForm = CustomerDCItem & { _key: number };

type FormState = {
	dc_date: string;
	warehouse: number | '';
	department: number | '';
	customer: number | '';
	delivery_address: number | '';
	dispatch_type: 'own' | 'outside';
	transport_name: string;
	lr_number: string;
	driver_name: string;
	mbl_number: string;
	remarks: string;
	items: ItemForm[];
};

const today = new Date().toISOString().split('T')[0];
const EMPTY_FORM: FormState = {
	dc_date: today, warehouse: '', department: '', customer: '',
	delivery_address: '', dispatch_type: 'own', transport_name: '', lr_number: '',
	driver_name: '', mbl_number: '', remarks: '', items: [],
};

let keyCounter = 0;

type ChipColor = 'default' | 'warning' | 'success' | 'info' | 'error';
const DELIVERY_STATUS_MAP: Record<string, { label: string; color: ChipColor }> = {
	open:             { label: 'Open',             color: 'warning' },
	packed:           { label: 'Packed',           color: 'info'    },
	pending_dc:       { label: 'Pending DC',       color: 'info'    },
	part_delivered:   { label: 'Part Delivered',   color: 'warning' },
	dispatched:       { label: 'Dispatched',       color: 'info'    },
	fully_dispatched: { label: 'Fully Dispatched', color: 'success' },
	delivered:        { label: 'Delivered',        color: 'success' },
};

export default function CustomerDCFormView() {
	const navigate = useNavigate();
	const { dcId } = useParams<{ dcId: string }>();
	const isEdit = !!dcId;

	const [form, setForm] = useState<FormState>(EMPTY_FORM);
	const [error, setError] = useState('');
	const [loading, setLoading] = useState(isEdit);
	const [existingChallan, setExistingChallan] = useState<CustomerDeliveryChallan | null>(null);
	const [customerDetail, setCustomerDetail] = useState<Customer | null>(null);
	const [customerSearch, setCustomerSearch] = useState('');
	const customerSearchRef = useRef<HTMLInputElement>(null);
	const [boxSearch, setBoxSearch] = useState('');
	const [boxPreviewOpen, setBoxPreviewOpen] = useState(false);
	const [boxPreviewItems, setBoxPreviewItems] = useState<ItemForm[]>([]);

	const { data: customers } = useCustomers();
	const { data: warehouses } = useWarehousesMinimal();
	const { data: departments } = useDepartmentsMinimal(form.warehouse ? Number(form.warehouse) : undefined);
	const { data: availableBoxes, isLoading: boxesLoading } = useQuery<PackingBox[]>({
		queryKey: ['delivery', 'boxes', 'available', form.warehouse],
		queryFn: async () => {
			const params: Record<string, string> = { page_size: '500' };
			if (form.warehouse) params.warehouse = String(form.warehouse);
			const resp = await deliveryApi.getPackingBoxes(params);
			return resp.results;
		},
		enabled: !!form.warehouse,
	});

	const createMutation = useCreateCustomerDC();
	const updateMutation = useUpdateCustomerDC();

	// Load existing DC for edit mode
	useEffect(() => {
		if (!isEdit || !dcId) return;
		setLoading(true);
		deliveryApi.getCustomerDC(Number(dcId))
			.then((challan: CustomerDeliveryChallan) => {
				setExistingChallan(challan);
				setForm({
					dc_date: challan.dc_date,
					warehouse: challan.warehouse,
					department: challan.department ?? '',
					customer: challan.customer,
					delivery_address: challan.delivery_address ?? '',
					dispatch_type: challan.dispatch_type === 'outside' ? 'outside' : 'own',
					transport_name: challan.transport_name,
					lr_number: challan.lr_number,
					driver_name: challan.driver_name,
					mbl_number: challan.mbl_number,
					remarks: challan.remarks,
					items: challan.items.map(it => ({ ...it, _key: keyCounter++ })),
				});
			})
			.catch(() => setError('Failed to load DC.'))
			.finally(() => setLoading(false));
	}, [dcId, isEdit]);

	async function handleCustomerChange(id: number | '') {
		setForm(f => ({ ...f, customer: id, delivery_address: '' }));
		setCustomerDetail(null);
		if (!id) return;
		try {
			const detail = await api.get(`customers/customers/${id}/`).json<Customer>();
			setCustomerDetail(detail);
		} catch { /* ignore */ }
	}

	function handleSelectBox(box: PackingBox) {
		const preview: ItemForm[] = box.items.map(item => ({
			_key: keyCounter++,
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

	function handleConfirmBoxItems() {
		setForm(f => ({ ...f, items: [...f.items, ...boxPreviewItems] }));
		setBoxPreviewItems([]);
		setBoxPreviewOpen(false);
	}

	function updatePreviewQty(key: number, qty: string) {
		setBoxPreviewItems(prev => prev.map(it => it._key === key ? { ...it, dc_quantity: qty } : it));
	}

	function removeItem(key: number) {
		setForm(f => ({ ...f, items: f.items.filter(it => it._key !== key) }));
	}

	function updateItemQty(key: number, qty: string) {
		setForm(f => ({
			...f,
			items: f.items.map(it => it._key === key ? { ...it, dc_quantity: qty } : it),
		}));
	}

	function updateItemRemarks(key: number, remarks: string) {
		setForm(f => ({
			...f,
			items: f.items.map(it => it._key === key ? { ...it, remarks } : it),
		}));
	}

	async function handleSave(status?: 'draft' | 'confirmed') {
		setError('');
		if (!form.warehouse) { setError('Warehouse is required.'); return; }
		if (!form.customer) { setError('Customer is required.'); return; }
		if (form.items.length === 0) { setError('Add at least one item using a packing box.'); return; }

		const payload: Record<string, unknown> = {
			dc_date: form.dc_date,
			warehouse: Number(form.warehouse),
			department: form.department ? Number(form.department) : null,
			customer: Number(form.customer),
			delivery_address: form.delivery_address ? Number(form.delivery_address) : null,
			dispatch_type: form.dispatch_type,
			transport_name: form.transport_name,
			lr_number: form.lr_number,
			driver_name: form.driver_name,
			mbl_number: form.mbl_number,
			remarks: form.remarks,
			items: form.items.map(it => ({
				packing_box: it.packing_box,
				product: it.product,
				uom: it.uom,
				packed_quantity: it.packed_quantity,
				dc_quantity: it.dc_quantity,
				remarks: it.remarks,
			})),
		};

		if (status) payload.status = status;

		try {
			if (isEdit && existingChallan?.id) {
				await updateMutation.mutateAsync({ id: existingChallan.id, data: payload });
			} else {
				await createMutation.mutateAsync(payload);
			}
			navigate(status === 'draft' ? '/apps/delivery/pre-delivery' : '/apps/delivery/customer-dc');
		} catch (e) {
			setError(await parseApiError(e));
		}
	}

	const filteredCustomers = (customers ?? []).filter(c =>
		!customerSearch ||
		c.customer_code.toLowerCase().includes(customerSearch.toLowerCase()) ||
		c.name.toLowerCase().includes(customerSearch.toLowerCase())
	);

	const filteredBoxes = (availableBoxes ?? []).filter(b => {
		const hasBalance = b.items.length === 0 ||
			b.items.some(it => Number(it.balance_qty ?? it.quantity) > 0);
		if (!hasBalance) return false;
		if (!boxSearch) return true;
		const q = boxSearch.toLowerCase();
		if (b.box_number.toLowerCase().includes(q)) return true;
		return b.items.some(it =>
			(it.product_code ?? '').toLowerCase().includes(q) ||
			(it.product_name ?? '').toLowerCase().includes(q)
		);
	});

	if (loading) {
		return (
			<Stack alignItems="center" justifyContent="center" sx={{ height: 300 }}>
				<CircularProgress />
			</Stack>
		);
	}

	return (
		<Box sx={{ p: 3, maxWidth: 1200 }}>
			{/* Page header */}
			<Stack direction="row" alignItems="center" spacing={2} mb={3}>
				<IconButton onClick={() => navigate('/apps/delivery/customer-dc')} size="small">
					<FuseSvgIcon size={20}>lucide:arrow-left</FuseSvgIcon>
				</IconButton>
				<Typography variant="h5" fontWeight={700}>
					{isEdit && existingChallan
						? `Edit DC – ${existingChallan.dc_number}`
						: 'New Customer Delivery Challan'}
				</Typography>
			</Stack>

			{error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

			<Stack spacing={3}>
				{/* DC Date */}
				<Stack direction="row" spacing={2} flexWrap="wrap">
					<TextField
						label="DC Date *"
						type="date"
						value={form.dc_date}
						onChange={e => setForm(f => ({ ...f, dc_date: e.target.value }))}
						InputLabelProps={{ shrink: true }}
						sx={{ minWidth: 180 }}
					/>
				</Stack>

				{/* FROM / TO row */}
				<Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
					{/* FROM */}
					<Box sx={{ flex: 1, border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 2, position: 'relative' }}>
						<Box sx={{ position: 'absolute', top: -11, left: 12, bgcolor: 'background.paper', px: 1 }}>
							<Chip
								label="FROM"
								size="small"
								color="default"
								icon={<FuseSvgIcon size={14}>lucide:warehouse</FuseSvgIcon>}
								sx={{ fontWeight: 700, fontSize: 11 }}
							/>
						</Box>
						<Stack direction="row" spacing={2} flexWrap="wrap" pt={0.5}>
							<FormControl sx={{ minWidth: 200 }} required>
								<InputLabel>Warehouse *</InputLabel>
								<Select
									value={form.warehouse}
									label="Warehouse *"
									onChange={e => setForm(f => ({ ...f, warehouse: Number(e.target.value), department: '' }))}
								>
									{warehouses?.map((w: { id: number; name: string }) => (
										<MenuItem key={w.id} value={w.id}>{w.name}</MenuItem>
									))}
								</Select>
							</FormControl>
							<FormControl sx={{ minWidth: 180 }}>
								<InputLabel>Department (optional)</InputLabel>
								<Select
									value={form.department}
									label="Department (optional)"
									onChange={e => setForm(f => ({ ...f, department: Number(e.target.value) || '' }))}
								>
									<MenuItem value="">None</MenuItem>
									{departments?.map((d: { id: number; name: string }) => (
										<MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>
									))}
								</Select>
							</FormControl>
						</Stack>
					</Box>

					{/* TO */}
					<Box sx={{ flex: 1, border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 2, position: 'relative' }}>
						<Box sx={{ position: 'absolute', top: -11, left: 12, bgcolor: 'background.paper', px: 1 }}>
							<Chip
								label="TO"
								size="small"
								color="primary"
								icon={<FuseSvgIcon size={14}>lucide:user</FuseSvgIcon>}
								sx={{ fontWeight: 700, fontSize: 11 }}
							/>
						</Box>
						<Stack direction="row" spacing={2} flexWrap="wrap" pt={0.5}>
							<FormControl sx={{ minWidth: 240 }} required>
								<InputLabel>Customer *</InputLabel>
								<Select
									value={form.customer}
									label="Customer *"
									onChange={e => handleCustomerChange(Number(e.target.value) || '')}
									onClose={() => setCustomerSearch('')}
									MenuProps={{ autoFocus: false }}
								>
									<MenuItem disableRipple onKeyDown={e => e.stopPropagation()} sx={{ pt: 1, pb: 0.5 }}>
										<TextField
											size="small"
											placeholder="Search customer…"
											value={customerSearch}
											onChange={e => setCustomerSearch(e.target.value)}
											onKeyDown={e => e.stopPropagation()}
											inputRef={customerSearchRef}
											autoFocus
											fullWidth
											onClick={e => e.stopPropagation()}
										/>
									</MenuItem>
									{filteredCustomers.length === 0 && (
										<MenuItem disabled>No customers found</MenuItem>
									)}
									{filteredCustomers.map((c: Customer) => (
										<MenuItem key={c.id} value={c.id}>{c.customer_code} – {c.name}</MenuItem>
									))}
								</Select>
							</FormControl>
							<FormControl sx={{ minWidth: 200 }}>
								<InputLabel>Delivery Address</InputLabel>
								<Select
									value={form.delivery_address}
									label="Delivery Address"
									onChange={e => setForm(f => ({ ...f, delivery_address: Number(e.target.value) || '' }))}
									disabled={!customerDetail}
								>
									<MenuItem value="">Select customer first</MenuItem>
									{customerDetail?.addresses?.map((addr: CustomerAddress) => (
										<MenuItem key={addr.id} value={addr.id}>
											{addr.name} ({addr.address_type}) – {addr.city}
										</MenuItem>
									))}
								</Select>
							</FormControl>
						</Stack>
					</Box>
				</Stack>

				{/* Box selection */}
				<Divider />
				<Stack direction="row" justifyContent="space-between" alignItems="center">
					<Typography variant="subtitle1" fontWeight={600}>Select Box to Deliver</Typography>
					<TextField
						size="small"
						placeholder="Search box number or product…"
						value={boxSearch}
						onChange={e => setBoxSearch(e.target.value)}
						sx={{ width: 280 }}
						InputProps={{
							startAdornment: (
								<InputAdornment position="start">
									<FuseSvgIcon size={16}>lucide:search</FuseSvgIcon>
								</InputAdornment>
							),
						}}
					/>
				</Stack>

				<Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, overflow: 'hidden' }}>
					{!form.warehouse ? (
						<Typography variant="body2" color="text.secondary" sx={{ p: 2, textAlign: 'center' }}>
							Select a warehouse above to see available packing boxes.
						</Typography>
					) : boxesLoading ? (
						<Stack alignItems="center" py={3}>
							<CircularProgress size={24} />
							<Typography variant="caption" color="text.secondary" mt={1}>Loading boxes…</Typography>
						</Stack>
					) : filteredBoxes.length === 0 ? (
						<Typography variant="body2" color="text.secondary" sx={{ p: 2, textAlign: 'center' }}>
							{boxSearch ? 'No boxes match your search.' : 'No packed boxes with remaining balance found for this warehouse.'}
						</Typography>
					) : (
						<Box sx={{ maxHeight: 360, overflowY: 'auto', overflowX: 'auto' }}>
							<Table size="small" stickyHeader>
								<TableHead>
									<TableRow>
										<TableCell sx={{ fontWeight: 700, width: 130 }}>Box</TableCell>
										<TableCell sx={{ fontWeight: 700, width: 110 }}>Status</TableCell>
										<TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
										<TableCell sx={{ fontWeight: 700, width: 82 }} align="right">Packed</TableCell>
										<TableCell sx={{ fontWeight: 700, width: 82 }} align="right">Dispatched</TableCell>
										<TableCell sx={{ fontWeight: 700, width: 96 }} align="right">
											<Tooltip title="Qty reserved in draft / pre-delivery challans (not yet dispatched)" placement="top">
												<Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, cursor: 'help' }}>
													<FuseSvgIcon size={12}>lucide:lock</FuseSvgIcon>
													Pre-DC Reserved
												</Box>
											</Tooltip>
										</TableCell>
										<TableCell sx={{ fontWeight: 700, width: 82 }} align="right">Balance</TableCell>
										<TableCell sx={{ fontWeight: 700, width: 52 }} align="center">Add</TableCell>
									</TableRow>
								</TableHead>
								<TableBody>
									{filteredBoxes.map(box => {
										const alreadyAdded   = form.items.some(it => it.packing_box === box.id);
										const fullyDelivered = box.items.length > 0 && box.items.every(it => Number(it.balance_qty ?? it.quantity) <= 0);
										const ds = box.delivery_status ?? box.status;
										const { label: dsLabel, color: dsColor } = DELIVERY_STATUS_MAP[ds] ?? { label: ds, color: 'default' as const };

										return box.items.length === 0 ? (
											<TableRow key={box.id} sx={{ opacity: 0.5 }}>
												<TableCell>
													<Typography variant="caption" fontWeight={700} fontFamily="monospace">{box.box_number}</Typography>
												</TableCell>
												<TableCell>
													<Chip label={dsLabel} size="small" color={dsColor} />
												</TableCell>
												<TableCell colSpan={5}><Typography variant="caption" color="text.secondary">No items</Typography></TableCell>
												<TableCell />
											</TableRow>
										) : box.items.map((item, idx) => {
											const packed     = Number(item.quantity);
											const dispatched = Number(item.dispatched_qty ?? 0);
											const pending    = Number(item.pending_qty ?? 0);
											const balance    = Number(item.balance_qty ?? packed);
											const itemDepleted = balance <= 0;
											const pctDispatched = packed > 0 ? Math.round((dispatched / packed) * 100) : 0;
											const pctPending    = packed > 0 ? Math.round((pending / packed) * 100) : 0;
											const pctBalance    = packed > 0 ? Math.round((balance / packed) * 100) : 0;
											return (
												<TableRow
													key={`${box.id}-${idx}`}
													sx={{ bgcolor: idx % 2 === 1 ? 'action.hover' : undefined, opacity: itemDepleted ? 0.4 : 1 }}
												>
													{idx === 0 && (
														<TableCell rowSpan={box.items.length} sx={{ verticalAlign: 'top', pt: 1.5 }}>
															<Typography variant="caption" fontWeight={700} fontFamily="monospace" display="block">{box.box_number}</Typography>
															<Typography variant="caption" color="text.secondary">{box.warehouse_name}</Typography>
														</TableCell>
													)}
													{idx === 0 && (
														<TableCell rowSpan={box.items.length} sx={{ verticalAlign: 'top', pt: 1.5 }}>
															<Chip label={dsLabel} size="small" color={dsColor} />
														</TableCell>
													)}
													<TableCell>
														<Typography variant="caption" fontWeight={600} fontFamily="monospace">{item.product_code}</Typography>
														<Typography variant="caption" color="text.secondary" display="block">{item.product_name}</Typography>
														{packed > 0 && (
															<Box sx={{ display: 'flex', height: 4, borderRadius: 2, overflow: 'hidden', mt: 0.4, bgcolor: 'action.hover', width: '100%', maxWidth: 140 }}>
																{pctDispatched > 0 && <Box sx={{ width: `${pctDispatched}%`, bgcolor: 'info.main' }} />}
																{pctPending > 0 && <Box sx={{ width: `${pctPending}%`, bgcolor: 'warning.main' }} />}
																{pctBalance > 0 && <Box sx={{ width: `${pctBalance}%`, bgcolor: itemDepleted ? 'action.disabled' : 'success.light' }} />}
															</Box>
														)}
													</TableCell>
													<TableCell align="right">
														<Typography variant="caption" fontFamily="monospace">{packed.toFixed(3)}</Typography>
														<Typography variant="caption" color="text.disabled" display="block">{item.uom_code}</Typography>
													</TableCell>
													<TableCell align="right">
														<Typography variant="caption" fontFamily="monospace"
															color={dispatched > 0 ? 'info.main' : 'text.disabled'}>
															{dispatched.toFixed(3)}
														</Typography>
													</TableCell>
													<TableCell align="right">
														{pending > 0 ? (
															<Tooltip title={`${pending.toFixed(3)} ${item.uom_code} reserved in pre-delivery challans`} placement="top">
																<Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.4, bgcolor: 'warning.50', border: '1px solid', borderColor: 'warning.light', borderRadius: 1, px: 0.6, py: 0.2 }}>
																	<FuseSvgIcon size={10}>lucide:lock</FuseSvgIcon>
																	<Typography variant="caption" fontFamily="monospace" fontWeight={700} color="warning.dark">
																		{pending.toFixed(3)}
																	</Typography>
																</Box>
															</Tooltip>
														) : (
															<Typography variant="caption" fontFamily="monospace" color="text.disabled">—</Typography>
														)}
													</TableCell>
													<TableCell align="right">
														<Typography variant="caption" fontFamily="monospace" fontWeight={700}
															color={itemDepleted ? 'text.disabled' : balance < packed ? 'warning.main' : 'success.main'}>
															{balance.toFixed(3)}
														</Typography>
													</TableCell>
													{idx === 0 && (
														<TableCell rowSpan={box.items.length} sx={{ verticalAlign: 'top', pt: 1 }}>
															<Tooltip title={alreadyAdded ? 'Already added' : fullyDelivered ? 'Fully dispatched' : 'Add items to DC'}>
																<span>
																	<Button
																		size="small"
																		color="secondary"
																		variant="contained"
																		disabled={alreadyAdded || fullyDelivered}
																		onClick={() => handleSelectBox(box)}
																	>
																		Add
																	</Button>
																</span>
															</Tooltip>
														</TableCell>
													)}
												</TableRow>
											);
										});
									})}
								</TableBody>
							</Table>
						</Box>
					)}
				</Box>

				{form.items.length === 0 && !boxesLoading && filteredBoxes.length > 0 && (
					<Typography variant="body2" color="text.secondary">
						No items added yet. Click <strong>Add</strong> on a box row above to include its items.
					</Typography>
				)}

				{/* Selected items */}
				{form.items.map(item => {
					const packed = Number(item.packed_quantity);
					const dc = Number(item.dc_quantity);
					const remaining = packed - dc;
					const isPartial = dc < packed;
					return (
						<Paper key={item._key} variant="outlined" sx={{ p: 1.5, borderColor: isPartial ? 'warning.light' : undefined }}>
							<Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
								<Chip label={item.box_number ?? 'Box'} size="small" variant="outlined" />
								<Box sx={{ minWidth: 180 }}>
									<Typography fontWeight={600} variant="body2">{item.product_code}</Typography>
									<Typography variant="caption" color="text.secondary">{item.product_name}</Typography>
								</Box>
								<Stack spacing={0.3} sx={{ minWidth: 110 }}>
									<Typography variant="caption" color="text.secondary">
										Box: <strong>{item.packed_quantity} {item.uom_code}</strong>
									</Typography>
									{isPartial && (
										<Typography variant="caption" color="warning.main">
											Remaining: {remaining.toFixed(4)}
										</Typography>
									)}
								</Stack>
								<TextField
									label="DC Qty *"
									value={item.dc_quantity}
									size="small"
									sx={{ width: 120 }}
									onChange={e => updateItemQty(item._key, e.target.value)}
									inputProps={{ type: 'number', min: 0.0001, step: '0.0001', max: item.packed_quantity }}
									color={isPartial ? 'warning' : 'primary'}
								/>
								<TextField
									label="Remarks"
									value={item.remarks}
									size="small"
									sx={{ flex: 1, minWidth: 120 }}
									onChange={e => updateItemRemarks(item._key, e.target.value)}
								/>
								<IconButton size="small" color="error" onClick={() => removeItem(item._key)}>
									<FuseSvgIcon size={16}>lucide:x</FuseSvgIcon>
								</IconButton>
							</Stack>
						</Paper>
					);
				})}

				{/* Dispatch Mode & Transport */}
				<Divider />
				<Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1.5}>
					<Box>
						<Typography variant="subtitle2" fontWeight={700} color="text.primary">
							Dispatch Mode &amp; Transport Details
						</Typography>
						<Typography variant="caption" color="text.secondary">
							Choose Own (company vehicle / self delivery) or Outside (external transport / courier)
						</Typography>
					</Box>
					<Stack direction="row" spacing={1}>
						<Button
							size="small"
							variant={form.dispatch_type === 'own' ? 'contained' : 'outlined'}
							color="info"
							onClick={() => setForm(f => ({ ...f, dispatch_type: 'own' }))}
							startIcon={<FuseSvgIcon size={14}>lucide:truck</FuseSvgIcon>}
							sx={{ textTransform: 'none', fontWeight: 700, minWidth: 100 }}
						>
							Own
						</Button>
						<Button
							size="small"
							variant={form.dispatch_type === 'outside' ? 'contained' : 'outlined'}
							color="warning"
							onClick={() => setForm(f => ({ ...f, dispatch_type: 'outside' }))}
							startIcon={<FuseSvgIcon size={14}>lucide:send</FuseSvgIcon>}
							sx={{ textTransform: 'none', fontWeight: 700, minWidth: 100 }}
						>
							Outside
						</Button>
					</Stack>
				</Stack>
				<Stack direction="row" spacing={2}>
					<TextField
						label="Transport Name"
						value={form.transport_name}
						onChange={e => setForm(f => ({ ...f, transport_name: e.target.value }))}
						sx={{ flex: 1 }}
					/>
					<TextField
						label="Driver Name"
						value={form.driver_name}
						onChange={e => setForm(f => ({ ...f, driver_name: e.target.value }))}
						sx={{ flex: 1 }}
					/>
				</Stack>
				<Stack direction="row" spacing={2}>
					<TextField
						label="LR No."
						value={form.lr_number}
						onChange={e => setForm(f => ({ ...f, lr_number: e.target.value }))}
						sx={{ flex: 1 }}
					/>
					<TextField
						label="MBL No."
						value={form.mbl_number}
						onChange={e => setForm(f => ({ ...f, mbl_number: e.target.value }))}
						sx={{ flex: 1 }}
					/>
				</Stack>
				<TextField
					label="Remarks"
					value={form.remarks}
					onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))}
					multiline
					rows={2}
				/>

				{/* Actions */}
				<Stack direction="row" spacing={2} justifyContent="flex-end">
					<Button onClick={() => navigate('/apps/delivery/customer-dc')}>Cancel</Button>
					{isEdit ? (
						<Button
							variant="contained"
							onClick={() => handleSave()}
							disabled={updateMutation.isPending}
						>
							Update
						</Button>
					) : (
						<>
							<Button
								variant="outlined"
								color="warning"
								onClick={() => handleSave('draft')}
								disabled={createMutation.isPending}
							>
								Save As Pre-Delivery
							</Button>
							<Button
								variant="contained"
								onClick={() => handleSave('confirmed')}
								disabled={createMutation.isPending}
							>
								Save As Delivery
							</Button>
						</>
					)}
				</Stack>
			</Stack>

			{/* Box Items Preview Dialog */}
			<Dialog open={boxPreviewOpen} onClose={() => setBoxPreviewOpen(false)} maxWidth="md" fullWidth>
				<DialogTitle>
					<Stack direction="row" justifyContent="space-between" alignItems="center">
						<span>Box Items — Set Delivery Quantities</span>
						<Typography variant="caption" color="text.secondary">
							Edit DC Qty to deliver partial quantity from this box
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
										<Chip label={item.box_number ?? 'Box'} size="small" variant="outlined" color="primary" />
										<Box sx={{ minWidth: 200 }}>
											<Typography fontWeight={600} variant="body2">{item.product_code}</Typography>
											<Typography variant="caption" color="text.secondary">{item.product_name}</Typography>
										</Box>
										<Stack spacing={0.5} sx={{ minWidth: 120 }}>
											<Typography variant="caption" color="text.secondary">
												Box Qty: <strong>{item.packed_quantity} {item.uom_code}</strong>
											</Typography>
											<Typography variant="caption" color={remaining > 0 ? 'warning.main' : 'text.secondary'}>
												Remaining after DC: {remaining.toFixed(4)} {item.uom_code}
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
						onClick={handleConfirmBoxItems}
						disabled={boxPreviewItems.length === 0}
					>
						Add {boxPreviewItems.length} Item{boxPreviewItems.length !== 1 ? 's' : ''}
					</Button>
				</DialogActions>
			</Dialog>
		</Box>
	);
}
