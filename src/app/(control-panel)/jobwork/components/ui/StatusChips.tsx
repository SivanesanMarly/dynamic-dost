import { Chip } from '@mui/material';
import { AssignmentStatus, BillStatus, OrderStatus, StageStatus, StockStatus } from '../../api/types';

type Color = 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';

const ORDER: Record<OrderStatus, { label: string; color: Color }> = {
	pending: { label: 'Not started', color: 'default' },
	in_progress: { label: 'In progress', color: 'info' },
	completed: { label: 'Completed', color: 'success' },
	cancelled: { label: 'Cancelled', color: 'error' }
};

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
	draft: { label: 'Draft', color: 'warning' },
	approved: { label: 'Approved', color: 'info' },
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
