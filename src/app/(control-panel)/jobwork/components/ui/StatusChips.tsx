import { Chip } from '@mui/material';
import { OrderStatus, StageStatus, StockStatus } from '../../api/types';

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

export const OrderStatusChip = ({ status }: { status: OrderStatus }) => (
	<Chip
		size="small"
		label={ORDER[status].label}
		color={ORDER[status].color}
	/>
);

export const StageStatusChip = ({ status }: { status: StageStatus }) => (
	<Chip
		size="small"
		label={STAGE[status].label}
		color={STAGE[status].color}
		variant={status === 'locked' || status === 'skipped' ? 'outlined' : 'filled'}
	/>
);

export const StockStatusChip = ({ status }: { status: StockStatus }) => (
	<Chip
		size="small"
		label={STOCK[status].label}
		color={STOCK[status].color}
	/>
);
