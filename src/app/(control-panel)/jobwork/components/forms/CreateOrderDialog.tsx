import { useEffect, useMemo, useRef, useState } from 'react';
import {
	Alert,
	Autocomplete,
	Box,
	Checkbox,
	Chip,
	FormControlLabel,
	MenuItem,
	Radio,
	RadioGroup,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableRow,
	TextField,
	Typography
} from '@mui/material';
import { enqueueSnackbar } from 'notistack';
import FormDialog from '../ui/FormDialog';
import { fmtQty } from '../ui/format';
import { getTodayIso } from '../ui/DateRangeFilterBar';
import { useUoms } from '@/app/(control-panel)/products/api/hooks/useUoms';
import { useDepartmentsMinimal, useWarehousesMinimal } from '@/app/(control-panel)/inventory/api/hooks/useInventory';
import { JobWorkModeSelector } from '../ui/JobWorkModeSelector';
import { useCreateJobWorkOrder, useJobWorkCompanyMembers } from '../../api/hooks/useJobWorkOrders';
import { useJobWorkCategories, useJobWorkers, useJobWorkTypes } from '../../api/hooks/useJobWork';
import { useJobWorkStatus } from '../../api/hooks/useJobWorkSetup';
import { getErrorMessage } from '../../api/services/jobworkApi';
import { jobworkOperationsApi } from '../../api/services/jobworkOperationsApi';
import {
	DeliveryMode,
	JobWorkCompanyMember,
	JobWorkMode,
	JobWorkOrder,
	SkipReasonType,
	StockCheckLine,
	StockCheckResult
} from '../../api/types';

type DeptOption = { id: number; name: string; code?: string };
type WhOption = {
	id: number;
	name: string;
	code: string;
	warehouse_type?: 'internal' | 'external' | 'both';
};

type Row = {
	category: number;
	name: string;
	skip: boolean;
	skipType: SkipReasonType;
	skipReason: string;
	qty: string;
	uom: number | null;
	startDate: string;
	dueDate: string;
};

type Props = {
	open: boolean;
	defaultMode?: JobWorkMode;
	salesOrder: StockCheckResult | null;
	line: StockCheckLine | null;
	onClose: () => void;
	onCreated: (order: JobWorkOrder) => void;
};

function CreateOrderDialog({ open, defaultMode = 'external', salesOrder, line, onClose, onCreated }: Props) {
	const { data: categories = [] } = useJobWorkCategories();
	const { data: rawWorkers = [], isLoading: workersLoading } = useJobWorkers();
	const { data: rawTypes = [], isLoading: typesLoading } = useJobWorkTypes();
	const { data: uoms = [], isLoading: uomsLoading } = useUoms();
	const [jobWorkMode, setJobWorkMode] = useState<JobWorkMode>(defaultMode);
	const [warehouseId, setWarehouseId] = useState<number | null>(null);
	const [departmentId, setDepartmentId] = useState<number | null>(null);
	const { data: rawWarehouses = [], isLoading: warehousesLoading } = useWarehousesMinimal(jobWorkMode);
	const warehouses = useMemo(
		() => (Array.isArray(rawWarehouses) ? (rawWarehouses as WhOption[]) : []),
		[rawWarehouses]
	);
	const { data: rawDepartments = [], isLoading: departmentsLoading } = useDepartmentsMinimal();
	const departments = useMemo(
		() => (Array.isArray(rawDepartments) ? (rawDepartments as DeptOption[]) : []),
		[rawDepartments]
	);
	const { data: status } = useJobWorkStatus();
	const isAdmin = !!status?.is_admin;
	const { data: members = [], isLoading: membersLoading } = useJobWorkCompanyMembers(open && isAdmin);
	const { mutateAsync, isPending } = useCreateJobWorkOrder();

	const [fromStock, setFromStock] = useState('0');
	const [forJob, setForJob] = useState('0');
	const [mode, setMode] = useState<DeliveryMode>('partial');
	const [orderDate, setOrderDate] = useState(getTodayIso());
	const [dueDate, setDueDate] = useState('');
	const [warehouseMembers, setWarehouseMembers] = useState<JobWorkCompanyMember[]>([]);
	const [managerMembers, setManagerMembers] = useState<JobWorkCompanyMember[]>([]);
	const [initialWorkerId, setInitialWorkerId] = useState<number | null>(null);
	const [initialJobTypeId, setInitialJobTypeId] = useState<number | null>(null);
	const [initialRate, setInitialRate] = useState('');
	const [initialRateSource, setInitialRateSource] = useState('');
	const [forceOrder, setForceOrder] = useState(false);
	const [forceReason, setForceReason] = useState('');
	const [remarks, setRemarks] = useState('');
	const [rows, setRows] = useState<Row[]>([]);
	const initKeyRef = useRef<string | null>(null);

	const activeCategories = useMemo(
		() => categories.filter((c) => c.is_active).sort((a, b) => a.sequence - b.sequence),
		[categories]
	);
	const firstActiveRow = useMemo(() => rows.find((r) => !r.skip) ?? null, [rows]);
	const firstStageCategoryId = firstActiveRow?.category ?? activeCategories[0]?.id ?? null;

	const eligibleWorkers = useMemo(() => {
		const list = Array.isArray(rawWorkers) ? rawWorkers : [];
		return list.filter(
			(w) =>
				w.is_active &&
				(!firstStageCategoryId ||
					!(w.categories && w.categories.length) ||
					w.categories.includes(firstStageCategoryId))
		);
	}, [rawWorkers, firstStageCategoryId]);

	const eligibleTypes = useMemo(() => {
		const list = Array.isArray(rawTypes) ? rawTypes : [];
		return list.filter((t) => t.is_active && (!firstStageCategoryId || t.category === firstStageCategoryId));
	}, [rawTypes, firstStageCategoryId]);

	const lineItemId = line?.sales_order_item ?? null;

	useEffect(() => {
		if (!open || !line) {
			initKeyRef.current = null;
			return;
		}
		const key = `${line.sales_order_item}`;
		if (initKeyRef.current !== key) {
			const job = Number(line.suggested_job_work_qty) || Number(line.remaining_qty);
			const stock = Number(line.remaining_qty) - job;
			const today = getTodayIso();
			setJobWorkMode(defaultMode);
			setWarehouseId(null);
			setDepartmentId(null);
			setFromStock(String(stock > 0 ? stock : 0));
			setForJob(String(job));
			setMode(stock > 0 ? 'partial' : 'full');
			setOrderDate(today);
			setDueDate(salesOrder?.delivery_date ?? '');
			setWarehouseMembers([]);
			setManagerMembers([]);
			setInitialWorkerId(null);
			setInitialJobTypeId(null);
			setInitialRate('');
			setInitialRateSource('');
			setForceOrder(Boolean(isAdmin && salesOrder && !salesOrder.can_create_job_work));
			setForceReason('');
			setRemarks('');
			setRows(
				activeCategories.map((c) => ({
					category: c.id!,
					name: c.name,
					skip: false,
					skipType: 'not_required',
					skipReason: '',
					qty: String(job),
					uom: line.uom,
					startDate: today,
					dueDate: salesOrder?.delivery_date ?? ''
				}))
			);
			initKeyRef.current = key;
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, lineItemId, defaultMode]);

	// Auto-clear invalid initial worker/type if first active stage changes
	useEffect(() => {
		if (initialWorkerId && !eligibleWorkers.some((w) => w.id === initialWorkerId)) {
			setInitialWorkerId(null);
		}
		if (initialJobTypeId && !eligibleTypes.some((t) => t.id === initialJobTypeId)) {
			setInitialJobTypeId(null);
		}
	}, [firstStageCategoryId, eligibleWorkers, eligibleTypes, initialWorkerId, initialJobTypeId]);

	// Auto-select work type when user selects a worker and there is only 1 matching type
	useEffect(() => {
		if (open && initialWorkerId && !initialJobTypeId && eligibleTypes.length === 1 && eligibleTypes[0].id) {
			setInitialJobTypeId(eligibleTypes[0].id);
		}
	}, [open, initialWorkerId, initialJobTypeId, eligibleTypes]);

	// Auto-fetch worker rate when worker + job type are chosen
	useEffect(() => {
		let cancelled = false;
		if (!open || !initialWorkerId || !initialJobTypeId) return;
		jobworkOperationsApi
			.currentWorkerRate(initialWorkerId, initialJobTypeId)
			.then((res) => {
				if (!cancelled) {
					setInitialRate(String(res.rate ?? ''));
					setInitialRateSource(res.source === 'worker_rate' ? 'Worker special rate' : 'Default type rate');
				}
			})
			.catch(() => {
				/* ignore */
			});
		return () => {
			cancelled = true;
		};
	}, [open, initialWorkerId, initialJobTypeId]);

	// Auto-select matching Internal or External warehouse whenever mode switches or warehouses load
	useEffect(() => {
		if (!open || warehouses.length === 0) return;
		const valid = warehouses.some((w) => w.id === warehouseId);
		if (!valid) {
			const preferred =
				warehouses.find((w) => w.warehouse_type === jobWorkMode) ?? warehouses[0] ?? null;
			setWarehouseId(preferred?.id ?? null);
		}
	}, [open, jobWorkMode, warehouses, warehouseId]);

	// Populate stage rows once if categories finish loading after the dialog opens
	useEffect(() => {
		if (open && line && rows.length === 0 && activeCategories.length > 0) {
			const job = Number(forJob) || Number(line.suggested_job_work_qty) || Number(line.remaining_qty);
			setRows(
				activeCategories.map((c) => ({
					category: c.id!,
					name: c.name,
					skip: false,
					skipType: 'not_required',
					skipReason: '',
					qty: String(job),
					uom: line.uom,
					startDate: orderDate || getTodayIso(),
					dueDate: dueDate || salesOrder?.delivery_date || ''
				}))
			);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, lineItemId, activeCategories.length]);

	if (!line || !salesOrder) return null;

	const remaining = Number(line.remaining_qty);
	const total = (Number(fromStock) || 0) + (Number(forJob) || 0);
	const patchRow = (i: number, patch: Partial<Row>) =>
		setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

	const submit = async () => {
		if (!(Number(forJob) > 0)) {
			enqueueSnackbar('Job work quantity must be more than zero', { variant: 'warning' });
			return;
		}

		if (total > remaining && !(isAdmin && forceOrder)) {
			enqueueSnackbar(`Stock part + job work part is more than the remaining ${fmtQty(remaining)}`, {
				variant: 'warning'
			});
			return;
		}

		if (rows.length === 0 || rows.every((r) => r.skip)) {
			enqueueSnackbar('At least one stage must be done (not skipped)', { variant: 'warning' });
			return;
		}

		const badSkip = rows.find((r) => r.skip && r.skipType === 'other' && !r.skipReason.trim());

		if (badSkip) {
			enqueueSnackbar(`Write the reason for skipping ${badSkip.name}`, { variant: 'warning' });
			return;
		}

		try {
			const order = await mutateAsync({
				job_work_mode: jobWorkMode,
				warehouse: warehouseId,
				department: jobWorkMode === 'internal' ? departmentId : null,
				sales_order_item: line.sales_order_item,
				qty_from_stock: fromStock || 0,
				qty_for_job_work: forJob,
				delivery_mode: mode,
				order_date: orderDate || getTodayIso(),
				due_date: dueDate || null,
				...(isAdmin && (warehouseMembers.length > 0 || managerMembers.length > 0)
					? {
							warehouse_members: warehouseMembers.map((m) => m.id),
							manager_members: managerMembers.map((m) => m.id)
						}
					: {}),
				...(initialWorkerId && initialJobTypeId
					? {
							initial_worker: initialWorkerId,
							initial_job_type: initialJobTypeId,
							initial_rate: initialRate === '' ? null : initialRate
						}
					: {}),
				...(isAdmin && forceOrder
					? {
							force_order: true,
							force_reason: forceReason.trim() || 'Admin force override'
						}
					: {}),
				remarks,
				stages: rows.map((r) => ({
					category: r.category,
					planned_qty: r.skip || r.qty === '' ? null : r.qty,
					uom: r.uom,
					start_date: r.skip ? null : r.startDate || null,
					due_date: r.skip ? null : r.dueDate || null,
					skip: r.skip,
					skip_reason_type: r.skip ? r.skipType : '',
					skip_reason: r.skip ? r.skipReason : ''
				}))
			});
			enqueueSnackbar(
				forceOrder
					? `Force Job work order ${order.order_number} placed`
					: `${jobWorkMode === 'internal' ? 'Internal' : 'External'} job work order ${order.order_number} created`,
				{ variant: 'success' }
			);
			onCreated(order);
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	const canSubmit =
		Number(forJob) > 0 &&
		(total <= remaining || (isAdmin && forceOrder)) &&
		(!forceOrder || forceReason.trim().length > 0) &&
		rows.length > 0 &&
		rows.some((r) => !r.skip) &&
		!rows.some((r) => r.skip && r.skipType === 'other' && !r.skipReason.trim());

	return (
		<FormDialog
			open={open}
			title={`Create ${jobWorkMode === 'internal' ? 'Internal' : 'External'} Job Work – ${line.product_name}`}
			submitLabel={`Create ${jobWorkMode === 'internal' ? 'Internal' : 'External'} Job Work`}
			saving={isPending}
			submitDisabled={!canSubmit}
			onClose={onClose}
			onSubmit={submit}
			maxWidth="lg"
		>
			<JobWorkModeSelector
				compact
				value={jobWorkMode}
				onChange={(next) => {
					if (next === 'external' || next === 'internal') {
						setJobWorkMode(next);
						setWarehouseId(null);
						if (next === 'external') setDepartmentId(null);
					}
				}}
			/>

			<div className={jobWorkMode === 'internal' ? 'grid grid-cols-1 gap-3 sm:grid-cols-2' : ''}>
				<Autocomplete
					options={warehouses}
					loading={warehousesLoading}
					slotProps={{ popper: { sx: { zIndex: 10050 } } }}
					getOptionLabel={(o) =>
						`${o.code} · ${o.name} [${o.warehouse_type === 'internal' ? 'Internal' : o.warehouse_type === 'external' ? 'External' : 'General'}]`
					}
					isOptionEqualToValue={(a, b) => a.id === b.id}
					value={warehouses.find((w) => w.id === warehouseId) ?? null}
					onChange={(_, v) => setWarehouseId(v?.id ?? null)}
					renderInput={(p) => (
						<TextField
							{...p}
							size="small"
							label={
								jobWorkMode === 'internal'
									? 'Internal Warehouse (Auto-matched)'
									: 'External Warehouse (Auto-matched)'
							}
							placeholder={`Choose ${jobWorkMode} warehouse...`}
							helperText={`Automatically switches to ${jobWorkMode === 'internal' ? 'Internal' : 'External'} warehouses`}
						/>
					)}
				/>
				{jobWorkMode === 'internal' && (
					<Autocomplete
						options={departments}
						loading={departmentsLoading}
						slotProps={{ popper: { sx: { zIndex: 10050 } } }}
						getOptionLabel={(o) => (o.code ? `${o.code} · ${o.name}` : o.name)}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						value={departments.find((d) => d.id === departmentId) ?? null}
						onChange={(_, v) => setDepartmentId(v?.id ?? null)}
						renderInput={(p) => (
							<TextField
								{...p}
								size="small"
								label="Internal Department / Floor (Optional)"
								placeholder="Choose in-house department..."
							/>
						)}
					/>
				)}
			</div>

			<Alert
				severity="info"
				sx={{ alignItems: 'center' }}
			>
				Order {salesOrder.sales_order_number}
				{salesOrder.customer_name ? ` · ${salesOrder.customer_name}` : ''} · Remaining to plan:{' '}
				<b>
					{fmtQty(remaining)} {line.uom_code}
				</b>{' '}
				· Available stock: <b>{fmtQty(line.available_qty)}</b>
			</Alert>

			<Typography variant="subtitle2">1. Quantities & Schedule Dates</Typography>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
				<TextField
					label={`From stock (${line.uom_code})`}
					type="number"
					value={fromStock}
					onChange={(e) => setFromStock(e.target.value)}
					slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
				/>
				<TextField
					label={`By job work (${line.uom_code})`}
					type="number"
					required
					value={forJob}
					onChange={(e) => setForJob(e.target.value)}
					slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
				/>
				<TextField
					label="Order date"
					type="date"
					required
					value={orderDate}
					onChange={(e) => setOrderDate(e.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
				<TextField
					label="Due date"
					type="date"
					value={dueDate}
					onChange={(e) => setDueDate(e.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
			</div>
			{total > remaining && !(isAdmin && forceOrder) && (
				<Alert severity="error">
					Total {fmtQty(total)} is more than the remaining {fmtQty(remaining)}.
				</Alert>
			)}

			{isAdmin && (
				<Box
					sx={{
						p: 1.5,
						borderRadius: 2,
						border: '1px solid',
						borderColor: forceOrder ? 'warning.main' : 'divider',
						bgcolor: forceOrder ? 'rgba(245, 158, 11, 0.06)' : 'transparent'
					}}
				>
					<FormControlLabel
						control={
							<Checkbox
								size="small"
								color="warning"
								checked={forceOrder}
								onChange={(e) => setForceOrder(e.target.checked)}
							/>
						}
						label={
							<Typography
								variant="body2"
								sx={{ fontWeight: 700 }}
							>
								Admin Force Place Order (bypass stock / sales order availability check)
							</Typography>
						}
					/>
					{forceOrder && (
						<TextField
							size="small"
							fullWidth
							required
							sx={{ mt: 1 }}
							label="Force Order Reason"
							placeholder="e.g. Stock not available — urgent order commitment, procure in parallel"
							value={forceReason}
							onChange={(e) => setForceReason(e.target.value)}
						/>
					)}
				</Box>
			)}

			{isAdmin && (
				<Box
					sx={{
						p: 2,
						borderRadius: 2.5,
						border: '1px solid',
						borderColor: 'divider',
						bgcolor: 'action.hover'
					}}
				>
					<Typography
						variant="subtitle2"
						sx={{ fontWeight: 700, mb: 0.5 }}
					>
						2. Allocate External Warehouse (Job Worker) &amp; Manager Follow-Up
					</Typography>
					<Typography
						variant="caption"
						color="text.secondary"
						display="block"
						sx={{ mb: 1.5 }}
					>
						Assign the External Warehouse (Job Worker) and Warehouse / In-House Manager right here. Client
						names are automatically hidden from managers.
					</Typography>

					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 mb-3">
						<Autocomplete
							multiple
							size="small"
							loading={membersLoading}
							noOptionsText="No company users found"
							slotProps={{ popper: { sx: { zIndex: 10050 } } }}
							options={members}
							value={warehouseMembers}
							onChange={(_, val) => setWarehouseMembers(val)}
							getOptionLabel={(o) => `${o.name} (@${o.username})`}
							isOptionEqualToValue={(a, b) => a.id === b.id}
							renderInput={(params) => (
								<TextField
									{...params}
									label="Warehouse Manager (BOM Material Issue & DC)"
									placeholder="Select warehouse manager..."
									helperText="Follows up this order, issues BOM raw materials & prints DC"
								/>
							)}
							renderTags={(val, getTagProps) =>
								val.map((o, i) => (
									<Chip
										{...getTagProps({ index: i })}
										key={o.id}
										size="small"
										color="warning"
										variant="outlined"
										label={`WH · ${o.name}`}
									/>
								))
							}
						/>
						<Autocomplete
							multiple
							size="small"
							loading={membersLoading}
							noOptionsText="No company users found"
							slotProps={{ popper: { sx: { zIndex: 10050 } } }}
							options={members}
							value={managerMembers}
							onChange={(_, val) => setManagerMembers(val)}
							getOptionLabel={(o) => `${o.name} (@${o.username})`}
							isOptionEqualToValue={(a, b) => a.id === b.id}
							renderInput={(params) => (
								<TextField
									{...params}
									label="In-House Manager (Receive Output & Damaged/Missing QC)"
									placeholder="Select in-house manager..."
									helperText="Receives finished output & records damaged / missing pieces"
								/>
							)}
							renderTags={(val, getTagProps) =>
								val.map((o, i) => (
									<Chip
										{...getTagProps({ index: i })}
										key={o.id}
										size="small"
										color="primary"
										variant="outlined"
										label={`Mgr · ${o.name}`}
									/>
								))
							}
						/>
					</div>

					<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
						<Autocomplete
							size="small"
							options={eligibleWorkers}
							loading={workersLoading}
							slotProps={{ popper: { sx: { zIndex: 10050 } } }}
							noOptionsText={
								firstActiveRow
									? `No active external warehouses (job workers) for "${firstActiveRow.name}"`
									: 'No active external warehouses found'
							}
							getOptionLabel={(o) => `${o.worker_code ?? ''} · ${o.name}${o.city ? ` (${o.city})` : ''}`}
							isOptionEqualToValue={(a, b) => a.id === b.id}
							value={eligibleWorkers.find((w) => w.id === initialWorkerId) ?? null}
							onChange={(_, v) => setInitialWorkerId(v?.id ?? null)}
							renderInput={(p) => (
								<TextField
									{...p}
									label={`External Warehouse (Job Worker) — ${firstActiveRow?.name ?? 'Stage 1'}`}
									placeholder="Optional — assign now..."
									helperText="Auto-assigns external warehouse to first active stage"
								/>
							)}
						/>
						<Autocomplete
							size="small"
							disabled={!initialWorkerId}
							options={eligibleTypes}
							loading={typesLoading}
							slotProps={{ popper: { sx: { zIndex: 10050 } } }}
							noOptionsText="No work types for this stage"
							getOptionLabel={(o) => `${o.code} · ${o.name} (₹${fmtQty(o.default_rate, 2)})`}
							isOptionEqualToValue={(a, b) => a.id === b.id}
							value={eligibleTypes.find((t) => t.id === initialJobTypeId) ?? null}
							onChange={(_, v) => setInitialJobTypeId(v?.id ?? null)}
							renderInput={(p) => (
								<TextField
									{...p}
									label="Job Work Type"
									placeholder={initialWorkerId ? 'Pick work type...' : 'Select external warehouse first'}
								/>
							)}
						/>
						<TextField
							size="small"
							disabled={!initialWorkerId}
							label="Worker Rate (₹ / unit)"
							type="number"
							value={initialRate}
							onChange={(e) => {
								setInitialRate(e.target.value);
								setInitialRateSource('Manual override');
							}}
							helperText={initialRateSource || 'Auto-fills from Worker Rate'}
							slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
						/>
					</div>
				</Box>
			)}

			{Number(fromStock) > 0 && (
				<Box>
					<Typography
						variant="body2"
						sx={{ mb: 0.5 }}
					>
						When should the stock part be delivered?
					</Typography>
					<RadioGroup
						value={mode}
						onChange={(e) => setMode(e.target.value as DeliveryMode)}
					>
						<FormControlLabel
							value="partial"
							control={<Radio size="small" />}
							label="Deliver the stock part now, balance after job work (partial delivery)"
						/>
						<FormControlLabel
							value="full"
							control={<Radio size="small" />}
							label="Wait and deliver everything together after job work"
						/>
					</RadioGroup>
				</Box>
			)}

			<Typography variant="subtitle2">2. Stages (quantity, unit, and schedule dates)</Typography>
			<Box sx={{ overflowX: 'auto' }}>
				<Table size="small">
					<TableHead>
						<TableRow>
							<TableCell sx={{ fontWeight: 700 }}>Stage</TableCell>
							<TableCell sx={{ fontWeight: 700 }}>Skip?</TableCell>
							<TableCell sx={{ fontWeight: 700 }}>Quantity</TableCell>
							<TableCell sx={{ fontWeight: 700 }}>Unit</TableCell>
							<TableCell sx={{ fontWeight: 700 }}>Start Date</TableCell>
							<TableCell sx={{ fontWeight: 700 }}>Due Date</TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{rows.map((r, i) => (
							<TableRow
								key={r.category}
								sx={{ opacity: r.skip ? 0.7 : 1 }}
							>
								<TableCell sx={{ minWidth: 145 }}>
									<Typography fontWeight={600}>
										{i + 1}. {r.name}
									</Typography>
								</TableCell>
								<TableCell sx={{ minWidth: 220 }}>
									<Checkbox
										size="small"
										checked={r.skip}
										onChange={(e) => patchRow(i, { skip: e.target.checked })}
									/>
									{r.skip && (
										<Box sx={{ display: 'inline-flex', gap: 1, verticalAlign: 'middle' }}>
											<TextField
												select
												size="small"
												value={r.skipType}
												onChange={(e) =>
													patchRow(i, { skipType: e.target.value as SkipReasonType })
												}
												sx={{ minWidth: 150 }}
											>
												<MenuItem value="not_required">Not needed</MenuItem>
												<MenuItem value="already_finished">Already finished</MenuItem>
												<MenuItem value="other">Other</MenuItem>
											</TextField>
											{r.skipType === 'other' && (
												<TextField
													size="small"
													placeholder="Reason"
													value={r.skipReason}
													onChange={(e) => patchRow(i, { skipReason: e.target.value })}
												/>
											)}
										</Box>
									)}
								</TableCell>
								<TableCell sx={{ minWidth: 115 }}>
									<TextField
										size="small"
										type="number"
										disabled={r.skip}
										value={r.qty}
										onChange={(e) => patchRow(i, { qty: e.target.value })}
										slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
									/>
								</TableCell>
								<TableCell sx={{ minWidth: 165 }}>
									<Autocomplete
										size="small"
										disabled={r.skip}
										loading={uomsLoading}
										noOptionsText="No units found"
										options={uoms}
										getOptionLabel={(o) => `${o.name} (${o.code})`}
										isOptionEqualToValue={(a, b) => a.id === b.id}
										value={uoms.find((u) => u.id === r.uom) ?? null}
										onChange={(_, v) => patchRow(i, { uom: v?.id ?? null })}
										renderInput={(p) => <TextField {...p} />}
										disableClearable={false}
									/>
								</TableCell>
								<TableCell sx={{ minWidth: 145 }}>
									<TextField
										size="small"
										type="date"
										disabled={r.skip}
										value={r.startDate}
										onChange={(e) => patchRow(i, { startDate: e.target.value })}
										slotProps={{ inputLabel: { shrink: true } }}
									/>
								</TableCell>
								<TableCell sx={{ minWidth: 145 }}>
									<TextField
										size="small"
										type="date"
										disabled={r.skip}
										value={r.dueDate}
										onChange={(e) => patchRow(i, { dueDate: e.target.value })}
										slotProps={{ inputLabel: { shrink: true } }}
									/>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</Box>
			{rows.length === 0 && (
				<Alert severity="warning">No job work categories found. Add them in Job Work Masters first.</Alert>
			)}

			<TextField
				label="Remarks"
				multiline
				minRows={2}
				value={remarks}
				onChange={(e) => setRemarks(e.target.value)}
			/>
		</FormDialog>
	);
}

export default CreateOrderDialog;
