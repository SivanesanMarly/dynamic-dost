'use client';

import { useEffect, useState } from 'react';
import {
	Alert,
	Autocomplete,
	Box,
	Button,
	Chip,
	CircularProgress,
	Paper,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	TextField,
	Tooltip,
	Typography
} from '@mui/material';
import { useNavigate, useSearchParams } from 'react-router';
import Link from '@fuse/core/Link';
import { useWarehousesMinimal } from '@/app/(control-panel)/inventory/api/hooks/useInventory';
import PageShell from '../ui/PageShell';
import { StockStatusChip } from '../ui/StatusChips';
import { fmtDate, fmtQty } from '../ui/format';
import { useJobWorkPerms } from '../ui/usePerms';
import SetupBanner from '../ui/SetupBanner';
import { JobWorkModeSelector } from '../ui/JobWorkModeSelector';
import CreateOrderDialog from '../forms/CreateOrderDialog';
import { ForceOrderDialog } from '../forms/ForceOrderDialog';
import { useSalesOrderOptions, useStockCheck } from '../../api/hooks/useJobWorkOrders';
import { useJobWorkStatus } from '../../api/hooks/useJobWorkSetup';
import { JobWorkMode, SalesOrderOption, StockCheckLine } from '../../api/types';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';

type WarehouseOption = {
	id: number;
	name: string;
	code: string;
	warehouse_type?: 'internal' | 'external' | 'both';
	warehouse_type_display?: string;
};

function whTypeTag(t?: string) {
	if (t === 'internal') return 'Internal';
	if (t === 'external') return 'External';
	return 'General';
}

function JobWorkOrderCreateView() {
	const navigate = useNavigate();
	const [params] = useSearchParams();
	const perms = useJobWorkPerms();
	const { data: statusInfo } = useJobWorkStatus();
	const isAdmin = !!statusInfo?.is_admin;

	const initialMode: JobWorkMode = params.get('mode') === 'internal' ? 'internal' : 'external';
	const [workMode, setWorkMode] = useState<JobWorkMode>(initialMode);
	const { data: salesOrders = [], isLoading: loadingSO } = useSalesOrderOptions();
	const { data: rawWarehouses = [], isLoading: loadingWh } = useWarehousesMinimal(workMode);
	const warehouses = Array.isArray(rawWarehouses) ? (rawWarehouses as WarehouseOption[]) : [];

	const [soId, setSoId] = useState<number | null>(params.get('salesOrder') ? Number(params.get('salesOrder')) : null);
	const [selectedWh, setSelectedWh] = useState<WarehouseOption[]>([]);
	const [line, setLine] = useState<StockCheckLine | null>(null);
	const [forceOpen, setForceOpen] = useState(false);

	// The warehouse filter is sent with the request; empty = all matching warehouses for selected mode.
	const {
		data: check,
		isFetching,
		isError
	} = useStockCheck(
		soId,
		selectedWh.map((w) => w.id)
	);

	useEffect(() => setLine(null), [soId]);

	// Whenever user switches External <-> Internal, drop any selected warehouse that doesn't belong to the new mode
	useEffect(() => {
		setSelectedWh((prev) =>
			prev.filter((w) => !w.warehouse_type || w.warehouse_type === workMode || w.warehouse_type === 'both')
		);
	}, [workMode]);

	const soValue: SalesOrderOption | null = salesOrders.find((s) => s.id === soId) ?? null;

	return (
		<PageShell
			title="New Job Work Order"
			subtitle="Step 1: Choose External or Internal Job Work → Step 2: Pick an approved Sales Order → Step 3: Create Job Work"
			icon="lucide:clipboard-plus"
			actions={
				<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
					{isAdmin && (
						<Button
							variant="contained"
							color="warning"
							onClick={() => setForceOpen(true)}
							startIcon={<FuseSvgIcon size={15}>lucide:shield-alert</FuseSvgIcon>}
							sx={{ textTransform: 'none', fontWeight: 700 }}
						>
							Product Not Available? Force Place Order
						</Button>
					)}
					<Button
						variant="outlined"
						color="inherit"
						component={Link}
						to={`/apps/jobwork/orders?mode=${workMode}`}
						sx={{ textTransform: 'none' }}
					>
						Back to job work orders
					</Button>
				</Box>
			}
		>
			<SetupBanner />
			<JobWorkModeSelector
				value={workMode}
				onChange={(next) => setWorkMode((next || 'external') as JobWorkMode)}
			/>
			<Paper
				variant="outlined"
				sx={{ p: 2, borderRadius: 3 }}
			>
				<Typography
					variant="subtitle2"
					sx={{ fontWeight: 700, mb: 1.5 }}
				>
					Step 1 — Select Approved Sales Order & {workMode === 'internal' ? 'Internal' : 'External'} Warehouses
				</Typography>
				<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
					<Autocomplete
						options={salesOrders}
						loading={loadingSO}
						noOptionsText="No approved sales orders found — approve a Sales Order first"
						getOptionLabel={(o) =>
							`${o.order_number}${o.customer_name ? ` · ${o.customer_name}` : ''}${o.customer_po_ref ? ` · PO ${o.customer_po_ref}` : ''}`
						}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						value={soValue}
						onChange={(_, v) => setSoId(v?.id ?? null)}
						renderInput={(p) => (
							<TextField
								{...p}
								label="Sales order (approved) *"
								placeholder="Search by SO number, customer, or PO..."
								helperText="Only approved / processing sales orders are listed"
							/>
						)}
					/>
					<Autocomplete
						multiple
						options={warehouses}
						loading={loadingWh}
						noOptionsText={`No active ${workMode} warehouses found`}
						getOptionLabel={(o) => `${o.code} · ${o.name} [${whTypeTag(o.warehouse_type)}]`}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						value={selectedWh}
						onChange={(_, v) => setSelectedWh(v)}
						renderTags={(value, getTagProps) =>
							value.map((option, index) => {
								const { key, ...tagProps } = getTagProps({ index });
								return (
									<Chip
										key={key}
										size="small"
										color={option.warehouse_type === 'internal' ? 'info' : option.warehouse_type === 'external' ? 'warning' : 'default'}
										label={`${option.code} (${whTypeTag(option.warehouse_type)})`}
										{...tagProps}
									/>
								);
							})
						}
						renderInput={(p) => (
							<TextField
								{...p}
								label={`${workMode === 'internal' ? 'Internal' : 'External'} Warehouses (optional filter)`}
								placeholder={
									selectedWh.length
										? ''
										: `All ${workMode === 'internal' ? 'Internal' : 'External'} warehouses`
								}
								helperText={`Showing ONLY ${workMode === 'internal' ? 'Internal (In-House)' : 'External (Job Work)'} warehouses. Switch mode above to flip warehouses.`}
							/>
						)}
					/>
				</div>
			</Paper>

			{!soId && !loadingSO && salesOrders.length === 0 && (
				<Alert
					severity="warning"
					action={
						<Button
							size="small"
							color="inherit"
							component={Link}
							to="/apps/sales/orders"
							sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
						>
							Go to Sales Orders
						</Button>
					}
				>
					No approved Sales Orders are available yet. Create and approve a Sales Order first, then come back
					here to create a Job Work Order.
				</Alert>
			)}
			{!soId && (loadingSO || salesOrders.length > 0) && (
				<Alert severity="info">
					Select an approved Sales Order above to check available stock and plan Job Work stages.
				</Alert>
			)}
			{soId && isFetching && !check && (
				<Box sx={{ textAlign: 'center', py: 4 }}>
					<CircularProgress size={28} />
				</Box>
			)}
			{isError && <Alert severity="error">Could not load the stock check.</Alert>}

			{check && (
				<>
					<Paper
						variant="outlined"
						sx={{ p: 2, borderRadius: 3 }}
					>
						<div className="flex flex-wrap gap-x-8 gap-y-2">
							<Info
								label="Sales order"
								value={check.sales_order_number}
							/>
							{check.customer_name && (
								<Info
									label="Customer"
									value={check.customer_name}
								/>
							)}
							{check.customer_name && (
								<Info
									label="Customer PO"
									value={check.customer_po_ref || '—'}
								/>
							)}
							<Info
								label="Delivery date"
								value={fmtDate(check.delivery_date)}
							/>
						</div>
					</Paper>

					{!check.can_create_job_work && (
						<Alert severity="warning">
							Job work can only be created for an approved sales order (this one is “
							{check.sales_order_status}”).
						</Alert>
					)}

					<TableContainer
						component={Paper}
						variant="outlined"
						sx={{ borderRadius: 3 }}
					>
						<Table size="small">
							<TableHead>
								<TableRow>
									{[
										'Item',
										'Ordered',
										'Planned',
										'Remaining',
										'Available',
										'Reserved',
										'Stock by warehouse',
										'Status',
										''
									].map((h) => (
										<TableCell
											key={h}
											sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}
											align={
												h === 'Item' || h === 'Status' || h === '' || h === 'Stock by warehouse'
													? 'left'
													: 'right'
											}
										>
											{h}
										</TableCell>
									))}
								</TableRow>
							</TableHead>
							<TableBody>
								{check.lines.map((l) => (
									<TableRow
										key={l.sales_order_item}
										hover
									>
										<TableCell>
											<Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>
												{l.product_name}
											</Typography>
											<Typography
												variant="caption"
												color="text.secondary"
											>
												{l.product_code}
											</Typography>
										</TableCell>
										<TableCell align="right">
											{fmtQty(l.ordered_qty)} {l.uom_code}
										</TableCell>
										<TableCell align="right">{fmtQty(l.planned_qty)}</TableCell>
										<TableCell align="right">
											<b>{fmtQty(l.remaining_qty)}</b>
										</TableCell>
										<TableCell align="right">
											<b>{fmtQty(l.available_qty)}</b>
										</TableCell>
										<TableCell align="right">
											<Tooltip title="Reserved for other orders. Taken off the available stock.">
												<span>{fmtQty(l.reserved_qty)}</span>
											</Tooltip>
										</TableCell>
										<TableCell sx={{ minWidth: 200 }}>
											<Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
												{l.warehouses.length === 0 && (
													<Typography variant="caption">No stock</Typography>
												)}
												{l.warehouses.map((w) => (
													<Chip
														key={w.warehouse}
														size="small"
														variant={w.selected ? 'filled' : 'outlined'}
														label={`${w.warehouse_code}: ${fmtQty(w.quantity)}`}
													/>
												))}
											</Box>
										</TableCell>
										<TableCell>
											<StockStatusChip status={l.stock_status} />
											{l.job_work_orders.map((jo) => (
												<Chip
													key={jo.id}
													size="small"
													variant="outlined"
													clickable
													onClick={() => navigate(`/apps/jobwork/orders/${jo.id}`)}
													label={jo.order_number}
													sx={{ ml: 0.5, mt: 0.5 }}
												/>
											))}
										</TableCell>
										<TableCell align="right">
											{l.stock_status === 'in_stock' && (
												<Typography
													variant="caption"
													color="success.main"
													sx={{ display: 'block', mb: 0.5 }}
												>
													Stock is enough – you can deliver directly
												</Typography>
											)}
											{(perms.createOrder || isAdmin) &&
												(check.can_create_job_work || isAdmin) &&
												l.stock_status !== 'fully_planned' && (
													<Button
														size="small"
														color={!check.can_create_job_work ? 'warning' : 'primary'}
														variant={
															l.stock_status === 'in_stock' ? 'outlined' : 'contained'
														}
														onClick={() => setLine(l)}
														sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
													>
														{!check.can_create_job_work
															? 'Force create job work'
															: l.stock_status === 'in_stock'
																? 'Job work anyway'
																: 'Create job work'}
													</Button>
												)}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</TableContainer>
				</>
			)}

			<CreateOrderDialog
				open={!!line}
				defaultMode={workMode}
				salesOrder={check ?? null}
				line={line}
				onClose={() => setLine(null)}
				onCreated={(order) => {
					setLine(null);
					navigate(`/apps/jobwork/orders/${order.id}`);
				}}
			/>

			<ForceOrderDialog
				open={forceOpen}
				defaultMode={workMode}
				onClose={() => setForceOpen(false)}
				onCreated={(order) => {
					setForceOpen(false);
					navigate(`/apps/jobwork/orders/${order.id}`);
				}}
			/>
		</PageShell>
	);
}

const Info = ({ label, value }: { label: string; value: string }) => (
	<Box>
		<Typography
			variant="caption"
			color="text.secondary"
		>
			{label}
		</Typography>
		<Typography sx={{ fontWeight: 600 }}>{value}</Typography>
	</Box>
);

export default JobWorkOrderCreateView;
