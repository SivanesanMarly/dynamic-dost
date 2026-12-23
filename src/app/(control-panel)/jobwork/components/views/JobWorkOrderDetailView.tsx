'use client';

import { useState } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, Paper, Stack, TextField, Typography } from '@mui/material';
import { useParams } from 'react-router';
import Link from '@fuse/core/Link';
import { enqueueSnackbar } from 'notistack';
import PageShell from '../ui/PageShell';
import StageCard from '../ui/StageCard';
import FormDialog from '../ui/FormDialog';
import ReservationsPanel from '../ui/ReservationsPanel';
import { OrderStatusChip } from '../ui/StatusChips';
import { fmtDate, fmtDateTime, fmtQty } from '../ui/format';
import { useJobWorkPerms } from '../ui/usePerms';
import EditOrderDialog from '../forms/EditOrderDialog';
import { ConfirmStageDialog, EditStageDialog, ReopenStageDialog, SkipStageDialog } from '../forms/StageDialogs';
import { useCancelJobWorkOrder, useJobWorkOrder, useUnskipStage } from '../../api/hooks/useJobWorkOrders';
import { getErrorMessage } from '../../api/services/jobworkApi';
import { JobWorkStage } from '../../api/types';

type Dialog = 'confirm' | 'skip' | 'edit' | 'reopen' | null;

function JobWorkOrderDetailView() {
	const { orderId } = useParams();
	const id = Number(orderId);
	const perms = useJobWorkPerms();

	const { data: order, isLoading, isError } = useJobWorkOrder(id);
	const unskip = useUnskipStage();
	const cancel = useCancelJobWorkOrder();

	const [dialog, setDialog] = useState<Dialog>(null);
	const [stage, setStage] = useState<JobWorkStage | null>(null);
	const [editOrder, setEditOrder] = useState(false);
	const [cancelOpen, setCancelOpen] = useState(false);
	const [cancelReason, setCancelReason] = useState('');

	const openStage = (d: Dialog, s: JobWorkStage) => {
		setStage(s);
		setDialog(d);
	};

	const doUnskip = async (s: JobWorkStage) => {
		try {
			await unskip.mutateAsync(s.id);
			enqueueSnackbar('Skip undone', { variant: 'success' });
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	const doCancel = async () => {
		try {
			await cancel.mutateAsync({ id, reason: cancelReason });
			enqueueSnackbar('Job work order cancelled', { variant: 'success' });
			setCancelOpen(false);
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	if (isLoading) {
		return (
			<PageShell title="Job Work Order">
				<Box sx={{ textAlign: 'center', py: 6 }}>
					<CircularProgress />
				</Box>
			</PageShell>
		);
	}

	if (isError || !order) {
		return (
			<PageShell title="Job Work Order">
				<Alert severity="error">Job work order not found.</Alert>
			</PageShell>
		);
	}

	const closed = order.status === 'completed' || order.status === 'cancelled';
	const started = order.stages.some((s) => s.status === 'completed' || s.status === 'in_progress');

	return (
		<PageShell
			title={order.order_number}
			subtitle={`${order.product_name} · ${order.customer_name}`}
			icon="lucide:clipboard-list"
			actions={
				<Stack
					direction="row"
					spacing={1}
					flexWrap="wrap"
					useFlexGap
				>
					<Button
						variant="outlined"
						color="inherit"
						component={Link}
						to="/apps/jobwork/orders"
					>
						Back
					</Button>
					{perms.editOrder && !closed && (
						<Button
							variant="outlined"
							onClick={() => setEditOrder(true)}
							sx={{ textTransform: 'none' }}
						>
							Edit order
						</Button>
					)}
					{perms.editOrder && order.status === 'pending' && !started && (
						<Button
							variant="outlined"
							color="error"
							onClick={() => setCancelOpen(true)}
							sx={{ textTransform: 'none' }}
						>
							Cancel order
						</Button>
					)}
				</Stack>
			}
		>
			{order.status === 'cancelled' && (
				<Alert severity="error">
					Cancelled by {order.cancelled_by_name ?? '—'} on {fmtDateTime(order.cancelled_at)}
					{order.cancel_reason && ` · ${order.cancel_reason}`}
				</Alert>
			)}
			{order.status === 'completed' && <Alert severity="success">All stages are finished.</Alert>}
			{order.sales_order_status === 'cancelled' && order.status !== 'cancelled' && (
				<Alert severity="warning">
					The sales order of this job work was cancelled. Please check before continuing.
				</Alert>
			)}

			<Paper
				variant="outlined"
				sx={{ p: 2, borderRadius: 3 }}
			>
				<Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 2 }}>
					<OrderStatusChip status={order.status} />
					<Chip
						size="small"
						variant="outlined"
						label={`${order.done_stages} / ${order.total_stages} stages done`}
					/>
				</Box>
				<div className="grid grid-cols-2 gap-x-8 gap-y-3 md:grid-cols-4">
					<Info
						label="Sales order"
						value={order.sales_order_number}
					/>
					<Info
						label="Customer PO"
						value={order.customer_po_ref || '—'}
					/>
					<Info
						label="Customer"
						value={order.customer_name}
					/>
					<Info
						label="Due date"
						value={fmtDate(order.due_date)}
					/>
					<Info
						label="Item"
						value={`${order.product_name} (${order.product_code})`}
					/>
					<Info
						label="Ordered on line"
						value={`${fmtQty(order.ordered_qty)} ${order.uom_code}`}
					/>
					<Info
						label="From stock"
						value={`${fmtQty(order.qty_from_stock)} ${order.uom_code}`}
					/>
					<Info
						label="By job work"
						value={`${fmtQty(order.qty_for_job_work)} ${order.uom_code}`}
						bold
					/>
					<Info
						label="Delivery"
						value={order.delivery_mode_display}
					/>
					<Info
						label="Stock seen when created"
						value={fmtQty(order.stock_available_at_creation)}
					/>
					<Info
						label="Created by"
						value={`${order.created_by_name ?? '—'}, ${fmtDateTime(order.created_at)}`}
					/>
					{order.remarks && (
						<Info
							label="Remarks"
							value={order.remarks}
						/>
					)}
				</div>
			</Paper>

			<Typography sx={{ fontWeight: 700, fontSize: 18, mt: 1 }}>Stages</Typography>
			<Stack spacing={1.5}>
				{order.stages.map((s) => (
					<StageCard
						key={s.id}
						stage={s}
						orderClosed={closed}
						canEdit={perms.editOrder}
						canConfirm={perms.confirmStage}
						onConfirm={() => openStage('confirm', s)}
						onSkip={() => openStage('skip', s)}
						onEdit={() => openStage('edit', s)}
						onReopen={() => openStage('reopen', s)}
						onUnskip={() => doUnskip(s)}
					/>
				))}
			</Stack>

			<ReservationsPanel
				orderId={order.id}
				canManage={perms.manageReservation}
				orderClosed={closed}
			/>

			<Paper
				variant="outlined"
				sx={{ p: 2, borderRadius: 3 }}
			>
				<Typography sx={{ fontWeight: 700, mb: 1 }}>Activity</Typography>
				{(order.logs ?? []).length === 0 && <Typography color="text.secondary">No activity yet.</Typography>}
				<Stack spacing={0.75}>
					{(order.logs ?? []).map((l) => (
						<Typography
							key={l.id}
							variant="body2"
						>
							<Typography
								component="span"
								variant="caption"
								color="text.secondary"
							>
								{fmtDateTime(l.performed_at)} · {l.performed_by_name ?? 'System'} —{' '}
							</Typography>
							{l.message}
						</Typography>
					))}
				</Stack>
			</Paper>

			<ConfirmStageDialog
				open={dialog === 'confirm'}
				stage={stage}
				onClose={() => setDialog(null)}
			/>
			<SkipStageDialog
				open={dialog === 'skip'}
				stage={stage}
				onClose={() => setDialog(null)}
			/>
			<EditStageDialog
				open={dialog === 'edit'}
				stage={stage}
				onClose={() => setDialog(null)}
			/>
			<ReopenStageDialog
				open={dialog === 'reopen'}
				stage={stage}
				onClose={() => setDialog(null)}
			/>
			<EditOrderDialog
				open={editOrder}
				order={order}
				onClose={() => setEditOrder(false)}
			/>

			<FormDialog
				open={cancelOpen}
				title="Cancel job work order"
				submitLabel="Cancel order"
				saving={cancel.isPending}
				onClose={() => setCancelOpen(false)}
				onSubmit={doCancel}
				maxWidth="xs"
			>
				<Typography
					variant="body2"
					color="text.secondary"
				>
					The quantity of this order goes back to the sales order line, so a new job work order can be made.
				</Typography>
				<TextField
					label="Reason"
					value={cancelReason}
					onChange={(e) => setCancelReason(e.target.value)}
				/>
			</FormDialog>
		</PageShell>
	);
}

const Info = ({ label, value, bold }: { label: string; value: string; bold?: boolean }) => (
	<Box>
		<Typography
			variant="caption"
			color="text.secondary"
		>
			{label}
		</Typography>
		<Typography sx={{ fontWeight: bold ? 800 : 600, fontSize: 14 }}>{value}</Typography>
	</Box>
);

export default JobWorkOrderDetailView;
