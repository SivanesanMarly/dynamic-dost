import { Chip } from '@mui/material';
import {
	AssignmentStatus,
	BillStatus,
	ManagerStatus,
	OrderStatus,
	StageStatus,
	StockStatus,
	WarehouseStatus
} from '../../api/types';

type Color = 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';

const ORDER: Record<OrderStatus, { label: string; color: Color }> = {
	pending: { label: 'Not started', color: 'default' },
	in_progress: { label: 'In progress', color: 'info' },
	completed: { label: 'Completed', color: 'success' },
	cancelled: { label: 'Cancelled', color: 'error' }
};

export const WAREHOUSE_STATUS_OPTIONS: { value: WarehouseStatus; label: string; color: Color }[] = [
	{ value: 'pending', label: 'Pending Check', color: 'default' },
	{ value: 'material_ready', label: 'Material Ready', color: 'warning' },
	{ value: 'dispatched', label: 'Dispatched', color: 'info' },
	{ value: 'partial_received', label: 'Partial Received', color: 'secondary' },
	{ value: 'received', label: 'Received in WH', color: 'success' }
];

export const MANAGER_STATUS_OPTIONS: { value: ManagerStatus; label: string; color: Color }[] = [
	{ value: 'not_started', label: 'Not Started', color: 'default' },
	{ value: 'assigned', label: 'Workers Assigned', color: 'primary' },
	{ value: 'in_progress', label: 'In Progress', color: 'info' },
	{ value: 'qc_pending', label: 'QC Pending', color: 'warning' },
	{ value: 'completed', label: 'Completed', color: 'success' },
	{ value: 'on_hold', label: 'On Hold', color: 'error' }
];

const WAREHOUSE_MAP = Object.fromEntries(WAREHOUSE_STATUS_OPTIONS.map((o) => [o.value, o])) as unknown as Record<
	WarehouseStatus,
	{ label: string; color: Color }
>;
const MANAGER_MAP = Object.fromEntries(MANAGER_STATUS_OPTIONS.map((o) => [o.value, o])) as unknown as Record<
	ManagerStatus,
	{ label: string; color: Color }
>;

const STAGE: Record<StageStatus, { label: string; color: Color }> = {
	locked: { label: 'Locked', color: 'default' },
	ready: { label: 'Ready', color: 'warning' },
	in_progress: { label: 'In progress', color: 'info' },
	completed: { label: 'Completed', color: 'success' },
	skipped: { label: 'Skipped', color: 'default' }
};

const STOCK: Record<StockStatus, { label: string; color: Color }> = {
	in_stock: { label: 'In stock', color: 'success' },
	partial: { label: 'Partly in stock', color: 'warning' },
	needs_job_work: { label: 'Needs job work', color: 'error' },
	fully_planned: { label: 'Fully planned', color: 'info' }
};

const ASSIGNMENT: Record<AssignmentStatus, { label: string; color: Color }> = {
	open: { label: 'Open', color: 'warning' },
	partial: { label: 'Partial', color: 'info' },
	received: { label: 'Received', color: 'success' },
	cancelled: { label: 'Cancelled', color: 'error' }
};

const BILL: Record<BillStatus, { label: string; color: Color }> = {
	draft: { label: 'Draft', color: 'default' },
	approved: { label: 'Approved', color: 'info' },
	partially_paid: { label: 'Partially Paid', color: 'warning' },
	paid: { label: 'Paid', color: 'success' },
	cancelled: { label: 'Cancelled', color: 'error' }
};

export const OrderStatusChip = ({ status }: { status: OrderStatus }) => (
	<Chip
		size="small"
		label={ORDER[status]?.label ?? status}
		color={ORDER[status]?.color ?? 'default'}
	/>
);

export const WarehouseStatusChip = ({ status }: { status?: WarehouseStatus }) => {
	const key = status ?? 'pending';
	const info = WAREHOUSE_MAP[key];
	return (
		<Chip
			size="small"
			variant="outlined"
			label={`WH: ${info?.label ?? key}`}
			color={info?.color ?? 'default'}
		/>
	);
};

export const ManagerStatusChip = ({ status }: { status?: ManagerStatus }) => {
	const key = status ?? 'not_started';
	const info = MANAGER_MAP[key];
	return (
		<Chip
			size="small"
			variant="outlined"
			label={`Mgr: ${info?.label ?? key}`}
			color={info?.color ?? 'default'}
		/>
	);
};

export const ForcedOrderChip = ({ label = 'Forced Order' }: { label?: string }) => (
	<Chip
		size="small"
		color="warning"
		variant="filled"
		label={label}
		sx={{ fontWeight: 700, fontSize: 11 }}
	/>
);

export const JobWorkModeChip = ({ mode }: { mode?: 'external' | 'internal' }) => {
	const isInternal = mode === 'internal';
	return (
		<Chip
			size="small"
			color={isInternal ? 'success' : 'primary'}
			variant="outlined"
			label={isInternal ? 'Internal' : 'External'}
			sx={{ fontWeight: 700, fontSize: 11 }}
		/>
	);
};

export const StageStatusChip = ({ status }: { status: StageStatus }) => (
	<Chip
		size="small"
		label={STAGE[status]?.label ?? status}
		color={STAGE[status]?.color ?? 'default'}
		variant={status === 'locked' || status === 'skipped' ? 'outlined' : 'filled'}
	/>
);

export const StockStatusChip = ({ status }: { status: StockStatus }) => (
	<Chip
		size="small"
		label={STOCK[status]?.label ?? status}
		color={STOCK[status]?.color ?? 'default'}
	/>
);

export const AssignmentStatusChip = ({ status }: { status: AssignmentStatus }) => (
	<Chip
		size="small"
		label={ASSIGNMENT[status]?.label ?? status}
		color={ASSIGNMENT[status]?.color ?? 'default'}
		variant={status === 'cancelled' ? 'outlined' : 'filled'}
	/>
);

export const BillStatusChip = ({ status }: { status: BillStatus }) => (
	<Chip
		size="small"
		label={BILL[status]?.label ?? status}
		color={BILL[status]?.color ?? 'default'}
		variant={status === 'cancelled' ? 'outlined' : 'filled'}
	/>
);

export const YieldChip = ({ pct }: { pct: number }) => {
	const color: Color = pct >= 95 ? 'success' : pct >= 85 ? 'warning' : 'error';
	return (
		<Chip
			size="small"
			variant="outlined"
			color={color}
			label={`${pct.toFixed(1)}% yield`}
		/>
	);
};
