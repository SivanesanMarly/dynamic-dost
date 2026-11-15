'use client';

import { useNavigate, useParams } from 'react-router';
import FuseLoading from '@fuse/core/FuseLoading';
import FusePageCarded from '@fuse/core/FusePageCarded';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import PageBreadcrumb from 'src/components/PageBreadcrumb';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import {
	Alert,
	Box,
	Button,
	Chip,
	CircularProgress,
	Divider,
	Paper,
	Stack,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableRow,
	Tooltip,
	Typography,
} from '@mui/material';
import { enqueueSnackbar } from 'notistack';

import { useSOCreatePOPreview, useCreatePOFromSalesOrder } from '../../api/hooks/useSalesOrders';
import { CreatePOPreview } from 'src/app/(control-panel)/purchases/api/types';

// ─── Shared Preview Content ──────────────────────────────────────────────────

export function CreatePOPreviewContent({
	preview,
	sourceLabel,
	onConfirm,
	isCreating,
	onBack,
}: {
	preview: CreatePOPreview;
	sourceLabel: string;
	onConfirm: () => void;
	isCreating: boolean;
	onBack: () => void;
}) {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const { source_info, supplier_groups, items_without_bom, items_without_supplier, items_without_rate, can_create } = preview;

	const totalItems = supplier_groups.reduce((s, g) => s + g.items.length, 0);
	const totalAmount = supplier_groups.reduce(
		(s, g) => s + g.items.reduce((gs, item) => gs + Number(item.amount || 0), 0),
		0,
	);
	const hasAmount = totalAmount > 0;

	return (
		<FusePageCarded
			header={
				<div className="flex flex-auto flex-col py-4">
					<PageBreadcrumb className="mb-2" />
					<div className="flex min-w-0 flex-auto flex-col gap-3 sm:flex-row sm:items-center">
						<Stack direction="row" alignItems="center" gap={2} className="min-w-0 flex-1">
							<Button
								variant="outlined"
								size="small"
								color="inherit"
								startIcon={<FuseSvgIcon size={16}>lucide:arrow-left</FuseSvgIcon>}
								onClick={onBack}
							>
								Back
							</Button>
							<Box className="min-w-0">
								<Typography className="truncate text-lg font-semibold sm:text-2xl">
									Create Purchase Order
								</Typography>
								<Typography variant="body2" color="text.secondary" className="truncate">
									{sourceLabel}: <strong>{source_info.number}</strong>
									{source_info.customer_name && ` · ${source_info.customer_name}`}
								</Typography>
							</Box>
						</Stack>

						<Button
							variant="contained"
							color="primary"
							disabled={!can_create || isCreating}
							startIcon={
								isCreating
									? <CircularProgress size={16} color="inherit" />
									: <FuseSvgIcon size={16}>lucide:shopping-cart</FuseSvgIcon>
							}
							onClick={onConfirm}
							sx={{ whiteSpace: 'nowrap' }}
						>
							{isCreating
								? 'Creating POs…'
								: `Confirm & Create ${supplier_groups.length} PO${supplier_groups.length !== 1 ? 's' : ''}`}
						</Button>
					</div>
				</div>
			}
			content={
				<div className="flex flex-col gap-4 p-4 sm:p-6">
					{/* Warnings */}
					{items_without_bom.length > 0 && (
						<Alert severity="warning" icon={<FuseSvgIcon size={20}>lucide:triangle-alert</FuseSvgIcon>}>
							<strong>No active BOM found for:</strong> {items_without_bom.join(', ')} — these items will be skipped.
						</Alert>
					)}
					{items_without_supplier.length > 0 && (
						<Alert severity="warning" icon={<FuseSvgIcon size={20}>lucide:triangle-alert</FuseSvgIcon>}>
							<strong>No supplier configured for:</strong> {items_without_supplier.join(', ')} — these items will be skipped.
						</Alert>
					)}
					{!can_create && (
						<Alert severity="error" icon={<FuseSvgIcon size={20}>lucide:circle-x</FuseSvgIcon>}>
							No purchase orders can be created — no items have a supplier configured.
						</Alert>
					)}
					{items_without_rate && items_without_rate.length > 0 && (
						<Alert severity="warning" icon={<FuseSvgIcon size={20}>lucide:indian-rupee</FuseSvgIcon>}>
							<strong>Rate master not updated for:</strong> {items_without_rate.join(', ')} — PO will be created with rate ₹0. Please update the supplier rate master.
						</Alert>
					)}

					{/* Summary stats */}
					{can_create && (
						<Stack direction="row" gap={2} flexWrap="wrap">
							<Paper variant="outlined" sx={{ px: 2.5, py: 1.5, textAlign: 'center', minWidth: 110 }}>
								<Typography variant="h5" fontWeight={800} color="primary.main">
									{supplier_groups.length}
								</Typography>
								<Typography variant="caption" color="text.secondary">POs to Create</Typography>
							</Paper>
							<Paper variant="outlined" sx={{ px: 2.5, py: 1.5, textAlign: 'center', minWidth: 110 }}>
								<Typography variant="h5" fontWeight={800}>
									{totalItems}
								</Typography>
								<Typography variant="caption" color="text.secondary">Total Items</Typography>
							</Paper>
							{hasAmount && (
								<Paper variant="outlined" sx={{ px: 2.5, py: 1.5, textAlign: 'center', minWidth: 160 }}>
									<Typography variant="h5" fontWeight={800} color="success.main" className="font-mono">
										{totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
									</Typography>
									<Typography variant="caption" color="text.secondary">Total Value</Typography>
								</Paper>
							)}
						</Stack>
					)}

					{/* Supplier groups */}
					{supplier_groups.map((group) => {
						const groupTotal = group.items.reduce((s, item) => s + Number(item.amount || 0), 0);
						return (
							<Paper key={group.supplier_id} variant="outlined" sx={{ overflow: 'hidden' }}>
								{/* Group header */}
								<Box
									sx={{
										px: 2.5, py: 1.5,
										bgcolor: 'primary.main',
										display: 'flex', alignItems: 'center', gap: 1.5,
									}}
								>
									<FuseSvgIcon size={18} sx={{ color: 'white', flexShrink: 0 }}>lucide:building-2</FuseSvgIcon>
									<Typography fontWeight={700} sx={{ color: 'white', flex: 1 }}>
										{group.supplier_name}
									</Typography>
									<Chip
										label={`${group.items.length} item${group.items.length !== 1 ? 's' : ''}`}
										size="small"
										sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontWeight: 600 }}
									/>
								</Box>

								{/* Items table */}
								<div className="overflow-x-auto">
									<Table size="small">
										<TableHead>
											<TableRow sx={{ bgcolor: 'grey.50' }}>
												<TableCell sx={{ fontWeight: 700, width: 40 }}>#</TableCell>
												<TableCell sx={{ fontWeight: 700 }}>Item / Raw Material</TableCell>
												<TableCell sx={{ fontWeight: 700 }} align="right">Quantity</TableCell>
												<TableCell sx={{ fontWeight: 700 }}>UOM</TableCell>
												<TableCell sx={{ fontWeight: 700 }} align="right">Rate</TableCell>
												<TableCell sx={{ fontWeight: 700 }} align="right">Amount</TableCell>
											</TableRow>
										</TableHead>
										<TableBody>
											{group.items.map((item, idx) => (
												<TableRow key={`${item.item_id}-${idx}`} hover>
													<TableCell sx={{ color: 'text.secondary', fontSize: 12 }}>{idx + 1}</TableCell>
													<TableCell>
														<Stack direction="row" alignItems="flex-start" gap={1} flexWrap="wrap">
															<Box>
																<Typography variant="body2" fontWeight={600}>{item.item_name}</Typography>
																{item.item_code && (
																	<Typography variant="caption" color="text.secondary">{item.item_code}</Typography>
																)}
															</Box>
															{item.supplier_source === 'bom' && (
																<Tooltip title="Supplier comes from BOM header — raw material has no dedicated supplier">
																	<Chip
																		label="BOM supplier"
																		size="small"
																		color="warning"
																		variant="outlined"
																		sx={{ fontSize: 10, height: 18, mt: 0.25 }}
																	/>
																</Tooltip>
															)}
														</Stack>
													</TableCell>
													<TableCell align="right">
														<Typography variant="body2" className="font-mono">
															{Number(item.quantity).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 3 })}
														</Typography>
													</TableCell>
													<TableCell>
														<Typography variant="body2" color="text.secondary">{item.uom_name}</Typography>
													</TableCell>
													<TableCell align="right">
														<Typography variant="body2" className="font-mono">
															{Number(item.rate) > 0
																? Number(item.rate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
																: <span style={{ color: '#9e9e9e' }}>—</span>}
														</Typography>
													</TableCell>
													<TableCell align="right">
														<Typography variant="body2" className="font-mono" fontWeight={600}>
															{Number(item.amount) > 0
																? Number(item.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
																: <span style={{ color: '#9e9e9e' }}>—</span>}
														</Typography>
													</TableCell>
												</TableRow>
											))}
										</TableBody>
									</Table>
								</div>

								{/* Group subtotal */}
								{groupTotal > 0 && (
									<Box
										sx={{
											px: 2.5, py: 1,
											textAlign: 'right',
											borderTop: '1px solid',
											borderColor: 'divider',
											bgcolor: 'grey.50',
										}}
									>
										<Typography variant="body2" color="text.secondary" component="span">
											Subtotal:{' '}
										</Typography>
										<Typography variant="body2" fontWeight={700} component="span" className="font-mono">
											{groupTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
										</Typography>
									</Box>
								)}
							</Paper>
						);
					})}

					{can_create && (
						<>
							<Divider />
							<Stack direction="row" justifyContent="flex-end" gap={2}>
								<Button variant="outlined" color="inherit" onClick={onBack}>Cancel</Button>
								<Button
									variant="contained"
									color="primary"
									disabled={isCreating}
									startIcon={
										isCreating
											? <CircularProgress size={16} color="inherit" />
											: <FuseSvgIcon size={16}>lucide:shopping-cart</FuseSvgIcon>
									}
									onClick={onConfirm}
								>
									{isCreating
										? 'Creating POs…'
										: `Confirm & Create ${supplier_groups.length} PO${supplier_groups.length !== 1 ? 's' : ''}`}
								</Button>
							</Stack>
						</>
					)}
				</div>
			}
			scroll={isMobile ? 'page' : 'content'}
		/>
	);
}

// ─── SO Preview Page ──────────────────────────────────────────────────────────

export default function CreatePOPreviewView() {
	const { orderId } = useParams<{ orderId: string }>();
	const navigate = useNavigate();
	const id = Number(orderId);

	const { data: preview, isLoading } = useSOCreatePOPreview(id);
	const { mutate: createPO, isPending: isCreating } = useCreatePOFromSalesOrder();

	if (isLoading) return <FuseLoading />;
	if (!preview) return null;

	const handleConfirm = () => {
		createPO(id, {
			onSuccess: (result) => {
				const pos = result.purchase_orders_created;
				if (pos.length > 0) {
					enqueueSnackbar(
						`${pos.length} PO${pos.length !== 1 ? 's' : ''} created: ${pos.map((p) => p.order_number).join(', ')}`,
						{ variant: 'success' },
					);
					navigate(`/apps/purchases/orders/${pos[0].id}`);
				} else {
					enqueueSnackbar('No purchase orders created', { variant: 'warning' });
					navigate(-1);
				}
			},
			onError: async (err: any) => {
				const d = await err.response?.json?.() as { detail?: string } | undefined;
				enqueueSnackbar(d?.detail || 'Failed to create purchase orders', { variant: 'error' });
			},
		});
	};

	return (
		<CreatePOPreviewContent
			preview={preview}
			sourceLabel="Sales Order"
			onConfirm={handleConfirm}
			isCreating={isCreating}
			onBack={() => navigate(`/apps/sales-orders/${orderId}/view`)}
		/>
	);
}
