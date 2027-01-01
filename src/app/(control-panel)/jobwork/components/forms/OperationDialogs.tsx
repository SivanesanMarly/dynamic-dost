import { useEffect, useMemo, useRef, useState } from 'react';
import {
	Alert,
	Autocomplete,
	Box,
	Button,
	Checkbox,
	Chip,
	Divider,
	FormControlLabel,
	IconButton,
	MenuItem,
	Paper,
	Stack,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	TextField,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import { useQuery } from '@tanstack/react-query';
import { enqueueSnackbar } from 'notistack';
import { useNavigate } from 'react-router';
import { bomApi } from '@/app/(control-panel)/bom/api/services/bomApi';
import { useWarehousesMinimal, useWarehouseStockSummary } from '@/app/(control-panel)/inventory/api/hooks/useInventory';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useUoms } from '@/app/(control-panel)/products/api/hooks/useUoms';
import { useJobWorkDCPage } from '@/app/(control-panel)/delivery/api/hooks/useDelivery';
import type { Product, UnitOfMeasure } from '@/app/(control-panel)/products/api/types';
import FormDialog from '../ui/FormDialog';
import { fmtCurrency, fmtDate, fmtQty } from '../ui/format';
import { YieldChip } from '../ui/StatusChips';
import { useJobWorkers, useJobWorkTypes } from '../../api/hooks/useJobWork';
import { useJobWorkOrder, useJobWorkOrders } from '../../api/hooks/useJobWorkOrders';
import {
	useCreateAssignment,
	useCreateBill,
	useCreateIssue,
	useCreateReceipt,
	useGenerateJobSheet,
	useJobWorkReceipts,
	usePayBill
} from '../../api/hooks/useJobWorkOperations';
import { useJobWorkStatus } from '../../api/hooks/useJobWorkSetup';
import { getErrorMessage } from '../../api/services/jobworkApi';
import { jobworkOperationsApi } from '../../api/services/jobworkOperationsApi';
import type {
	JobWorkAssignment,
	JobWorkBill,
	JobWorkJobSheet,
	JobWorkOrder,
	JobWorkStage,
	ZipEndType
} from '../../api/types';

type WhOpt = {
	id: number;
	name: string;
	code: string;
	warehouse_type?: 'internal' | 'external' | 'both';
};

const formatWhOption = (o: WhOpt) => {
	const tag =
		o.warehouse_type === 'internal'
			? 'Internal'
			: o.warehouse_type === 'external'
				? 'External'
				: 'General';
	return `${o.code} · ${o.name} [${tag}]`;
};
const todayStr = () => new Date().toISOString().split('T')[0];

const fail = async (e: unknown) => enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });

/* ───────────────────────── 1. Assign Worker Dialog ───────────────────────── */
export function AssignWorkerDialog({
	open,
	stage,
	order,
	initialQty,
	onClose
}: {
	open: boolean;
	stage: JobWorkStage | null;
	order: JobWorkOrder | null;
	initialQty?: number | null;
	onClose: () => void;
}) {
	const {
		data: rawWorkers = [],
		isLoading: workersLoading,
		isError: workersError,
		refetch: refetchWorkers
	} = useJobWorkers();
	const {
		data: rawTypes = [],
		isLoading: typesLoading,
		isError: typesError,
		refetch: refetchTypes
	} = useJobWorkTypes();
	const create = useCreateAssignment();

	const allWorkers = useMemo(() => (Array.isArray(rawWorkers) ? rawWorkers : []), [rawWorkers]);
	const allTypes = useMemo(() => (Array.isArray(rawTypes) ? rawTypes : []), [rawTypes]);

	const stageId = stage?.id ?? null;
	const stageCategoryId = stage?.category ?? null;

	const eligibleWorkers = useMemo(
		() =>
			allWorkers.filter(
				(w) =>
					w.is_active &&
					(!stageCategoryId ||
						!(w.categories && w.categories.length) ||
						w.categories.includes(stageCategoryId))
			),
		[allWorkers, stageCategoryId]
	);
	const eligibleTypes = useMemo(
		() => allTypes.filter((t) => t.is_active && (!stageCategoryId || t.category === stageCategoryId)),
		[allTypes, stageCategoryId]
	);

	const planned = Number(stage?.planned_qty ?? order?.qty_for_job_work ?? 0);
	const alreadyAssigned = Number(stage?.assigned_total ?? 0);
	const plannedRemaining = Math.max(0, planned - alreadyAssigned);
	const readyFromPrev =
		stage?.prev_stage_name && stage?.ready_to_start_qty !== undefined
			? Math.max(Number(stage.ready_to_start_qty), initialQty ?? 0)
			: null;
	const remaining =
		readyFromPrev !== null ? Math.max(0, Math.min(plannedRemaining, readyFromPrev)) : plannedRemaining;

	const [workerId, setWorkerId] = useState<number | null>(null);
	const [typeId, setTypeId] = useState<number | null>(null);
	const [qty, setQty] = useState('');
	const [rate, setRate] = useState('');
	const [rateSource, setRateSource] = useState<string>('');
	const [assignedDate, setAssignedDate] = useState(todayStr());
	const [dueDate, setDueDate] = useState('');
	const [notes, setNotes] = useState('');

	// Initialize form ONLY when dialog opens or target stage ID changes (never on background refetch)
	useEffect(() => {
		if (open && stage) {
			setWorkerId(null);
			setTypeId(eligibleTypes.length === 1 ? (eligibleTypes[0].id ?? null) : null);
			const defaultQty = initialQty && initialQty > 0 ? Math.min(plannedRemaining, initialQty) : remaining;
			setQty(defaultQty > 0 ? String(defaultQty) : '');
			setRate('');
			setRateSource('');
			setAssignedDate(todayStr());
			setDueDate(stage.due_date ?? order?.due_date ?? '');
			setNotes('');
			refetchWorkers();
			refetchTypes();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, stageId, initialQty]);

	// Auto-select work type if there is exactly 1 matching type and user hasn't picked one yet
	useEffect(() => {
		if (open && stageId && typeId === null && eligibleTypes.length === 1 && eligibleTypes[0].id) {
			setTypeId(eligibleTypes[0].id);
		}
	}, [open, stageId, typeId, eligibleTypes]);

	// Auto-fetch current worker rate whenever worker + job type are selected
	useEffect(() => {
		let cancelled = false;
		if (!open || !workerId || !typeId) return;
		jobworkOperationsApi
			.currentWorkerRate(workerId, typeId)
			.then((res) => {
				if (!cancelled) {
					setRate(String(res.rate ?? ''));
					setRateSource(res.source === 'worker_rate' ? 'Worker special rate' : 'Work type default rate');
				}
			})
			.catch(() => {
				/* ignore rate lookup error */
			});
		return () => {
			cancelled = true;
		};
	}, [open, workerId, typeId]);

	if (!stage) return null;

	const submit = async () => {
		if (!workerId || !typeId || !qty || Number(qty) <= 0) {
			enqueueSnackbar('Select worker, work type, and a positive quantity', { variant: 'warning' });
			return;
		}
		try {
			await create.mutateAsync({
				stage: stage.id,
				worker: workerId,
				job_type: typeId,
				assigned_qty: qty,
				rate: rate === '' ? undefined : rate,
				assigned_date: assignedDate || todayStr(),
				due_date: dueDate || null,
				notes
			});
			enqueueSnackbar('Worker assigned to stage', { variant: 'success' });
			onClose();
		} catch (e) {
			await fail(e);
		}
	};

	const estCost = Number(qty || 0) * Number(rate || 0);
	const qtyNum = Number(qty || 0);
	const qtyExceeds = remaining > 0 ? qtyNum > remaining : qtyNum > 0;
	const canSubmit = Boolean(workerId && typeId && qtyNum > 0 && qtyNum <= remaining);

	return (
		<FormDialog
			open={open}
			title={`Assign Job Worker — ${stage.category_name}`}
			submitLabel="Assign Job Worker"
			saving={create.isPending}
			submitDisabled={!canSubmit}
			onClose={onClose}
			onSubmit={submit}
			maxWidth="sm"
		>
			<Alert severity="info">
				Planned: <b>{fmtQty(planned)} {stage.uom_code ?? order?.uom_code ?? ''}</b> · Already assigned:{' '}
				<b>{fmtQty(alreadyAssigned)}</b> ·{' '}
				{readyFromPrev !== null ? (
					<>
						Ready from {stage.prev_stage_name}: <b>{fmtQty(remaining)}</b>
					</>
				) : (
					<>
						Remaining: <b>{fmtQty(remaining)}</b>
					</>
				)}
			</Alert>

			{remaining <= 0 && (
				<Alert severity="warning">
					Full planned quantity for this stage is already assigned. Edit the stage planned quantity if you
					need to assign more.
				</Alert>
			)}

			{!workersLoading && eligibleWorkers.length === 0 && (
				<Alert
					severity="warning"
					action={
						<Button
							size="small"
							color="inherit"
							component={Link}
							to="/apps/jobwork/masters"
							onClick={onClose}
							sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
						>
							Open Masters
						</Button>
					}
				>
					No active external warehouses (job workers) are mapped to stage “{stage.category_name}”. Add one in
					Job Work Masters first.
				</Alert>
			)}

			{!typesLoading && eligibleTypes.length === 0 && (
				<Alert
					severity="warning"
					action={
						<Button
							size="small"
							color="inherit"
							component={Link}
							to="/apps/jobwork/masters"
							onClick={onClose}
							sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
						>
							Open Masters
						</Button>
					}
				>
					No active job work types found for stage “{stage.category_name}”. Add a work type in Job Work
					Masters first.
				</Alert>
			)}

			<Autocomplete
				options={eligibleWorkers}
				loading={workersLoading}
				noOptionsText={
					workersError
						? 'Could not load external warehouses — check Job Work permission'
						: `No active external warehouses (job workers) for "${stage.category_name}"`
				}
				getOptionLabel={(o) => `${o.worker_code ?? ''} · ${o.name}${o.city ? ` (${o.city})` : ''}`}
				isOptionEqualToValue={(a, b) => a.id === b.id}
				value={eligibleWorkers.find((w) => w.id === workerId) ?? null}
				onChange={(_, v) => setWorkerId(v?.id ?? null)}
				renderInput={(p) => (
					<TextField
						{...p}
						label="Job Worker *"
						placeholder="Search or pick an external warehouse (job worker)..."
					/>
				)}
			/>

			<Autocomplete
				options={eligibleTypes}
				loading={typesLoading}
				noOptionsText={
					typesError
						? 'Could not load work types — check Job Work permission'
						: `No active work types for "${stage.category_name}"`
				}
				getOptionLabel={(o) => `${o.code} · ${o.name} (₹${fmtQty(o.default_rate, 4)} / ${o.uom_code ?? ''})`}
				isOptionEqualToValue={(a, b) => a.id === b.id}
				value={eligibleTypes.find((t) => t.id === typeId) ?? null}
				onChange={(_, v) => setTypeId(v?.id ?? null)}
				renderInput={(p) => (
					<TextField
						{...p}
						label="Job Work Type *"
						placeholder="Search or pick a work type..."
					/>
				)}
			/>

			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
				<TextField
					label={`Assigned Quantity (${stage.uom_code ?? order?.uom_code ?? ''}) *`}
					type="number"
					value={qty}
					error={qtyExceeds}
					helperText={
						qtyExceeds
							? `Max assignable for this stage is ${fmtQty(remaining)}`
							: `Remaining: ${fmtQty(remaining)}`
					}
					onChange={(e) => setQty(e.target.value)}
					slotProps={{ htmlInput: { min: 0, max: remaining, step: '0.0001' } }}
				/>
				<TextField
					label="Rate (₹ / unit)"
					type="number"
					value={rate}
					onChange={(e) => {
						setRate(e.target.value);
						setRateSource('Manual override');
					}}
					helperText={rateSource || 'Auto-fills from Worker Rate master'}
					slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
				/>
			</div>

			<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
				<TextField
					label="Assigned Date *"
					type="date"
					value={assignedDate}
					onChange={(e) => setAssignedDate(e.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
				<TextField
					label="Due Date"
					type="date"
					value={dueDate}
					onChange={(e) => setDueDate(e.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
				<Box
					sx={{
						p: 1.5,
						borderRadius: 2,
						bgcolor: 'action.hover',
						display: 'flex',
						flexDirection: 'column',
						justifyContent: 'center'
					}}
				>
					<Typography
						variant="caption"
						color="text.secondary"
					>
						Estimated Labor Cost
					</Typography>
					<Typography sx={{ fontWeight: 700, fontSize: 16 }}>{fmtCurrency(estCost)}</Typography>
				</Box>
			</div>

			<TextField
				label="Instructions / Notes"
				value={notes}
				onChange={(e) => setNotes(e.target.value)}
				multiline
				minRows={2}
			/>
		</FormDialog>
	);
}

/* ───────────────────────── 1b. Quick Assign Worker Dialog (from Operations Hub) ───────────────────────── */
export function QuickAssignWorkerDialog({
	open,
	initialOrderId,
	onClose
}: {
	open: boolean;
	initialOrderId?: number | null;
	onClose: () => void;
}) {
	const { data: ordersList = [], isLoading: ordersLoading } = useJobWorkOrders();
	const activeOrders = useMemo(
		() => ordersList.filter((o) => o.status === 'pending' || o.status === 'in_progress'),
		[ordersList]
	);
	const [selectedOrderId, setSelectedOrderId] = useState<number | null>(initialOrderId ?? null);
	const { data: orderDetail, isLoading: detailLoading } = useJobWorkOrder(open && selectedOrderId ? selectedOrderId : 0);

	const {
		data: rawWorkers = [],
		isLoading: workersLoading,
		refetch: refetchWorkers
	} = useJobWorkers();
	const {
		data: rawTypes = [],
		isLoading: typesLoading,
		refetch: refetchTypes
	} = useJobWorkTypes();
	const create = useCreateAssignment();

	const activeStage = useMemo(
		() => orderDetail?.stages.find((s) => s.status === 'ready' || s.status === 'in_progress') ?? null,
		[orderDetail]
	);

	const allWorkers = useMemo(() => (Array.isArray(rawWorkers) ? rawWorkers : []), [rawWorkers]);
	const allTypes = useMemo(() => (Array.isArray(rawTypes) ? rawTypes : []), [rawTypes]);

	const eligibleWorkers = useMemo(
		() =>
			activeStage
				? allWorkers.filter(
						(w) =>
							w.is_active &&
							(!(w.categories && w.categories.length) || w.categories.includes(activeStage.category))
					)
				: [],
		[allWorkers, activeStage]
	);
	const eligibleTypes = useMemo(
		() => (activeStage ? allTypes.filter((t) => t.is_active && t.category === activeStage.category) : []),
		[allTypes, activeStage]
	);

	const planned = Number(activeStage?.planned_qty ?? orderDetail?.qty_for_job_work ?? 0);
	const alreadyAssigned = Number(activeStage?.assigned_total ?? 0);
	const remaining = Math.max(0, planned - alreadyAssigned);

	const [workerId, setWorkerId] = useState<number | null>(null);
	const [typeId, setTypeId] = useState<number | null>(null);
	const [qty, setQty] = useState('');
	const [rate, setRate] = useState('');
	const [rateSource, setRateSource] = useState('');
	const [assignedDate, setAssignedDate] = useState(todayStr());
	const [dueDate, setDueDate] = useState('');
	const [notes, setNotes] = useState('');

	useEffect(() => {
		if (open) {
			setSelectedOrderId(initialOrderId ?? null);
			setWorkerId(null);
			setTypeId(null);
			setQty('');
			setRate('');
			setRateSource('');
			setAssignedDate(todayStr());
			setDueDate('');
			setNotes('');
			refetchWorkers();
			refetchTypes();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, initialOrderId]);

	const activeStageId = activeStage?.id ?? null;

	useEffect(() => {
		if (open && activeStage) {
			setWorkerId(null);
			setTypeId(eligibleTypes.length === 1 ? (eligibleTypes[0].id ?? null) : null);
			setQty(remaining > 0 ? String(remaining) : '');
			setRate('');
			setRateSource('');
			setDueDate(activeStage.due_date ?? orderDetail?.due_date ?? '');
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, activeStageId]);

	useEffect(() => {
		if (open && activeStageId && typeId === null && eligibleTypes.length === 1 && eligibleTypes[0].id) {
			setTypeId(eligibleTypes[0].id);
		}
	}, [open, activeStageId, typeId, eligibleTypes]);

	useEffect(() => {
		let cancelled = false;
		if (!open || !workerId || !typeId) return;
		jobworkOperationsApi
			.currentWorkerRate(workerId, typeId)
			.then((res) => {
				if (!cancelled) {
					setRate(String(res.rate ?? ''));
					setRateSource(res.source === 'worker_rate' ? 'Worker special rate' : 'Work type default rate');
				}
			})
			.catch(() => {
				/* ignore rate lookup error */
			});
		return () => {
			cancelled = true;
		};
	}, [open, workerId, typeId]);

	const submit = async () => {
		if (!activeStage) {
			enqueueSnackbar('Select an active Job Work Order with an open stage', { variant: 'warning' });
			return;
		}
		if (!workerId || !typeId || !qty || Number(qty) <= 0) {
			enqueueSnackbar('Select worker, work type, and a positive quantity', { variant: 'warning' });
			return;
		}
		try {
			await create.mutateAsync({
				stage: activeStage.id,
				worker: workerId,
				job_type: typeId,
				assigned_qty: qty,
				rate: rate === '' ? undefined : rate,
				assigned_date: assignedDate || todayStr(),
				due_date: dueDate || null,
				notes
			});
			enqueueSnackbar(`Worker assigned to ${orderDetail?.order_number} · ${activeStage.category_name}`, {
				variant: 'success'
			});
			onClose();
		} catch (e) {
			await fail(e);
		}
	};

	const estCost = Number(qty || 0) * Number(rate || 0);
	const qtyNum = Number(qty || 0);
	const qtyExceeds = Boolean(activeStage && (remaining > 0 ? qtyNum > remaining : qtyNum > 0));
	const canSubmit = Boolean(activeStage && workerId && typeId && qtyNum > 0 && qtyNum <= remaining);

	return (
		<FormDialog
			open={open}
			title="Assign Job Worker"
			submitLabel="Assign Job Worker"
			saving={create.isPending}
			submitDisabled={!canSubmit}
			onClose={onClose}
			onSubmit={submit}
			maxWidth="sm"
		>
			<Autocomplete
				options={activeOrders}
				loading={ordersLoading}
				noOptionsText="No open Job Work Orders found — create one first"
				getOptionLabel={(o) =>
					`${o.order_number} · ${o.product_name}${o.customer_name ? ` (${o.customer_name})` : ''}${o.current_stage ? ` — ${o.current_stage}` : ''}`
				}
				isOptionEqualToValue={(a, b) => a.id === b.id}
				value={activeOrders.find((o) => o.id === selectedOrderId) ?? null}
				onChange={(_, v) => setSelectedOrderId(v?.id ?? null)}
				renderInput={(p) => (
					<TextField
						{...p}
						label="1. Select Job Work Order *"
						placeholder="Pick an active job work order..."
					/>
				)}
			/>

			{selectedOrderId && !detailLoading && !activeStage && (
				<Alert severity="warning">
					This order has no Ready / In-Progress stage available for assignment.
				</Alert>
			)}

			{activeStage && (
				<>
					<Alert severity="info">
						Active Stage: <b>{activeStage.category_name}</b> · Planned:{' '}
						<b>
							{fmtQty(planned)} {activeStage.uom_code ?? orderDetail?.uom_code ?? ''}
						</b>{' '}
						· Remaining: <b>{fmtQty(remaining)}</b>
					</Alert>

					{remaining <= 0 && (
						<Alert severity="warning">
							Full planned quantity for this stage is already assigned.
						</Alert>
					)}

					<Autocomplete
						options={eligibleWorkers}
						loading={workersLoading}
						noOptionsText={`No active external warehouses (job workers) for "${activeStage.category_name}"`}
						getOptionLabel={(o) => `${o.worker_code ?? ''} · ${o.name}${o.city ? ` (${o.city})` : ''}`}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						value={eligibleWorkers.find((w) => w.id === workerId) ?? null}
						onChange={(_, v) => setWorkerId(v?.id ?? null)}
						renderInput={(p) => (
							<TextField
								{...p}
								label="2. Job Worker *"
								placeholder="Pick an external warehouse (job worker)..."
							/>
						)}
					/>

					<Autocomplete
						options={eligibleTypes}
						loading={typesLoading}
						noOptionsText={`No active work types for "${activeStage.category_name}"`}
						getOptionLabel={(o) =>
							`${o.code} · ${o.name} (₹${fmtQty(o.default_rate, 4)} / ${o.uom_code ?? ''})`
						}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						value={eligibleTypes.find((t) => t.id === typeId) ?? null}
						onChange={(_, v) => setTypeId(v?.id ?? null)}
						renderInput={(p) => (
							<TextField
								{...p}
								label="3. Select Job Work Type *"
								placeholder="Pick a job work type..."
							/>
						)}
					/>

					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<TextField
							label={`Assigned Qty (${activeStage.uom_code ?? orderDetail?.uom_code ?? ''}) *`}
							type="number"
							value={qty}
							error={qtyExceeds}
							helperText={
								qtyExceeds
									? `Max assignable for this stage is ${fmtQty(remaining)}`
									: `Remaining: ${fmtQty(remaining)}`
							}
							onChange={(e) => setQty(e.target.value)}
							slotProps={{ htmlInput: { min: 0, max: remaining, step: '0.0001' } }}
						/>
						<TextField
							label="Rate (₹ / unit)"
							type="number"
							value={rate}
							onChange={(e) => {
								setRate(e.target.value);
								setRateSource('Manual override');
							}}
							helperText={rateSource || 'Auto-fills from Worker Rate master'}
							slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
						/>
					</div>

					<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
						<TextField
							label="Assigned Date *"
							type="date"
							value={assignedDate}
							onChange={(e) => setAssignedDate(e.target.value)}
							slotProps={{ inputLabel: { shrink: true } }}
						/>
						<TextField
							label="Due Date"
							type="date"
							value={dueDate}
							onChange={(e) => setDueDate(e.target.value)}
							slotProps={{ inputLabel: { shrink: true } }}
						/>
						<Box
							sx={{
								p: 1.5,
								borderRadius: 2,
								bgcolor: 'action.hover',
								display: 'flex',
								flexDirection: 'column',
								justifyContent: 'center'
							}}
						>
							<Typography
								variant="caption"
								color="text.secondary"
							>
								Est. Labor Cost
							</Typography>
							<Typography sx={{ fontWeight: 700, fontSize: 16 }}>{fmtCurrency(estCost)}</Typography>
						</Box>
					</div>

					<TextField
						label="Instructions / Notes"
						value={notes}
						onChange={(e) => setNotes(e.target.value)}
						multiline
						minRows={2}
					/>
				</>
			)}
		</FormDialog>
	);
}

/* ───────────────────────── 2. Issue Material (Outward DC) Dialog ───────────────────────── */
type IssueLineForm = {
	product: number | null;
	uom: number | null;
	qty: string;
	rolls_issued: string;
	pullers_issued: string;
	deduction_rate: string;
	bomHint?: string;
};

const EMPTY_ISSUE_LINE: IssueLineForm = {
	product: null,
	uom: null,
	qty: '',
	rolls_issued: '0',
	pullers_issued: '0',
	deduction_rate: '0'
};

export function IssueMaterialDialog({
	open,
	assignment,
	jobSheet,
	onClose
}: {
	open: boolean;
	assignment: JobWorkAssignment | null;
	jobSheet?: JobWorkJobSheet | null;
	onClose: () => void;
}) {
	const navigate = useNavigate();
	const assignmentMode = assignment?.job_work_mode === 'internal' ? 'internal' : assignment?.job_work_mode === 'external' ? 'external' : undefined;
	// Materials are always provided from our own in-house warehouses — never check external warehouse stock
	const {
		data: rawWarehouses = [],
		isLoading: warehousesLoading,
		isError: warehousesError,
		refetch: refetchWarehouses
	} = useWarehousesMinimal('internal');
	const { data: rawProducts = [], isLoading: productsLoading, refetch: refetchProducts } = useProducts();
	const { data: rawUoms = [], isLoading: uomsLoading, refetch: refetchUoms } = useUoms();
	const { data: dcPage, isLoading: dcLoading } = useJobWorkDCPage({});
	const create = useCreateIssue();

	const warehouses = useMemo(
		() =>
			Array.isArray(rawWarehouses)
				? (rawWarehouses as WhOpt[]).filter((w) => w.warehouse_type !== 'external')
				: [],
		[rawWarehouses]
	);
	const products = useMemo(
		() => (Array.isArray(rawProducts) ? (rawProducts as Product[]) : []),
		[rawProducts]
	);
	const uoms = useMemo(
		() => (Array.isArray(rawUoms) ? (rawUoms as UnitOfMeasure[]) : []),
		[rawUoms]
	);

	const deliveryChallans = useMemo(() => {
		const raw = (dcPage as { results?: { id: number; dc_number: string; supplier_name?: string }[] } | undefined)
			?.results;
		return Array.isArray(raw) ? raw : [];
	}, [dcPage]);

	const [warehouseId, setWarehouseId] = useState<number | null>(null);
	const [issueDate, setIssueDate] = useState(todayStr());
	const [expectedReturnDate, setExpectedReturnDate] = useState('');
	const [transportName, setTransportName] = useState('');
	const [lrNumber, setLrNumber] = useState('');
	const [vehicleNumber, setVehicleNumber] = useState('');
	const [driverName, setDriverName] = useState('');
	const [deliveryChallanId, setDeliveryChallanId] = useState<number | null>(null);
	const [remarks, setRemarks] = useState('');
	const [lines, setLines] = useState<IssueLineForm[]>([{ ...EMPTY_ISSUE_LINE }]);
	const [deferInventoryUpdate, setDeferInventoryUpdate] = useState(true);
	const [formError, setFormError] = useState<string | null>(null);
	const [postedIssue, setPostedIssue] = useState<{ id: number; issue_number: string; issue_date: string } | null>(
		null
	);

	const pickDefaultWarehouse = (list: WhOpt[]) => {
		// Always pick user's own internal warehouse (never external workshop)
		return (
			list.find((w) => w.code?.toUpperCase() === 'INT-RAW')?.id ??
			list.find((w) => w.warehouse_type === 'internal')?.id ??
			list.find((w) => w.code?.toUpperCase() === 'MAIN')?.id ??
			list[0]?.id ??
			null
		);
	};

	const {
		data: rawWhStock = [],
		isLoading: stockLoading,
		refetch: refetchWhStock
	} = useWarehouseStockSummary(open ? warehouseId : null);

	// Fetch the active BOM for THIS specific assignment row's product so only its raw materials appear
	const { data: bomPage, isLoading: bomLoading } = useQuery({
		queryKey: ['jobwork', 'issue-bom', assignment?.product_id ?? 0],
		queryFn: () => bomApi.getBOMsList({ item: assignment!.product_id, is_active: true, page_size: 5 }),
		enabled: open && !!assignment?.product_id
	});

	const activeBom = useMemo(() => {
		const list = bomPage?.results ?? [];
		return list.find((b) => b.is_active) ?? list[0] ?? null;
	}, [bomPage]);

	const inStockRows = useMemo(
		() => (Array.isArray(rawWhStock) ? rawWhStock.filter((s) => Number(s.quantity) > 0) : []),
		[rawWhStock]
	);

	const { data: statusInfo } = useJobWorkStatus();
	const isAdmin = !!statusInfo?.is_admin;
	const [customMode, setCustomMode] = useState(false);
	const [forceIssue, setForceIssue] = useState(false);
	const [forceReason, setForceReason] = useState('');

	const stockByProduct = useMemo(() => {
		const map = new Map<
			number,
			{ qty: number; uom: number; uom_code: string; product_name: string; product_code: string }
		>();
		for (const row of inStockRows) {
			const q = Number(row.quantity);
			const existing = map.get(row.product);
			if (!existing || q > existing.qty) {
				map.set(row.product, {
					qty: q,
					uom: row.uom,
					uom_code: row.uom_code,
					product_name: row.product_name,
					product_code: row.product_code
				});
			}
		}
		return map;
	}, [inStockRows]);

	const stockByProductUom = useMemo(() => {
		const map = new Map<string, number>();
		for (const row of inStockRows) {
			map.set(`${row.product}:${row.uom}`, Number(row.quantity));
		}
		return map;
	}, [inStockRows]);

	const stockedUomsByProduct = useMemo(() => {
		const map = new Map<number, UnitOfMeasure[]>();
		for (const row of inStockRows) {
			const matchedUom = uoms.find((u) => u.id === row.uom);
			if (!matchedUom) continue;
			const list = map.get(row.product) ?? [];
			if (!list.some((u) => u.id === matchedUom.id)) {
				list.push(matchedUom);
				map.set(row.product, list);
			}
		}
		return map;
	}, [inStockRows, uoms]);

	// IDs belonging specifically to THIS row: its Cutting Job Sheet lines, its active BOM raw materials, and its own WIP item
	const rowSpecificProductIds = useMemo(() => {
		const ids = new Set<number>();
		for (const l of jobSheet?.lines ?? []) {
			if (l.product) ids.add(l.product);
		}
		for (const bi of activeBom?.bom_items ?? []) {
			if (bi.raw_material) ids.add(bi.raw_material);
		}
		if (assignment?.product_id) {
			ids.add(assignment.product_id);
		}
		return ids;
	}, [jobSheet, activeBom, assignment?.product_id]);

	// Strictly show ONLY THIS row's materials that are currently in stock in the selected warehouse
	// (when Admin enables Force Issue, allow this row's BOM/order products even when stock is 0)
	const materialOptions = useMemo(() => {
		if (!warehouseId) return [];
		const allowUnstocked = isAdmin && forceIssue;
		const pool = allowUnstocked ? products : products.filter((p) => stockByProduct.has(p.id));
		if (rowSpecificProductIds.size === 0) return pool;
		const rowMatched = pool.filter((p) => rowSpecificProductIds.has(p.id));
		const hasBomOrSheet = (jobSheet?.lines?.length ?? 0) > 0 || (activeBom?.bom_items?.length ?? 0) > 0;
		return hasBomOrSheet ? rowMatched : rowMatched.length > 0 ? rowMatched : pool;
	}, [products, warehouseId, stockByProduct, rowSpecificProductIds, jobSheet, activeBom, isAdmin, forceIssue]);

	const assignmentId = assignment?.id ?? null;
	const autoFilledKeyRef = useRef<string | null>(null);

	useEffect(() => {
		if (open && assignment) {
			setWarehouseId(pickDefaultWarehouse(warehouses));
			setIssueDate(todayStr());
			setExpectedReturnDate(assignment.due_date ?? '');
			setTransportName('');
			setLrNumber('');
			setVehicleNumber('');
			setDriverName('');
			setDeliveryChallanId(null);
			setRemarks('');
			setLines([]);
			setCustomMode(false);
			setForceIssue(false);
			setForceReason('');
			setFormError(null);
			setPostedIssue(null);
			autoFilledKeyRef.current = null;
			refetchWarehouses();
			refetchProducts();
			refetchUoms();
		} else if (!open) {
			autoFilledKeyRef.current = null;
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, assignmentId]);

	// Auto-select default warehouse (prefer MAIN) once warehouses finish loading
	useEffect(() => {
		if (open && assignmentId && warehouseId === null && warehouses.length > 0) {
			setWarehouseId(pickDefaultWarehouse(warehouses));
		}
	}, [open, assignmentId, warehouseId, warehouses]);

	// Refresh stock summary whenever warehouse changes while dialog is open
	useEffect(() => {
		if (open && warehouseId) {
			refetchWhStock();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, warehouseId]);

	// Auto-populate ONLY this particular row's exact BOM / Job Sheet / WIP items when opened, warehouse changes, or Admin toggles Force Issue
	useEffect(() => {
		if (!open || !assignment || !warehouseId || stockLoading || bomLoading) return;
		const allowUnstocked = isAdmin && forceIssue;
		const fillKey = `${assignment.id}:${warehouseId}:${activeBom?.id ?? 0}:${jobSheet?.id ?? 0}:${allowUnstocked ? 'F' : 'N'}`;
		if (autoFilledKeyRef.current === fillKey) return;

		const assignedQty = Number(assignment.assigned_qty || 0);
		const prefilled: IssueLineForm[] = [];

		const fallbackUomFor = (productId: number, preferredCode?: string): number | null => {
			if (preferredCode) {
				const byCode = uoms.find((u) => u.code?.toUpperCase() === preferredCode.toUpperCase());
				if (byCode) return byCode.id;
			}
			const prod = products.find((p) => p.id === productId);
			return prod?.base_uom ?? assignment.order_uom_id ?? uoms[0]?.id ?? null;
		};

		const inferTracking = (prodName: string, uomCode: string, qtyVal: number) => {
			const upperUom = (uomCode || '').toUpperCase();
			const lowerName = (prodName || '').toLowerCase();
			const isRoll = upperUom === 'ROLL' || upperUom === 'ROL';
			const isPuller = lowerName.includes('slider') || lowerName.includes('puller');
			return {
				rolls_issued: isRoll ? String(Number(qtyVal.toFixed(4))) : '0',
				pullers_issued: !isRoll && isPuller ? String(Number(qtyVal.toFixed(4))) : '0'
			};
		};

		// 1. Prefer Cutting Job Sheet lines for this stage
		if (jobSheet && jobSheet.lines.length > 0) {
			for (const l of jobSheet.lines) {
				const stocked = stockByProduct.get(l.product);
				if (!stocked && !allowUnstocked) continue;
				const req = Number(l.required_qty || 0);
				const safeQty = stocked
					? allowUnstocked
						? req > 0
							? req
							: stocked.qty
						: req > 0
							? Math.min(req, stocked.qty)
							: stocked.qty
					: req > 0
						? req
						: 1;
				const uomVal = stocked?.uom ?? fallbackUomFor(l.product, l.uom);
				if (!uomVal) continue;
				const uomCode = uoms.find((u) => u.id === uomVal)?.code ?? l.uom ?? '';
				const trk = inferTracking(l.product_name, uomCode, safeQty);
				prefilled.push({
					product: l.product,
					uom: uomVal,
					qty: String(Number(safeQty.toFixed(4))),
					rolls_issued: trk.rolls_issued,
					pullers_issued: trk.pullers_issued,
					deduction_rate: '0',
					bomHint: `Job Sheet: need ${fmtQty(req, 3)} ${uomCode} for ${fmtQty(assignedQty)} pcs`
				});
			}
		}

		// 2. Otherwise pre-fill from THIS row's active BOM raw materials
		if (prefilled.length === 0 && activeBom && activeBom.bom_items.length > 0) {
			for (const bi of activeBom.bom_items) {
				const stockedList = stockedUomsByProduct.get(bi.raw_material) ?? [];
				const matchingBomStockUom = bi.uom
					? stockedList.find((u) => u.code?.toUpperCase() === bi.uom.toUpperCase())
					: undefined;
				const stocked = stockByProduct.get(bi.raw_material);
				if (!stocked && !allowUnstocked) continue;

				const uomVal = matchingBomStockUom?.id ?? stocked?.uom ?? fallbackUomFor(bi.raw_material, bi.uom);
				if (!uomVal) continue;
				const exactAvail = stockByProductUom.get(`${bi.raw_material}:${uomVal}`) ?? stocked?.qty ?? 0;

				const perUnit = Number(bi.weight_grams || 0);
				const needed = perUnit > 0 && assignedQty > 0 ? perUnit * assignedQty : 1;
				const safeQty = exactAvail > 0 && !allowUnstocked ? Math.min(needed, exactAvail) : needed;
				const uomCode = uoms.find((u) => u.id === uomVal)?.code ?? bi.uom ?? '';
				const trk = inferTracking(bi.raw_material_name || '', uomCode, safeQty);
				const inp = Number(bi.input_qty ?? 0);
				const out = Number(bi.output_pieces ?? 0);
				const waste = Number(bi.wastage_percent ?? 0);
				const formulaStr =
					inp > 0 && out > 0
						? `BOM (${fmtQty(inp, 2)} ${bi.uom} → ${fmtQty(out, 0)} pcs${waste > 0 ? `, +${waste}% waste` : ''}): need ${fmtQty(needed, 3)} ${uomCode}`
						: `BOM: need ${fmtQty(needed, 3)} ${uomCode}`;
				prefilled.push({
					product: bi.raw_material,
					uom: uomVal,
					qty: String(Number(safeQty.toFixed(4))),
					rolls_issued: trk.rolls_issued,
					pullers_issued: trk.pullers_issued,
					deduction_rate: '0',
					bomHint: formulaStr
				});
			}
		}

		// 3. Otherwise pre-fill THIS row's own product (stocked in WIP, or unstocked when Admin forces)
		if (prefilled.length === 0 && assignment.product_id) {
			const selfStock = stockByProduct.get(assignment.product_id);
			if (selfStock || allowUnstocked) {
				const baseQty = assignedQty > 0 ? assignedQty : selfStock?.qty ?? 1;
				const safeQty = selfStock && !allowUnstocked ? Math.min(baseQty, selfStock.qty) : baseQty;
				const uomVal = selfStock?.uom ?? fallbackUomFor(assignment.product_id);
				if (uomVal) {
					prefilled.push({
						product: assignment.product_id,
						uom: uomVal,
						qty: String(Number(safeQty.toFixed(4))),
						rolls_issued: '0',
						pullers_issued: '0',
						deduction_rate: '0'
					});
				}
			}
		}

		setLines(prefilled);
		setCustomMode(false);
		autoFilledKeyRef.current = fillKey;
	}, [open, assignment, warehouseId, stockLoading, bomLoading, jobSheet, activeBom, stockByProduct, stockedUomsByProduct, stockByProductUom, isAdmin, forceIssue, products, uoms]);

	if (!assignment) return null;

	const fillFromSheet = () => {
		if (!jobSheet || !jobSheet.lines.length) return;
		setFormError(null);
		const inStockLines: IssueLineForm[] = [];
		let skippedCount = 0;
		for (const l of jobSheet.lines) {
			const stocked = stockByProduct.get(l.product);
			if (!stocked) {
				skippedCount += 1;
				continue;
			}
			const reqQty = Number(l.required_qty || 0);
			const safeQty = reqQty > 0 ? Math.min(reqQty, stocked.qty) : stocked.qty;
			inStockLines.push({
				product: l.product,
				uom: stocked.uom,
				qty: String(safeQty),
				rolls_issued: stocked.uom_code?.toUpperCase() === 'ROLL' ? String(safeQty) : '0',
				pullers_issued: '0',
				deduction_rate: '0'
			});
		}
		if (inStockLines.length === 0) {
			enqueueSnackbar(
				`None of the Cutting Job Sheet BOM items have stock in ${selectedWarehouseObj?.name ?? 'this warehouse'}. Try switching Source Warehouse (e.g. MAIN).`,
				{ variant: 'info' }
			);
			return;
		}
		setLines(inStockLines);
		enqueueSnackbar(
			skippedCount > 0
				? `Populated ${inStockLines.length} in-stock BOM line(s) (${skippedCount} BOM item(s) had 0 stock in this warehouse).`
				: `Populated ${inStockLines.length} BOM line(s) from Cutting Job Sheet`,
			{ variant: 'info' }
		);
	};

	const updateLine = (idx: number, patch: Partial<IssueLineForm>) => {
		setFormError(null);
		setLines((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
	};

	// Track cumulative requested qty per (product, uom) across lines so duplicate rows cannot exceed stock
	const requestedByProductUom = new Map<string, number>();
	for (const l of lines) {
		if (l.product && l.uom && Number(l.qty) > 0) {
			const k = `${l.product}:${l.uom}`;
			requestedByProductUom.set(k, (requestedByProductUom.get(k) ?? 0) + Number(l.qty));
		}
	}

	const validLines = lines.filter((l) => l.product && l.uom && Number(l.qty) > 0);
	const hasInsufficientLine = validLines.some((l) => {
		const avail = stockByProductUom.get(`${l.product}:${l.uom}`) ?? 0;
		const totalReq = requestedByProductUom.get(`${l.product}:${l.uom}`) ?? 0;
		return totalReq > avail;
	});
	const adminForceActive = isAdmin && forceIssue;
	const deferActive = assignmentMode === 'external' && deferInventoryUpdate;
	const canSubmit = Boolean(
		warehouseId &&
			!stockLoading &&
			validLines.length > 0 &&
			(deferActive || !hasInsufficientLine || (adminForceActive && forceReason.trim().length > 0))
	);

	const submit = async () => {
		setFormError(null);
		if (!canSubmit || !warehouseId) return;
		try {
			const created = await create.mutateAsync({
				assignment: assignment.id,
				warehouse: warehouseId,
				issue_date: issueDate,
				expected_return_date: expectedReturnDate || null,
				transport_name: transportName,
				lr_number: lrNumber,
				vehicle_number: vehicleNumber,
				driver_name: driverName,
				delivery_challan: deliveryChallanId,
				remarks,
				...(deferActive ? { defer_inventory_update: true } : {}),
				...(adminForceActive ? { force_issue: true, force_reason: forceReason.trim() } : {}),
				lines: validLines.map((l) => ({
					product: l.product!,
					uom: l.uom!,
					qty: l.qty,
					rolls_issued: l.rolls_issued || '0',
					pullers_issued: l.pullers_issued || '0',
					deduction_rate: l.deduction_rate || '0'
				}))
			});
			enqueueSnackbar(
				deferActive
					? `Outward Material Issue DC ${created.issue_number} posted (inventory update deferred until return)`
					: adminForceActive
						? `Forced Material Issue DC ${created.issue_number} posted`
						: `Outward Material Issue DC ${created.issue_number} posted & stock deducted`,
				{ variant: 'success' }
			);
			setPostedIssue({
				id: created.id,
				issue_number: created.issue_number,
				issue_date: created.issue_date
			});
		} catch (e) {
			const msg = await getErrorMessage(e);
			setFormError(msg);
			enqueueSnackbar(msg, { variant: 'error' });
		}
	};

	const hasNoMaterialSelected = lines.every((l) => !l.product);
	const selectedWarehouseObj = warehouses.find((w) => w.id === warehouseId) ?? null;

	if (postedIssue) {
		return (
			<FormDialog
				open={open}
				title={`Outward Delivery Challan Ready — ${postedIssue.issue_number}`}
				submitLabel="Print Outward DC Now"
				saving={false}
				onClose={onClose}
				onSubmit={() => {
					const issueId = postedIssue.id;
					onClose();
					navigate(`/apps/jobwork/print/issue/${issueId}`);
				}}
				maxWidth="sm"
			>
				<Alert
					severity="success"
					icon={<FuseSvgIcon size={20}>lucide:check-circle-2</FuseSvgIcon>}
				>
					<Typography sx={{ fontWeight: 700, mb: 0.5 }}>
						BOM Raw Materials Issued &amp; Outward DC {postedIssue.issue_number} Created!
					</Typography>
					<Typography variant="body2">
						Warehouse stock has been deducted for <b>{assignment.order_number}</b> ({assignment.worker_name}
						). Click <b>Print Outward DC Now</b> to print/save the Delivery Challan for dispatch, or click
						Cancel to return to the order.
					</Typography>
				</Alert>
			</FormDialog>
		);
	}

	return (
		<FormDialog
			open={open}
			title={`Issue BOM Raw Materials & Generate DC — ${assignment.worker_name}`}
			submitLabel={adminForceActive ? 'Force Issue & Generate DC' : 'Issue Materials & Generate DC'}
			saving={create.isPending}
			submitDisabled={!canSubmit}
			onClose={onClose}
			onSubmit={submit}
			maxWidth="md"
		>
			<Alert severity="info">
				Order <b>{assignment.order_number}</b> · Item <b>{assignment.product_name}</b> · Stage{' '}
				<b>{assignment.stage_name}</b> · Assigned:{' '}
				<b>
					{fmtQty(assignment.assigned_qty)} {assignment.uom_code}
				</b>
				. Pre-loaded with only this item’s default materials from the selected warehouse.
			</Alert>

			{formError && (
				<Alert
					severity="error"
					onClose={() => setFormError(null)}
				>
					{formError}
				</Alert>
			)}

			{!warehousesLoading && warehouses.length === 0 && (
				<Alert severity="warning">
					No active warehouses found. Create a warehouse in Inventory → Warehouses first.
				</Alert>
			)}

			<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
				<Autocomplete
					options={warehouses}
					loading={warehousesLoading}
					slotProps={{ popper: { sx: { zIndex: 10050 } } }}
					noOptionsText={
						warehousesError ? 'Could not load warehouses' : 'No active warehouses found'
					}
					getOptionLabel={formatWhOption}
					isOptionEqualToValue={(a, b) => a.id === b.id}
					value={selectedWarehouseObj}
					onChange={(_, v) => {
						setFormError(null);
						setWarehouseId(v?.id ?? null);
					}}
					renderInput={(p) => (
						<TextField
							{...p}
							label="Issue From (Own In-House Warehouse) *"
							placeholder="Choose your own warehouse..."
							helperText="Materials are provided from your side — external warehouse stock is not checked"
						/>
					)}
				/>
				<TextField
					label="Issue Date *"
					type="date"
					value={issueDate}
					onChange={(e) => setIssueDate(e.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
				<TextField
					label="Expected Return Date"
					type="date"
					value={expectedReturnDate}
					onChange={(e) => setExpectedReturnDate(e.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
			</div>

			{assignmentMode === 'external' && (
				<Box
					sx={{
						px: 1.5,
						py: 0.75,
						borderRadius: 2,
						border: '1px solid',
						borderColor: deferInventoryUpdate ? 'info.main' : 'divider',
						bgcolor: deferInventoryUpdate ? 'rgba(14,165,233,0.06)' : 'transparent'
					}}
				>
					<FormControlLabel
						control={
							<Checkbox
								size="small"
								checked={deferInventoryUpdate}
								onChange={(e) => setDeferInventoryUpdate(e.target.checked)}
							/>
						}
						label={
							<Typography
								variant="body2"
								sx={{ fontWeight: 600 }}
							>
								Defer inventory stock update until challan return / GRN reconciliation (External Job
								Work)
							</Typography>
						}
					/>
				</Box>
			)}

			{isAdmin && (
				<Box
					sx={{
						p: 1.5,
						borderRadius: 2,
						border: '1px solid',
						borderColor: forceIssue ? 'warning.main' : 'divider',
						bgcolor: forceIssue ? 'rgba(245, 158, 11, 0.06)' : 'transparent'
					}}
				>
					<FormControlLabel
						control={
							<Checkbox
								size="small"
								color="warning"
								checked={forceIssue}
								onChange={(e) => setForceIssue(e.target.checked)}
							/>
						}
						label={
							<Typography
								variant="body2"
								sx={{ fontWeight: 700 }}
							>
								Admin Force Issue (allow issuing even when product / stock is not available)
							</Typography>
						}
					/>
					{forceIssue && (
						<TextField
							size="small"
							fullWidth
							required
							sx={{ mt: 1 }}
							label="Force Issue Reason *"
							placeholder="e.g. Stock arriving today afternoon — authorize worker dispatch immediately"
							value={forceReason}
							onChange={(e) => setForceReason(e.target.value)}
						/>
					)}
				</Box>
			)}

			{warehouseId && (stockLoading || bomLoading) && (
				<Alert severity="info">
					Loading default materials for <b>{assignment.product_name}</b> from{' '}
					<b>{selectedWarehouseObj?.name ?? 'selected warehouse'}</b>…
				</Alert>
			)}

			{warehouseId && !stockLoading && !bomLoading && lines.length === 0 && (
				<Alert
					severity="warning"
					action={
						isAdmin && !forceIssue ? (
							<Button
								size="small"
								color="inherit"
								onClick={() => setForceIssue(true)}
								sx={{ textTransform: 'none', whiteSpace: 'nowrap', fontWeight: 700 }}
							>
								Enable Force Issue
							</Button>
						) : materialOptions.length > 0 && !customMode ? (
							<Button
								size="small"
								color="inherit"
								onClick={() => {
									setCustomMode(true);
									setLines([{ ...EMPTY_ISSUE_LINE }]);
								}}
								sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
							>
								Add manually
							</Button>
						) : undefined
					}
				>
					None of the default materials for <b>{assignment.product_name}</b> are currently in stock in{' '}
					<b>{selectedWarehouseObj?.name ?? 'this warehouse'}</b>. Switch Source Warehouse (e.g. MAIN for raw
					materials or WIP for semi-finished stock)
					{isAdmin ? ', or enable Admin Force Issue above.' : '.'}
				</Alert>
			)}

			<Stack
				direction="row"
				justifyContent="space-between"
				alignItems="center"
				flexWrap="wrap"
				gap={1}
			>
				<Stack
					direction="row"
					spacing={1}
					alignItems="center"
					flexWrap="wrap"
				>
					<Typography sx={{ fontWeight: 700, fontSize: 14 }}>Default Materials for This Job Order</Typography>
					{activeBom?.bom_code && (
						<Chip
							size="small"
							color="primary"
							variant="outlined"
							label={`BOM ${activeBom.bom_code}`}
						/>
					)}
					{warehouseId && !stockLoading && !bomLoading && lines.length > 0 && (
						<Chip
							size="small"
							color="success"
							variant="outlined"
							label={`${lines.length} auto-selected from ${selectedWarehouseObj?.code ?? ''}`}
						/>
					)}
				</Stack>
				<Stack
					direction="row"
					spacing={1}
				>
					{jobSheet && jobSheet.lines.length > 0 && (
						<Button
							size="small"
							variant={hasNoMaterialSelected ? 'contained' : 'outlined'}
							color="secondary"
							disabled={!warehouseId || stockLoading}
							onClick={fillFromSheet}
							startIcon={<FuseSvgIcon size={15}>lucide:sparkles</FuseSvgIcon>}
							sx={{ textTransform: 'none' }}
						>
							Reset from Job Sheet ({jobSheet.lines.length})
						</Button>
					)}
					{warehouseId && materialOptions.length > 0 && (
						<Button
							size="small"
							variant={customMode ? 'contained' : 'text'}
							color="inherit"
							onClick={() => setCustomMode((prev) => !prev)}
							startIcon={<FuseSvgIcon size={15}>{customMode ? 'lucide:lock' : 'lucide:sliders-horizontal'}</FuseSvgIcon>}
							sx={{ textTransform: 'none' }}
						>
							{customMode ? 'Done customizing' : 'Change / Add material'}
						</Button>
					)}
					{customMode && (
						<Button
							size="small"
							variant="outlined"
							disabled={!warehouseId || materialOptions.length === 0}
							onClick={() => setLines((prev) => [...prev, { ...EMPTY_ISSUE_LINE }])}
							startIcon={<FuseSvgIcon size={15}>lucide:plus</FuseSvgIcon>}
							sx={{ textTransform: 'none' }}
						>
							Add line
						</Button>
					)}
				</Stack>
			</Stack>

			<Stack spacing={1.5}>
				{lines.map((line, idx) => {
					const prodStock = line.product ? stockByProduct.get(line.product) : undefined;
					const prodObj = line.product ? products.find((p) => p.id === line.product) : undefined;
					const stockedUoms = line.product ? (stockedUomsByProduct.get(line.product) ?? []) : [];
					const lineUomOptions = adminForceActive && stockedUoms.length === 0 ? uoms : stockedUoms;
					const exactStock =
						line.product && line.uom ? stockByProductUom.get(`${line.product}:${line.uom}`) : undefined;
					const availQty = exactStock ?? prodStock?.qty ?? 0;
					const availUom =
						(line.uom ? uoms.find((u) => u.id === line.uom)?.code : undefined) ?? prodStock?.uom_code ?? '';
					const totalReqForKey =
						line.product && line.uom ? (requestedByProductUom.get(`${line.product}:${line.uom}`) ?? 0) : 0;
					const qtyExceeds = Boolean(
						warehouseId && line.product && (Number(line.qty) > availQty || totalReqForKey > availQty)
					);
					const shortageForLine = Math.max(0, Number(line.qty || 0) - availQty);
					const displayCode = prodObj?.product_code ?? prodStock?.product_code ?? '';
					const displayName =
						prodObj?.name ?? prodStock?.product_name ?? assignment.product_name ?? 'Material';
					const showPicker = customMode || !line.product;

					return (
						<Paper
							key={idx}
							variant="outlined"
							sx={{ p: 1.5, borderRadius: 2 }}
						>
							<div className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-center">
								{showPicker ? (
									<>
										<Box className="sm:col-span-4">
											<Autocomplete
												size="small"
												disabled={!warehouseId}
												options={materialOptions}
												loading={productsLoading || (!!warehouseId && stockLoading)}
												slotProps={{ popper: { sx: { zIndex: 10050 } } }}
												noOptionsText={
													warehouseId
														? `No in-stock materials in ${selectedWarehouseObj?.code ?? 'this warehouse'}`
														: 'Select Source Warehouse first'
												}
												getOptionLabel={(o) => {
													const st = warehouseId ? stockByProduct.get(o.id) : undefined;
													return st
														? `${o.product_code ?? ''} · ${o.name} (Avail: ${fmtQty(st.qty)} ${st.uom_code})`
														: `${o.product_code ?? ''} · ${o.name} (Out of stock)`;
												}}
												isOptionEqualToValue={(a, b) => a.id === b.id}
												value={materialOptions.find((p) => p.id === line.product) ?? null}
												onChange={(_, v) => {
													const stocked = v ? stockByProduct.get(v.id) : undefined;
													updateLine(idx, {
														product: v?.id ?? null,
														uom: stocked?.uom ?? (adminForceActive ? (v?.base_uom ?? uoms[0]?.id ?? null) : null)
													});
												}}
												renderInput={(p) => (
													<TextField
														{...p}
														label={adminForceActive ? 'Material *' : 'Material (in stock) *'}
														placeholder={
															warehouseId
																? 'Pick material...'
																: 'Select Source Warehouse first...'
														}
													/>
												)}
											/>
										</Box>
										<Box className="sm:col-span-2">
											<Autocomplete
												size="small"
												disabled={!line.product}
												options={lineUomOptions}
												loading={uomsLoading}
												slotProps={{ popper: { sx: { zIndex: 10050 } } }}
												noOptionsText="Pick material first"
												getOptionLabel={(o) => o.code}
												isOptionEqualToValue={(a, b) => a.id === b.id}
												value={lineUomOptions.find((u) => u.id === line.uom) ?? null}
												onChange={(_, v) => updateLine(idx, { uom: v?.id ?? null })}
												renderInput={(p) => (
													<TextField
														{...p}
														label="UOM *"
													/>
												)}
											/>
										</Box>
									</>
								) : (
									<Box className="sm:col-span-6">
										<Stack
											direction="row"
											spacing={1}
											alignItems="center"
											flexWrap="wrap"
										>
											{displayCode && (
												<Chip
													size="small"
													label={displayCode}
													variant="outlined"
													sx={{ fontWeight: 700, fontSize: 11 }}
												/>
											)}
											<Typography sx={{ fontWeight: 600, fontSize: 13.5 }}>
												{displayName}
											</Typography>
										</Stack>
										{line.bomHint && (
											<Typography
												variant="caption"
												color="primary.main"
												sx={{ fontWeight: 600, display: 'block', mt: 0.25 }}
											>
												{line.bomHint}
											</Typography>
										)}
										{warehouseId && (
											<Typography
												variant="caption"
												color={qtyExceeds ? 'warning.dark' : 'success.main'}
												sx={{ fontWeight: 600, display: 'block', mt: 0.25 }}
											>
												{qtyExceeds
													? adminForceActive
														? `Force Issue: ${fmtQty(availQty)} ${availUom} in ${selectedWarehouseObj?.code ?? 'WH'} · Shortage of ${fmtQty(shortageForLine)} ${availUom} will be logged`
														: `Max available in ${selectedWarehouseObj?.code ?? 'warehouse'} is ${fmtQty(availQty)} ${availUom}`
													: `In stock (${selectedWarehouseObj?.code ?? 'warehouse'}): ${fmtQty(availQty)} ${availUom}`}
											</Typography>
										)}
									</Box>
								)}
								<Box className="sm:col-span-2">
									<TextField
										size="small"
										label={availUom ? `Qty (${availUom}) *` : 'Qty *'}
										type="number"
										fullWidth
										disabled={!line.product}
										error={qtyExceeds && !adminForceActive}
										value={line.qty}
										onChange={(e) => updateLine(idx, { qty: e.target.value })}
										slotProps={{
											htmlInput: adminForceActive
												? { min: 0, step: '0.0001' }
												: { min: 0, max: availQty, step: '0.0001' }
										}}
									/>
								</Box>
								<Box className="sm:col-span-1">
									<TextField
										size="small"
										label="Rolls"
										type="number"
										fullWidth
										value={line.rolls_issued}
										onChange={(e) => updateLine(idx, { rolls_issued: e.target.value })}
									/>
								</Box>
								<Box className="sm:col-span-1">
									<TextField
										size="small"
										label="Pullers"
										type="number"
										fullWidth
										value={line.pullers_issued}
										onChange={(e) => updateLine(idx, { pullers_issued: e.target.value })}
									/>
								</Box>
								<Box className="sm:col-span-1">
									<TextField
										size="small"
										label="Ded ₹"
										type="number"
										fullWidth
										value={line.deduction_rate}
										onChange={(e) => updateLine(idx, { deduction_rate: e.target.value })}
									/>
								</Box>
								<Box className="sm:col-span-1 text-right">
									<IconButton
										size="small"
										color="error"
										disabled={lines.length === 1}
										onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
									>
										<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
									</IconButton>
								</Box>
							</div>
							{warehouseId && line.product && (showPicker || qtyExceeds) && (
								<Stack
									direction="row"
									spacing={1}
									alignItems="center"
									sx={{ mt: 0.75 }}
								>
									<Typography
										variant="caption"
										color={qtyExceeds ? 'warning.dark' : 'success.main'}
										sx={{ fontWeight: 600 }}
									>
										{qtyExceeds
											? `Max available in ${selectedWarehouseObj?.code ?? 'warehouse'} is ${fmtQty(availQty)} ${availUom} — reduce quantity to post.`
											: `Available in ${selectedWarehouseObj?.code ?? 'warehouse'}: ${fmtQty(availQty)} ${availUom}`}
									</Typography>
									{qtyExceeds && availQty > 0 && (
										<Button
											size="small"
											variant="text"
											onClick={() => updateLine(idx, { qty: String(availQty) })}
											sx={{ textTransform: 'none', minWidth: 0, py: 0, px: 0.75, fontSize: 11.5 }}
										>
											Use max ({fmtQty(availQty)})
										</Button>
									)}
								</Stack>
							)}
						</Paper>
					);
				})}
			</Stack>

			<Divider />
			<Typography sx={{ fontWeight: 700, fontSize: 13.5 }}>
				Dispatch / GST Challan & Legacy DC Link (Optional)
			</Typography>
			<div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
				<TextField
					size="small"
					label="Transport / Courier"
					value={transportName}
					onChange={(e) => setTransportName(e.target.value)}
				/>
				<TextField
					size="small"
					label="LR / Waybill No."
					value={lrNumber}
					onChange={(e) => setLrNumber(e.target.value)}
				/>
				<TextField
					size="small"
					label="Vehicle No."
					value={vehicleNumber}
					onChange={(e) => setVehicleNumber(e.target.value)}
				/>
				<TextField
					size="small"
					label="Driver Name"
					value={driverName}
					onChange={(e) => setDriverName(e.target.value)}
				/>
			</div>
			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
				<Autocomplete
					size="small"
					options={deliveryChallans}
					loading={dcLoading}
					noOptionsText="No Delivery Job Work Challans found"
					getOptionLabel={(o) => `${o.dc_number}${o.supplier_name ? ` · ${o.supplier_name}` : ''}`}
					isOptionEqualToValue={(a, b) => a.id === b.id}
					value={deliveryChallans.find((c) => c.id === deliveryChallanId) ?? null}
					onChange={(_, v) => setDeliveryChallanId(v?.id ?? null)}
					renderInput={(p) => (
						<TextField
							{...p}
							label="Link Delivery Job Work Challan (optional)"
						/>
					)}
				/>
				<TextField
					size="small"
					label="Remarks"
					value={remarks}
					onChange={(e) => setRemarks(e.target.value)}
				/>
			</div>
		</FormDialog>
	);
}

/* ───────────────────────── 3. Receive Material (Inward DC) Dialog ───────────────────────── */
export function ReceiveMaterialDialog({
	open,
	assignment,
	nextStage,
	onProceedNextStage,
	onClose
}: {
	open: boolean;
	assignment: JobWorkAssignment | null;
	nextStage?: { id: number; category_name: string } | null;
	onProceedNextStage?: (nextStageId: number, goodQty: number) => void;
	onClose: () => void;
}) {
	const assignmentMode =
		assignment?.job_work_mode === 'internal'
			? 'internal'
			: assignment?.job_work_mode === 'external'
				? 'external'
				: undefined;
	const {
		data: rawWarehouses = [],
		isLoading: warehousesLoading,
		isError: warehousesError,
		refetch: refetchWarehouses
	} = useWarehousesMinimal(assignmentMode);
	const { data: rawProducts = [], isLoading: productsLoading, refetch: refetchProducts } = useProducts();
	const { data: rawUoms = [], isLoading: uomsLoading, refetch: refetchUoms } = useUoms();
	const create = useCreateReceipt();

	const warehouses = useMemo(
		() => (Array.isArray(rawWarehouses) ? (rawWarehouses as WhOpt[]) : []),
		[rawWarehouses]
	);
	const products = useMemo(
		() => (Array.isArray(rawProducts) ? (rawProducts as Product[]) : []),
		[rawProducts]
	);
	const uoms = useMemo(
		() => (Array.isArray(rawUoms) ? (rawUoms as UnitOfMeasure[]) : []),
		[rawUoms]
	);

	const [warehouseId, setWarehouseId] = useState<number | null>(null);
	const [productId, setProductId] = useState<number | null>(null);
	const [uomId, setUomId] = useState<number | null>(null);
	const [receiptDate, setReceiptDate] = useState(todayStr());
	const [goodQty, setGoodQty] = useState('');
	const [damagedQty, setDamagedQty] = useState('0');
	const [missingQty, setMissingQty] = useState('0');
	const [damageDeductionRate, setDamageDeductionRate] = useState('0');
	const [missingDeductionRate, setMissingDeductionRate] = useState('0');
	const [damageNotes, setDamageNotes] = useState('');
	const [damageReport, setDamageReport] = useState('');
	const [damagePhoto, setDamagePhoto] = useState<File | null>(null);
	const [damagePhotoPreview, setDamagePhotoPreview] = useState<string | null>(null);
	const [wasteQty, setWasteQty] = useState('0');
	const [rejectedQty, setRejectedQty] = useState('0');
	const [rollsUsed, setRollsUsed] = useState('0');
	const [pullersUsed, setPullersUsed] = useState('0');
	const [remarks, setRemarks] = useState('');
	const [proceedNext, setProceedNext] = useState(true);

	const assignmentId = assignment?.id ?? null;

	const pickDefaultReceiveWarehouse = (list: WhOpt[]) => {
		return (
			list.find((w) => w.code?.toUpperCase() === 'INT-FG')?.id ??
			list.find((w) => w.code?.toUpperCase() === 'FG')?.id ??
			list.find((w) => w.code?.toUpperCase() === 'MAIN')?.id ??
			list[0]?.id ??
			null
		);
	};

	const handleDamagePhotoChange = (file: File | null) => {
		if (damagePhotoPreview) URL.revokeObjectURL(damagePhotoPreview);
		setDamagePhoto(file);
		setDamagePhotoPreview(file ? URL.createObjectURL(file) : null);
	};

	useEffect(() => {
		if (open && assignment) {
			setWarehouseId(pickDefaultReceiveWarehouse(warehouses));
			setProductId(assignment.product_id ?? null);
			setUomId(assignment.order_uom_id ?? null);
			setReceiptDate(todayStr());
			// Split Receipt mode: do NOT auto-fill full remaining qty; let user enter the exact split batch qty received
			setGoodQty('');
			setDamagedQty('0');
			setMissingQty('0');
			setDamageDeductionRate('0');
			setMissingDeductionRate('0');
			setDamageNotes('');
			setDamageReport('');
			handleDamagePhotoChange(null);
			setWasteQty('0');
			setRejectedQty('0');
			setRollsUsed('0');
			setPullersUsed('0');
			setRemarks('');
			setProceedNext(Boolean(nextStage));
			refetchWarehouses();
			refetchProducts();
			refetchUoms();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, assignmentId]);

	useEffect(() => {
		if (open && assignmentId && warehouseId === null && warehouses.length > 0) {
			setWarehouseId(pickDefaultReceiveWarehouse(warehouses));
		}
	}, [open, assignmentId, warehouseId, warehouses]);

	if (!assignment) return null;

	const nextSplitNum = (assignment.receipts_count ?? 0) + 1;
	const pendingNum = Number(assignment.pending_qty || 0);
	const g = Number(goodQty || 0);
	const dmg = Number(damagedQty || 0);
	const mis = Number(missingQty || 0);
	const dmgRate = Number(damageDeductionRate || 0);
	const misRate = Number(missingDeductionRate || 0);
	const w = Number(wasteQty || 0);
	const r = Number(rejectedQty || 0);
	const accountedThisBatch = g + dmg + mis;
	const remainingAfterSplit = Math.max(0, pendingNum - accountedThisBatch);
	const exceedsPending = accountedThisBatch > pendingNum + 0.0001;
	const totalOut = g + dmg + mis + w + r;
	const yieldPct = totalOut > 0 ? (g / totalOut) * 100 : 100;

	const grossValue = g * Number(assignment.rate || 0);
	const dmgDed = dmg * dmgRate;
	const misDed = mis * misRate;
	const totalDed = dmgDed + misDed;
	const netPayableEst = Math.max(0, grossValue - totalDed);

	const canReceive = assignment.can_receive_output !== false;
	const canSubmit = Boolean(canReceive && warehouseId && productId && uomId && totalOut > 0 && !exceedsPending);
	const willProceedNext = Boolean(proceedNext && nextStage && g > 0 && onProceedNextStage);

	const submit = async () => {
		if (!canSubmit || !warehouseId || !productId || !uomId) return;
		try {
			await create.mutateAsync({
				assignment: assignment.id,
				warehouse: warehouseId,
				output_product: productId,
				uom: uomId,
				receipt_date: receiptDate,
				good_qty: goodQty || '0',
				damaged_qty: damagedQty || '0',
				missing_qty: missingQty || '0',
				damage_deduction_rate: damageDeductionRate || '0',
				missing_deduction_rate: missingDeductionRate || '0',
				damage_notes: damageNotes,
				damage_report: damageReport,
				damage_photo: damagePhoto,
				waste_qty: wasteQty || '0',
				rejected_qty: rejectedQty || '0',
				rolls_used: rollsUsed || '0',
				pullers_used: pullersUsed || '0',
				remarks
			});
			enqueueSnackbar(
				willProceedNext && nextStage
					? `Split #${nextSplitNum} (${fmtQty(g)} ${assignment.uom_code}) received — proceeding immediately to ${nextStage.category_name}!`
					: remainingAfterSplit > 0
						? `Split Receive DC #${nextSplitNum} posted (${fmtQty(remainingAfterSplit)} ${assignment.uom_code} remaining for next split)`
						: `Final Split Receive DC #${nextSplitNum} posted — full order received!`,
				{ variant: 'success' }
			);
			onClose();
			if (willProceedNext && nextStage && onProceedNextStage) {
				onProceedNextStage(nextStage.id, g);
			}
		} catch (e) {
			await fail(e);
		}
	};

	return (
		<FormDialog
			open={open}
			title={`Split Receive DC #${nextSplitNum} — ${assignment.worker_name}`}
			submitLabel={
				willProceedNext && nextStage
					? `Post Split #${nextSplitNum} & Proceed to ${nextStage.category_name}`
					: `Post Split Receipt #${nextSplitNum}`
			}
			saving={create.isPending}
			submitDisabled={!canSubmit}
			onClose={onClose}
			onSubmit={submit}
			maxWidth="md"
		>
			{!canReceive && (
				<Alert severity="error">
					Only an <b>In-House Manager</b>, allocated <b>Warehouse Manager</b>, or <b>Admin</b> can receive
					out-product and verify damaged / missing items.
				</Alert>
			)}

			<Alert severity="info">
				<Stack
					direction={{ xs: 'column', sm: 'row' }}
					spacing={1}
					justifyContent="space-between"
					alignItems={{ xs: 'flex-start', sm: 'center' }}
					flexWrap="wrap"
				>
					<Box>
						<Chip
							size="small"
							color="primary"
							label={`Split Batch #${nextSplitNum}`}
							sx={{ mr: 1, height: 20, fontSize: 11, fontWeight: 700 }}
						/>
						Assigned: <b>{fmtQty(assignment.assigned_qty)}</b> · Received so far:{' '}
						<b>{fmtQty(assignment.received_qty)}</b>
						{Number(assignment.damaged_qty || 0) > 0 && (
							<>
								{' '}
								· Damaged: <b>{fmtQty(assignment.damaged_qty)}</b>
							</>
						)}
						{Number(assignment.missing_qty || 0) > 0 && (
							<>
								{' '}
								· Missing: <b>{fmtQty(assignment.missing_qty)}</b>
							</>
						)}{' '}
						· Remaining: <b>{fmtQty(assignment.pending_qty)} {assignment.uom_code}</b>
					</Box>
					{pendingNum > 0 && (
						<Stack
							direction="row"
							spacing={0.5}
							flexWrap="wrap"
							useFlexGap
						>
							<Chip
								size="small"
								variant="outlined"
								clickable
								label={`25% (${fmtQty(Math.round(pendingNum * 0.25))})`}
								onClick={() => setGoodQty(String(Math.max(1, Math.round(pendingNum * 0.25))))}
								sx={{ height: 22, fontSize: 11, fontWeight: 600 }}
							/>
							<Chip
								size="small"
								variant="outlined"
								clickable
								label={`50% (${fmtQty(Math.round(pendingNum * 0.5))})`}
								onClick={() => setGoodQty(String(Math.max(1, Math.round(pendingNum * 0.5))))}
								sx={{ height: 22, fontSize: 11, fontWeight: 600 }}
							/>
							<Chip
								size="small"
								variant="outlined"
								color="primary"
								clickable
								label={`Full Balance (${fmtQty(pendingNum)})`}
								onClick={() => setGoodQty(String(pendingNum))}
								sx={{ height: 22, fontSize: 11, fontWeight: 600 }}
							/>
						</Stack>
					)}
				</Stack>
			</Alert>

			{!warehousesLoading && warehouses.length === 0 && (
				<Alert severity="warning">
					No active warehouses found. Create a warehouse in Inventory → Warehouses first.
				</Alert>
			)}

			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
				<Autocomplete
					options={warehouses}
					loading={warehousesLoading}
					slotProps={{ popper: { sx: { zIndex: 10050 } } }}
					noOptionsText={
						warehousesError ? 'Could not load warehouses' : 'No active warehouses found'
					}
					getOptionLabel={formatWhOption}
					isOptionEqualToValue={(a, b) => a.id === b.id}
					value={warehouses.find((wh) => wh.id === warehouseId) ?? null}
					onChange={(_, v) => setWarehouseId(v?.id ?? null)}
					renderInput={(p) => (
						<TextField
							{...p}
							size="small"
							label="Receiving Warehouse *"
							placeholder="Choose warehouse..."
						/>
					)}
				/>
				<TextField
					size="small"
					label="Receipt Date *"
					type="date"
					value={receiptDate}
					onChange={(e) => setReceiptDate(e.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
			</div>

			<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
				<Box className="sm:col-span-2">
					<Autocomplete
						size="small"
						options={products}
						loading={productsLoading}
						slotProps={{ popper: { sx: { zIndex: 10050 } } }}
						noOptionsText="No products found"
						getOptionLabel={(o) => `${o.product_code ?? ''} · ${o.name}`}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						value={products.find((p) => p.id === productId) ?? null}
						onChange={(_, v) => {
							setProductId(v?.id ?? null);
							if (v?.base_uom) setUomId(v.base_uom);
						}}
						renderInput={(p) => (
							<TextField
								{...p}
								label="Output Product *"
							/>
						)}
					/>
				</Box>
				<Autocomplete
					size="small"
					options={uoms}
					loading={uomsLoading}
					slotProps={{ popper: { sx: { zIndex: 10050 } } }}
					noOptionsText="No units found"
					getOptionLabel={(o) => o.code}
					isOptionEqualToValue={(a, b) => a.id === b.id}
					value={uoms.find((u) => u.id === uomId) ?? null}
					onChange={(_, v) => setUomId(v?.id ?? null)}
					renderInput={(p) => (
						<TextField
							{...p}
							label="UOM *"
						/>
					)}
				/>
			</div>

			<Paper
				variant="outlined"
				sx={{ p: 1.75, borderRadius: 2.5 }}
			>
				<Stack
					direction="row"
					justifyContent="space-between"
					alignItems="center"
					flexWrap="wrap"
					gap={1}
					sx={{ mb: 1.5 }}
				>
					<Typography sx={{ fontWeight: 700, fontSize: 13.5 }}>
						Split Batch Qty &amp; Damage Inspection
					</Typography>
					<Chip
						size="small"
						color={remainingAfterSplit > 0 ? 'info' : 'success'}
						variant="outlined"
						label={
							remainingAfterSplit > 0
								? `Balance after this split: ${fmtQty(remainingAfterSplit)} ${assignment.uom_code}`
								: 'Completes full order qty'
						}
						sx={{ fontWeight: 700 }}
					/>
				</Stack>

				<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
					<TextField
						size="small"
						label={`Split #${nextSplitNum} Good Qty *`}
						placeholder={`Enter received qty (max ${fmtQty(pendingNum)})`}
						type="number"
						error={exceedsPending}
						value={goodQty}
						onChange={(e) => setGoodQty(e.target.value)}
						helperText="Enter only this split batch qty (added to stock & billed)"
						slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
					/>
					<TextField
						size="small"
						label="Damaged Qty"
						type="number"
						error={exceedsPending}
						value={damagedQty}
						onChange={(e) => setDamagedQty(e.target.value)}
						helperText="Defective pieces in this split"
						slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
					/>
					<TextField
						size="small"
						label="Missing / Short Qty"
						type="number"
						error={exceedsPending}
						value={missingQty}
						onChange={(e) => setMissingQty(e.target.value)}
						helperText="Unreturned / missing pieces"
						slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
					/>
				</div>

				{exceedsPending && (
					<Alert
						severity="error"
						sx={{ mt: 1.5, py: 0.25 }}
					>
						Good + Damaged + Missing ({fmtQty(accountedThisBatch)}) exceeds remaining assigned quantity (
						{fmtQty(pendingNum)}).
					</Alert>
				)}

				{(dmg > 0 || mis > 0) && (
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-3 mt-3">
						<TextField
							size="small"
							label="Damaged Deduction (₹ / unit)"
							type="number"
							disabled={dmg <= 0}
							value={damageDeductionRate}
							onChange={(e) => setDamageDeductionRate(e.target.value)}
							helperText={dmgDed > 0 ? `Deducts ${fmtCurrency(dmgDed)}` : 'Optional penalty per damaged pc'}
							slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
						/>
						<TextField
							size="small"
							label="Missing Deduction (₹ / unit)"
							type="number"
							disabled={mis <= 0}
							value={missingDeductionRate}
							onChange={(e) => setMissingDeductionRate(e.target.value)}
							helperText={misDed > 0 ? `Deducts ${fmtCurrency(misDed)}` : 'Optional penalty per missing pc'}
							slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
						/>
						<TextField
							size="small"
							label="Short Reason / Tag"
							placeholder="e.g. Shade mismatch, broken slider..."
							value={damageNotes}
							onChange={(e) => setDamageNotes(e.target.value)}
						/>
					</div>
				)}

				{/* Damage Report & Photo Upload */}
				<Box
					sx={{
						mt: 2,
						pt: 1.5,
						borderTop: '1px dashed',
						borderColor: 'divider'
					}}
				>
					<Typography
						variant="caption"
						color="text.secondary"
						sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.4, display: 'block', mb: 1 }}
					>
						Damage Report &amp; Photo Upload
					</Typography>
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<TextField
							size="small"
							multiline
							minRows={2}
							label="Damage Report (optional)"
							placeholder="Write detailed damage inspection report (defect type, batch, action taken)..."
							value={damageReport}
							onChange={(e) => setDamageReport(e.target.value)}
							fullWidth
						/>
						<Box
							sx={{
								p: 1.25,
								borderRadius: 2,
								border: '1px dashed',
								borderColor: damagePhoto ? 'warning.main' : 'divider',
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'space-between',
								gap: 1.5
							}}
						>
							<Box sx={{ minWidth: 0 }}>
								<Button
									component="label"
									size="small"
									variant="outlined"
									color="warning"
									startIcon={<FuseSvgIcon size={15}>lucide:camera</FuseSvgIcon>}
									sx={{ textTransform: 'none', fontWeight: 600 }}
								>
									{damagePhoto ? 'Change Damage Photo' : 'Upload Damage Photo'}
									<input
										type="file"
										hidden
										accept="image/*"
										onChange={(e) => handleDamagePhotoChange(e.target.files?.[0] ?? null)}
									/>
								</Button>
								<Typography
									variant="caption"
									color="text.secondary"
									sx={{ display: 'block', mt: 0.5 }}
									noWrap
								>
									{damagePhoto ? damagePhoto.name : 'Attach photo proof of damaged pieces (JPG / PNG)'}
								</Typography>
							</Box>
							{damagePhotoPreview && (
								<Stack
									direction="row"
									spacing={0.5}
									alignItems="center"
								>
									<Box
										component="img"
										src={damagePhotoPreview}
										alt="Damage preview"
										sx={{
											width: 52,
											height: 52,
											objectFit: 'cover',
											borderRadius: 1.5,
											border: '1px solid',
											borderColor: 'divider'
										}}
									/>
									<IconButton
										size="small"
										color="error"
										onClick={() => handleDamagePhotoChange(null)}
									>
										<FuseSvgIcon size={14}>lucide:x</FuseSvgIcon>
									</IconButton>
								</Stack>
							)}
						</Box>
					</div>
				</Box>
			</Paper>

			{/* Live Price & Payment Calculation Box */}
			<Paper
				variant="outlined"
				sx={{ p: 1.5, borderRadius: 2.5, bgcolor: 'rgba(16, 185, 129, 0.05)', borderColor: 'success.light' }}
			>
				<Stack
					direction="row"
					spacing={2}
					alignItems="center"
					justifyContent="space-between"
					flexWrap="wrap"
					useFlexGap
				>
					<YieldChip pct={yieldPct} />
					<Typography variant="body2">
						Gross (Good {fmtQty(g)} × {fmtCurrency(assignment.rate)}): <b>{fmtCurrency(grossValue)}</b>
					</Typography>
					{totalDed > 0 && (
						<Typography
							variant="body2"
							color="error.main"
						>
							Damaged/Missing Deduction: <b>−{fmtCurrency(totalDed)}</b>
						</Typography>
					)}
					<Typography
						variant="body2"
						color="success.dark"
						sx={{ fontWeight: 800 }}
					>
						Net Billable Payable: {fmtCurrency(netPayableEst)}
					</Typography>
				</Stack>
			</Paper>

			{nextStage && (
				<Paper
					variant="outlined"
					sx={{
						p: 1.5,
						borderRadius: 2.5,
						borderColor: proceedNext ? 'success.main' : 'divider',
						bgcolor: proceedNext ? 'rgba(34, 197, 94, 0.08)' : 'transparent'
					}}
				>
					<FormControlLabel
						control={
							<Checkbox
								size="small"
								color="success"
								checked={proceedNext}
								onChange={(e) => setProceedNext(e.target.checked)}
							/>
						}
						label={
							<Box>
								<Typography
									variant="body2"
									sx={{ fontWeight: 700, color: proceedNext ? 'success.dark' : 'text.primary' }}
								>
									Immediately proceed{' '}
									{g > 0 ? `${fmtQty(g)} ${assignment.uom_code}` : 'received qty'} to next process (
									{nextStage.category_name})
								</Typography>
								<Typography
									variant="caption"
									color="text.secondary"
									sx={{ display: 'block' }}
								>
									After posting this split receipt, automatically start {nextStage.category_name} for
									this batch without waiting for the remaining quantity.
								</Typography>
							</Box>
						}
						sx={{ alignItems: 'flex-start', m: 0 }}
					/>
				</Paper>
			)}

			<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
				<TextField
					size="small"
					label="Process Waste Qty"
					type="number"
					value={wasteQty}
					onChange={(e) => setWasteQty(e.target.value)}
					slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
				/>
				<TextField
					size="small"
					label="Rejected Qty"
					type="number"
					value={rejectedQty}
					onChange={(e) => setRejectedQty(e.target.value)}
					slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
				/>
				<TextField
					size="small"
					label="Rolls Used"
					type="number"
					value={rollsUsed}
					onChange={(e) => setRollsUsed(e.target.value)}
					slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
				/>
				<TextField
					size="small"
					label="Pullers Used"
					type="number"
					value={pullersUsed}
					onChange={(e) => setPullersUsed(e.target.value)}
					slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
				/>
			</div>

			<TextField
				size="small"
				label="Quality / Receipt Remarks"
				value={remarks}
				onChange={(e) => setRemarks(e.target.value)}
				multiline
				minRows={2}
			/>
		</FormDialog>
	);
}

/* ───────────────────────── 4. Cutting / Production Job Sheet Dialog ───────────────────────── */
export function JobSheetDialog({
	open,
	stage,
	onClose
}: {
	open: boolean;
	stage: JobWorkStage | null;
	onClose: () => void;
}) {
	const navigate = useNavigate();
	const generate = useGenerateJobSheet();
	const [cutLength, setCutLength] = useState('');
	const [zipEndType, setZipEndType] = useState<ZipEndType>('none');
	const [sheetDate, setSheetDate] = useState(todayStr());
	const [sheet, setSheet] = useState<JobWorkJobSheet | null>(null);

	const stageId = stage?.id ?? null;

	useEffect(() => {
		if (open && stage) {
			setSheet(stage.job_sheet ?? null);
			setCutLength(stage.job_sheet ? String(stage.job_sheet.cut_length_inches) : '');
			setZipEndType(stage.job_sheet?.zip_end_type ?? 'none');
			setSheetDate(stage.job_sheet?.sheet_date ?? todayStr());
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, stageId]);

	if (!stage) return null;

	const submit = async () => {
		if (!cutLength || Number(cutLength) <= 0) {
			enqueueSnackbar('Enter a positive cut length in inches', { variant: 'warning' });
			return;
		}
		try {
			const res = await generate.mutateAsync({
				stage: stage.id,
				cut_length_inches: cutLength,
				zip_end_type: zipEndType,
				sheet_date: sheetDate || todayStr()
			});
			setSheet(res);
			enqueueSnackbar('Cutting Job Sheet generated from active BOM & Roll Spec', { variant: 'success' });
		} catch (e) {
			await fail(e);
		}
	};

	return (
		<FormDialog
			open={open}
			title={`Cutting / Production Job Sheet — ${stage.category_name}`}
			submitLabel={sheet ? 'Recalculate Sheet' : 'Generate Sheet'}
			saving={generate.isPending}
			submitDisabled={!(Number(cutLength) > 0)}
			onClose={onClose}
			onSubmit={submit}
			maxWidth="md"
		>
			<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
				<TextField
					label="Sheet Date *"
					type="date"
					value={sheetDate}
					onChange={(e) => setSheetDate(e.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
				<TextField
					label="Cut Length (inches) *"
					type="number"
					value={cutLength}
					onChange={(e) => setCutLength(e.target.value)}
					slotProps={{ htmlInput: { min: 0.1, step: '0.25' } }}
				/>
				<TextField
					select
					label="Zip End Margin Type"
					value={zipEndType}
					onChange={(e) => setZipEndType(e.target.value as ZipEndType)}
				>
					<MenuItem value="none">Standard (No extra margin)</MenuItem>
					<MenuItem value="open_end">Open-End Margin (from Item Roll Spec)</MenuItem>
					<MenuItem value="close_end">Close-End Margin (from Item Roll Spec)</MenuItem>
				</TextField>
			</div>

			{sheet && (
				<Paper
					variant="outlined"
					sx={{ p: 2, borderRadius: 2.5, bgcolor: 'action.hover' }}
				>
					<Stack
						direction="row"
						justifyContent="space-between"
						alignItems="center"
						sx={{ mb: 1.5 }}
					>
						<Box>
							<Typography sx={{ fontWeight: 700, fontSize: 15 }}>
								Roll Calculation · BOM {sheet.bom_code ?? '—'}
							</Typography>
							<Typography
								variant="caption"
								color="text.secondary"
							>
								Cut {fmtQty(sheet.cut_length_inches)}″ + Margin {fmtQty(sheet.margin_inches)}″ ·{' '}
								{fmtQty(sheet.inches_per_roll)}″ / roll
							</Typography>
						</Box>
						<Button
							size="small"
							variant="contained"
							startIcon={<FuseSvgIcon size={15}>lucide:printer</FuseSvgIcon>}
							onClick={() => {
								onClose();
								navigate(`/apps/jobwork/print/sheet/${sheet.stage}`);
							}}
							sx={{ textTransform: 'none' }}
						>
							Print Job Sheet
						</Button>
					</Stack>

					<div className="grid grid-cols-2 gap-3 sm:grid-cols-4 mb-3">
						<MetricBox
							label="Total Inches"
							value={`${fmtQty(sheet.total_inches)}″`}
						/>
						<MetricBox
							label="Net Rolls"
							value={fmtQty(sheet.rolls_required, 3)}
						/>
						<MetricBox
							label="Safety Extra"
							value={`${fmtQty(sheet.extra_percent)}%`}
						/>
						<MetricBox
							label="Rolls w/ Extra"
							value={fmtQty(sheet.rolls_with_extra, 3)}
							highlight
						/>
					</div>

					<TableContainer
						component={Paper}
						variant="outlined"
						sx={{ borderRadius: 2 }}
					>
						<Table size="small">
							<TableHead>
								<TableRow>
									<TableCell sx={{ fontWeight: 700 }}>Raw Material (BOM)</TableCell>
									<TableCell
										align="right"
										sx={{ fontWeight: 700 }}
									>
										Per Unit
									</TableCell>
									<TableCell
										align="right"
										sx={{ fontWeight: 700 }}
									>
										Required Qty
									</TableCell>
									<TableCell sx={{ fontWeight: 700 }}>UOM</TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{sheet.lines.map((l) => (
									<TableRow key={l.id}>
										<TableCell>
											<b>{l.product_name}</b>{' '}
											<Typography
												component="span"
												variant="caption"
												color="text.secondary"
											>
												({l.product_code})
											</Typography>
										</TableCell>
										<TableCell align="right">{fmtQty(l.qty_per_unit, 4)}</TableCell>
										<TableCell align="right">
											<b>{fmtQty(l.required_qty, 3)}</b>
										</TableCell>
										<TableCell>{l.uom}</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</TableContainer>
				</Paper>
			)}
		</FormDialog>
	);
}

/* ───────────────────────── 5. Create Worker Bill Wizard Dialog ───────────────────────── */
export function CreateBillDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
	const {
		data: rawWorkers = [],
		isLoading: workersLoading,
		refetch: refetchWorkers
	} = useJobWorkers();
	const workers = useMemo(() => (Array.isArray(rawWorkers) ? rawWorkers : []), [rawWorkers]);
	const create = useCreateBill();

	const [workerId, setWorkerId] = useState<number | null>(null);
	const [billDate, setBillDate] = useState(todayStr());
	const [gstPercent, setGstPercent] = useState('0');
	const [tdsPercent, setTdsPercent] = useState('0');
	const [remarks, setRemarks] = useState('');
	const [selectedIds, setSelectedIds] = useState<number[]>([]);
	const syncedWorkerRef = useRef<number | null>(null);

	const { data: unbilledReceipts = [], isLoading } = useJobWorkReceipts({ unbilled: true });

	const workerReceipts = useMemo(
		() => (workerId ? unbilledReceipts.filter((r) => r.worker_id === workerId && !r.is_billed) : []),
		[unbilledReceipts, workerId]
	);

	useEffect(() => {
		if (open) {
			setWorkerId(null);
			setBillDate(todayStr());
			setGstPercent('0');
			setTdsPercent('0');
			setRemarks('');
			setSelectedIds([]);
			syncedWorkerRef.current = null;
			refetchWorkers();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open]);

	useEffect(() => {
		if (!workerId) {
			setSelectedIds([]);
			syncedWorkerRef.current = null;
			return;
		}
		if (!isLoading && syncedWorkerRef.current !== workerId) {
			setSelectedIds(workerReceipts.map((r) => r.id));
			syncedWorkerRef.current = workerId;
		}
	}, [workerId, isLoading, workerReceipts]);

	const toggleId = (id: number) =>
		setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

	const chosen = workerReceipts.filter((r) => selectedIds.includes(r.id));
	const gross = chosen.reduce((s, r) => s + Number(r.gross_value || 0), 0);
	const deductions = chosen.reduce((s, r) => s + Number(r.shortage_deduction || 0), 0);
	const netTaxable = Math.max(0, gross - deductions);
	const gstAmt = (netTaxable * Number(gstPercent || 0)) / 100;
	const tdsAmt = (netTaxable * Number(tdsPercent || 0)) / 100;
	const netPayable = Math.max(0, netTaxable + gstAmt - tdsAmt);

	const submit = async () => {
		if (!workerId || selectedIds.length === 0) {
			enqueueSnackbar('Select a worker and at least one unbilled receipt', { variant: 'warning' });
			return;
		}
		try {
			await create.mutateAsync({
				worker: workerId,
				receipt_ids: selectedIds,
				bill_date: billDate,
				gst_percent: gstPercent || '0',
				tds_percent: tdsPercent || '0',
				remarks
			});
			enqueueSnackbar('Worker Bill created in Draft status', { variant: 'success' });
			onClose();
		} catch (e) {
			await fail(e);
		}
	};

	const unbilledCountByWorker = useMemo(() => {
		const map = new Map<number, number>();
		for (const r of unbilledReceipts) {
			if (!r.is_billed && r.worker_id) {
				map.set(r.worker_id, (map.get(r.worker_id) ?? 0) + 1);
			}
		}
		return map;
	}, [unbilledReceipts]);

	const activeWorkers = useMemo(() => {
		const active = workers.filter((w) => w.is_active);
		const withUnbilled = active.filter((w) => (w.id ? (unbilledCountByWorker.get(w.id) ?? 0) > 0 : false));
		return withUnbilled;
	}, [workers, unbilledCountByWorker]);

	const canSubmit = Boolean(workerId && selectedIds.length > 0);

	return (
		<FormDialog
			open={open}
			title="Create Worker Bill (Bill Passing)"
			submitLabel="Create Draft Bill"
			saving={create.isPending}
			submitDisabled={!canSubmit}
			onClose={onClose}
			onSubmit={submit}
			maxWidth="md"
		>
			{!isLoading && activeWorkers.length === 0 && (
				<Alert severity="info">
					All received job work has already been billed. Post an Inward Receipt DC first to create a new
					worker bill.
				</Alert>
			)}
			<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
				<Box className="sm:col-span-2">
					<Autocomplete
						options={activeWorkers}
						loading={workersLoading || isLoading}
						noOptionsText="No workers currently have unbilled receipts"
						getOptionLabel={(o) => {
							const cnt = o.id ? (unbilledCountByWorker.get(o.id) ?? 0) : 0;
							return `${o.worker_code ?? ''} · ${o.name} (${cnt} unbilled)${o.gst_number ? ` · GST ${o.gst_number}` : ''}`;
						}}
						isOptionEqualToValue={(a, b) => a.id === b.id}
						value={activeWorkers.find((w) => w.id === workerId) ?? null}
						onChange={(_, v) => setWorkerId(v?.id ?? null)}
						renderInput={(p) => (
							<TextField
								{...p}
								label="Select Job Worker (with unbilled receipts) *"
								placeholder="Pick a job worker to bill..."
							/>
						)}
					/>
				</Box>
				<TextField
					label="Bill Date *"
					type="date"
					value={billDate}
					onChange={(e) => setBillDate(e.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
			</div>

			{workerId && (
				<TableContainer
					component={Paper}
					variant="outlined"
					sx={{ borderRadius: 2, maxHeight: 260 }}
				>
					<Table
						size="small"
						stickyHeader
					>
						<TableHead>
							<TableRow>
								<TableCell padding="checkbox">
									<Checkbox
										size="small"
										checked={
											workerReceipts.length > 0 && selectedIds.length === workerReceipts.length
										}
										indeterminate={
											selectedIds.length > 0 && selectedIds.length < workerReceipts.length
										}
										onChange={(e) =>
											setSelectedIds(e.target.checked ? workerReceipts.map((r) => r.id) : [])
										}
									/>
								</TableCell>
								<TableCell sx={{ fontWeight: 700 }}>Receipt #</TableCell>
								<TableCell sx={{ fontWeight: 700 }}>Order / Stage</TableCell>
								<TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
								<TableCell
									align="right"
									sx={{ fontWeight: 700 }}
								>
									Good Qty
								</TableCell>
								<TableCell
									align="right"
									sx={{ fontWeight: 700 }}
								>
									Rate
								</TableCell>
								<TableCell
									align="right"
									sx={{ fontWeight: 700 }}
								>
									Gross
								</TableCell>
								<TableCell
									align="right"
									sx={{ fontWeight: 700 }}
								>
									Shortage Ded.
								</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{!isLoading && workerReceipts.length === 0 && (
								<TableRow>
									<TableCell
										colSpan={8}
										align="center"
									>
										<Typography
											variant="body2"
											color="text.secondary"
											sx={{ py: 2 }}
										>
											No unbilled receipts found for this worker.
										</Typography>
									</TableCell>
								</TableRow>
							)}
							{workerReceipts.map((r) => (
								<TableRow
									key={r.id}
									hover
									onClick={() => toggleId(r.id)}
									sx={{ cursor: 'pointer' }}
								>
									<TableCell padding="checkbox">
										<Checkbox
											size="small"
											checked={selectedIds.includes(r.id)}
										/>
									</TableCell>
									<TableCell>
										<b>{r.receipt_number}</b>
									</TableCell>
									<TableCell>
										{r.order_number} · {r.stage_name}
									</TableCell>
									<TableCell>{fmtDate(r.receipt_date)}</TableCell>
									<TableCell align="right">
										{fmtQty(r.good_qty)} {r.uom_code}
									</TableCell>
									<TableCell align="right">{fmtCurrency(r.rate)}</TableCell>
									<TableCell align="right">{fmtCurrency(r.gross_value)}</TableCell>
									<TableCell
										align="right"
										sx={{ color: Number(r.shortage_deduction) > 0 ? 'error.main' : 'inherit' }}
									>
										{fmtCurrency(r.shortage_deduction)}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</TableContainer>
			)}

			<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
				<TextField
					label="GST %"
					type="number"
					value={gstPercent}
					onChange={(e) => setGstPercent(e.target.value)}
					slotProps={{ htmlInput: { min: 0, max: 100, step: '0.5' } }}
				/>
				<TextField
					label="TDS %"
					type="number"
					value={tdsPercent}
					onChange={(e) => setTdsPercent(e.target.value)}
					slotProps={{ htmlInput: { min: 0, max: 100, step: '0.5' } }}
				/>
				<TextField
					label="Remarks"
					value={remarks}
					onChange={(e) => setRemarks(e.target.value)}
				/>
			</div>

			<Paper
				variant="outlined"
				sx={{ p: 2, borderRadius: 2, bgcolor: 'action.hover' }}
			>
				<div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
					<MetricBox
						label="Gross Amount"
						value={fmtCurrency(gross)}
					/>
					<MetricBox
						label="Deductions"
						value={`- ${fmtCurrency(deductions)}`}
					/>
					<MetricBox
						label={`GST (${gstPercent || 0}%)`}
						value={`+ ${fmtCurrency(gstAmt)}`}
					/>
					<MetricBox
						label={`TDS (${tdsPercent || 0}%)`}
						value={`- ${fmtCurrency(tdsAmt)}`}
					/>
					<MetricBox
						label="Net Payable"
						value={fmtCurrency(netPayable)}
						highlight
					/>
				</div>
			</Paper>
		</FormDialog>
	);
}

/* ───────────────────────── 6. Pay Bill Dialog (Multi-Term / Partial Support) ───────────────────────── */
export function PayBillDialog({
	open,
	bill,
	onClose
}: {
	open: boolean;
	bill: JobWorkBill | null;
	onClose: () => void;
}) {
	const pay = usePayBill();
	const [amount, setAmount] = useState('');
	const [tdsAmount, setTdsAmount] = useState('0');
	const [termLabel, setTermLabel] = useState('');
	const [paymentDate, setPaymentDate] = useState(todayStr());
	const [mode, setMode] = useState('NEFT');
	const [reference, setReference] = useState('');
	const [remarks, setRemarks] = useState('');

	const remaining = bill ? Number(bill.balance_amount ?? bill.payable_amount ?? 0) : 0;
	const paidSoFar = bill ? Number(bill.paid_amount ?? 0) : 0;
	const postedPayments = (bill?.payments ?? []).filter((p) => p.status === 'posted');

	useEffect(() => {
		if (open && bill) {
			const bal = Number(bill.balance_amount ?? bill.payable_amount ?? 0);
			const nextIdx = (bill.payments ?? []).filter((p) => p.status === 'posted').length + 1;
			setAmount(bal > 0 ? String(Number(bal.toFixed(2))) : '0');
			setTdsAmount('0');
			setTermLabel(nextIdx === 1 ? 'Term 1 Payment' : `Term ${nextIdx} Payment`);
			setPaymentDate(todayStr());
			setMode('NEFT');
			setReference('');
			setRemarks('');
		}
	}, [open, bill]);

	if (!bill) return null;

	const setPct = (pct: number) => {
		const val = pct === 100 ? remaining : Number(((remaining * pct) / 100).toFixed(2));
		setAmount(String(val));
	};

	const submit = async () => {
		const numAmt = Number(amount || 0);
		const numTds = Number(tdsAmount || 0);
		if (numAmt + numTds <= 0) {
			enqueueSnackbar('Enter a payment amount greater than zero.', { variant: 'warning' });
			return;
		}
		if (numAmt + numTds > remaining + 0.01) {
			enqueueSnackbar(`Payment exceeds remaining balance (${fmtCurrency(remaining)}).`, { variant: 'error' });
			return;
		}
		try {
			const updated = await pay.mutateAsync({
				id: bill.id,
				amount: numAmt,
				tds_amount: numTds,
				payment_date: paymentDate || undefined,
				term_label: termLabel.trim(),
				payment_mode: mode,
				payment_reference: reference.trim(),
				remarks: remarks.trim()
			});
			enqueueSnackbar(
				updated.status === 'paid'
					? `${bill.bill_number} fully settled!`
					: `Recorded ${fmtCurrency(numAmt)} on ${bill.bill_number} · Balance: ${fmtCurrency(updated.balance_amount)}`,
				{ variant: 'success' }
			);
			onClose();
		} catch (e) {
			await fail(e);
		}
	};

	return (
		<FormDialog
			open={open}
			title={`Record Term Payment — ${bill.bill_number}`}
			submitLabel="Record Payment"
			saving={pay.isPending}
			onClose={onClose}
			onSubmit={submit}
			maxWidth="sm"
		>
			<Alert severity="info">
				Worker: <b>{bill.worker_name}</b> · Net Payable: <b>{fmtCurrency(bill.payable_amount)}</b>
				{paidSoFar > 0 && (
					<>
						{' '}
						· Already Paid: <b>{fmtCurrency(paidSoFar)}</b>
					</>
				)}{' '}
				· Balance Due: <b>{fmtCurrency(remaining)}</b>
				{bill.worker_bank_account && (
					<>
						<br />
						Bank: {bill.worker_bank_name || '—'} · A/C {bill.worker_bank_account} · IFSC{' '}
						{bill.worker_bank_ifsc || '—'}
					</>
				)}
			</Alert>

			<Stack
				direction="row"
				spacing={0.75}
				alignItems="center"
				flexWrap="wrap"
				useFlexGap
			>
				<Typography
					variant="caption"
					color="text.secondary"
					sx={{ fontWeight: 700 }}
				>
					Quick Split:
				</Typography>
				{[25, 30, 50, 100].map((pct) => (
					<Button
						key={pct}
						size="small"
						variant="outlined"
						onClick={() => setPct(pct)}
						sx={{ minWidth: 0, px: 1, py: 0.25, fontSize: 11, textTransform: 'none', fontWeight: 700 }}
					>
						{pct === 100 ? 'Full Balance' : `${pct}%`}
					</Button>
				))}
			</Stack>

			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
				<TextField
					label="Amount to Pay (₹)"
					type="number"
					size="small"
					value={amount}
					onChange={(e) => setAmount(e.target.value)}
					slotProps={{ htmlInput: { min: 0, max: remaining, step: '0.01' } }}
				/>
				<TextField
					label="TDS Deducted (₹, optional)"
					type="number"
					size="small"
					value={tdsAmount}
					onChange={(e) => setTdsAmount(e.target.value)}
					slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
				/>
				<TextField
					label="Term / Installment Label"
					size="small"
					placeholder="e.g. Term 1 - 40% Part Payment"
					value={termLabel}
					onChange={(e) => setTermLabel(e.target.value)}
				/>
				<TextField
					label="Payment Date"
					type="date"
					size="small"
					value={paymentDate}
					onChange={(e) => setPaymentDate(e.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
				<TextField
					select
					size="small"
					label="Payment Mode"
					value={mode}
					onChange={(e) => setMode(e.target.value)}
				>
					{['NEFT', 'RTGS', 'IMPS', 'UPI', 'Bank Transfer', 'Cheque', 'Cash'].map((m) => (
						<MenuItem
							key={m}
							value={m}
						>
							{m}
						</MenuItem>
					))}
				</TextField>
				<TextField
					size="small"
					label="UTR / Cheque / Reference No."
					value={reference}
					onChange={(e) => setReference(e.target.value)}
				/>
			</div>
			<TextField
				size="small"
				label="Remarks (optional)"
				value={remarks}
				onChange={(e) => setRemarks(e.target.value)}
			/>

			{postedPayments.length > 0 && (
				<Paper
					variant="outlined"
					sx={{ p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}
				>
					<Typography
						variant="caption"
						sx={{ fontWeight: 700, display: 'block', mb: 0.75 }}
					>
						Previous Installments on {bill.bill_number} ({postedPayments.length})
					</Typography>
					<Stack spacing={0.5}>
						{postedPayments.map((p) => (
							<Stack
								key={p.id}
								direction="row"
								justifyContent="space-between"
								alignItems="center"
								spacing={1}
							>
								<Typography variant="caption">
									<b>{p.payment_number}</b> · {p.term_label || p.payment_type_display} (
									{fmtDate(p.payment_date)} · {p.payment_mode}
									{p.payment_reference ? ` · ${p.payment_reference}` : ''})
								</Typography>
								<Typography
									variant="caption"
									sx={{ fontWeight: 700, color: 'success.main', whiteSpace: 'nowrap' }}
								>
									{fmtCurrency(p.total_settled)}
								</Typography>
							</Stack>
						))}
					</Stack>
				</Paper>
			)}
		</FormDialog>
	);
}

/* ───────────────────────── 7. Generic Reason Dialog ───────────────────────── */
export function ReasonActionDialog({
	open,
	title,
	description,
	submitLabel,
	saving,
	onClose,
	onConfirm
}: {
	open: boolean;
	title: string;
	description: string;
	submitLabel: string;
	saving?: boolean;
	onClose: () => void;
	onConfirm: (reason: string) => Promise<void>;
}) {
	const [reason, setReason] = useState('');

	useEffect(() => {
		if (open) setReason('');
	}, [open]);

	return (
		<FormDialog
			open={open}
			title={title}
			submitLabel={submitLabel}
			saving={saving}
			onClose={onClose}
			onSubmit={() => onConfirm(reason)}
			maxWidth="xs"
		>
			<Typography
				variant="body2"
				color="text.secondary"
			>
				{description}
			</Typography>
			<TextField
				label="Reason"
				value={reason}
				onChange={(e) => setReason(e.target.value)}
				multiline
				minRows={2}
			/>
		</FormDialog>
	);
}

const MetricBox = ({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) => (
	<Box>
		<Typography
			variant="caption"
			color="text.secondary"
		>
			{label}
		</Typography>
		<Typography
			sx={{
				fontWeight: highlight ? 800 : 700,
				fontSize: highlight ? 16 : 14,
				color: highlight ? 'primary.main' : 'text.primary'
			}}
		>
			{value}
		</Typography>
	</Box>
);
