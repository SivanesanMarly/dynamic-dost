'use client';

import { useState } from 'react';
import {
	Alert,
	Box,
	Button,
	Chip,
	CircularProgress,
	Paper,
	Stack,
	Step,
	StepLabel,
	Stepper,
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
import { useNavigate, useParams } from 'react-router';
import Link from '@fuse/core/Link';
import { enqueueSnackbar } from 'notistack';
import PageShell from '../ui/PageShell';
import StageCard from '../ui/StageCard';
import FormDialog from '../ui/FormDialog';
import ReservationsPanel from '../ui/ReservationsPanel';
import JobWorkOrderAccountsPanel from '../ui/JobWorkOrderAccountsPanel';
import { AllocateMembersDialog } from '../ui/AllocateMembersDialog';
import { UpdateOrderStatusDialog } from '../ui/UpdateOrderStatusDialog';
import {
	ForcedOrderChip,
	JobWorkModeChip,
	ManagerStatusChip,
	OrderStatusChip,
	WarehouseStatusChip
} from '../ui/StatusChips';
import { fmtDate, fmtDateTime, fmtQty, isDateOverdue } from '../ui/format';
import { useJobWorkPerms } from '../ui/usePerms';
import EditOrderDialog from '../forms/EditOrderDialog';
import MigrateOrderModeDialog from '../forms/MigrateOrderModeDialog';
import { ConfirmStageDialog, EditStageDialog, ReopenStageDialog, SkipStageDialog } from '../forms/StageDialogs';
import {
	AssignWorkerDialog,
	IssueMaterialDialog,
	JobSheetDialog,
	ReasonActionDialog,
	ReceiveMaterialDialog
} from '../forms/OperationDialogs';
import { useQueryClient } from '@tanstack/react-query';
import { useUpdateWarehouse } from '@/app/(control-panel)/inventory/api/hooks/useInventory';
import {
	useCancelJobWorkOrder,
	useJobWorkOrder,
	usePrepareExternalStage,
	useToggleHighlightOrder,
	useUnskipStage
} from '../../api/hooks/useJobWorkOrders';
import { useCancelAssignment } from '../../api/hooks/useJobWorkOperations';
import { useJobWorkStatus } from '../../api/hooks/useJobWorkSetup';
import { getErrorMessage } from '../../api/services/jobworkApi';
import { JobWorkAssignment, JobWorkJobSheet, JobWorkStage } from '../../api/types';

type StageDialogMode = 'confirm' | 'skip' | 'edit' | 'reopen' | 'assign' | 'sheet' | null;

function JobWorkOrderDetailView() {
	const navigate = useNavigate();
	const { orderId } = useParams();
	const id = Number(orderId);
	const perms = useJobWorkPerms();
	const { data: statusInfo } = useJobWorkStatus();
	const isAdmin = !!statusInfo?.is_admin;
	const canSeeClients = statusInfo?.can_view_client_details ?? perms.canViewClientDetails;

	const { data: order, isLoading, isError } = useJobWorkOrder(id);
	const unskip = useUnskipStage();
	const cancel = useCancelJobWorkOrder();
	const cancelAssign = useCancelAssignment();
	const prepareExternal = usePrepareExternalStage();
	const toggleHighlight = useToggleHighlightOrder();

	const [dialog, setDialog] = useState<StageDialogMode>(null);
	const [stage, setStage] = useState<JobWorkStage | null>(null);
	const [assignInitialQty, setAssignInitialQty] = useState<number | null>(null);
	const [issueTarget, setIssueTarget] = useState<{
		assignment: JobWorkAssignment;
		sheet?: JobWorkJobSheet | null;
	} | null>(null);
	const [receiveTarget, setReceiveTarget] = useState<JobWorkAssignment | null>(null);
	const [cancelAssignTarget, setCancelAssignTarget] = useState<JobWorkAssignment | null>(null);
	const [editOrder, setEditOrder] = useState(false);
	const [migrateOpen, setMigrateOpen] = useState(false);
	const [allocateOpen, setAllocateOpen] = useState(false);
	const [statusModalScope, setStatusModalScope] = useState<'warehouse' | 'manager' | null>(null);
	const queryClient = useQueryClient();
	const updateWarehouse = useUpdateWarehouse();
	const [cancelOpen, setCancelOpen] = useState(false);
	const [cancelReason, setCancelReason] = useState('');
	const [whEditOpen, setWhEditOpen] = useState(false);
	const [whName, setWhName] = useState('');
	const [whAddress, setWhAddress] = useState('');
	const [whPhone, setWhPhone] = useState('');
	const [whContact, setWhContact] = useState('');

	const openWhEdit = () => {
		if (!order?.warehouse) return;
		setWhName(order.warehouse_name || '');
		setWhAddress(order.warehouse_address || order.warehouse_location || '');
		setWhPhone(order.warehouse_phone || '');
		setWhContact(order.warehouse_contact_person || '');
		setWhEditOpen(true);
	};

	const saveWhInfo = async () => {
		if (!order?.warehouse) return;
		if (!whName.trim()) {
			enqueueSnackbar('Workshop / warehouse name is required', { variant: 'warning' });
			return;
		}
		try {
			await updateWarehouse.mutateAsync({
				id: order.warehouse,
				data: {
					name: whName.trim(),
					address: whAddress.trim(),
					phone: whPhone.trim(),
					contact_person: whContact.trim()
				}
			});
			await queryClient.invalidateQueries({ queryKey: ['jobwork', 'orders'] });
			enqueueSnackbar('Workshop details updated', { variant: 'success' });
			setWhEditOpen(false);
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	const openStage = (d: StageDialogMode, s: JobWorkStage) => {
		setStage(s);
		setDialog(d);
	};

	const handleDirectExternalIssue = async (s: JobWorkStage, qty?: number) => {
		try {
			const updated = await prepareExternal.mutateAsync(
				qty && qty > 0 ? { stageId: s.id, qty } : s.id
			);
			const updatedStage = updated.stages?.find((st) => st.id === s.id);
			const assign =
				updatedStage?.assignments?.find((a) => a.id === updated.assignment_id) ??
				updatedStage?.assignments?.find((a) => a.status !== 'cancelled');
			if (assign) {
				setIssueTarget({ assignment: assign, sheet: updatedStage?.job_sheet ?? s.job_sheet });
			}
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	const handleToggleHighlight = async () => {
		if (!order) return;
		try {
			const next = !order.is_highlighted;
			await toggleHighlight.mutateAsync({ id: order.id, is_highlighted: next });
			enqueueSnackbar(next ? 'Ongoing job work highlighted by Admin' : 'Highlight removed', {
				variant: 'success'
			});
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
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

	const doCancelAssignment = async (reason: string) => {
		if (!cancelAssignTarget) return;
		try {
			await cancelAssign.mutateAsync({ id: cancelAssignTarget.id, reason });
			enqueueSnackbar('Worker assignment cancelled', { variant: 'success' });
			setCancelAssignTarget(null);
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
	const overdue = !closed && isDateOverdue(order.due_date);
	const activeStepIdx = order.stages.findIndex((s) => s.status === 'ready' || s.status === 'in_progress');
	const deliveryChallans = order.delivery_challans ?? [];

	return (
		<PageShell
			title={order.order_number}
			subtitle={
				canSeeClients && order.customer_name
					? `${order.product_name} · ${order.customer_name}`
					: order.product_name
			}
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
						to={`/apps/jobwork/orders?mode=${order.job_work_mode}`}
						sx={{ textTransform: 'none' }}
					>
						Back
					</Button>
					<Button
						variant="outlined"
						color="secondary"
						component={Link}
						to={`/apps/jobwork/operations?order=${order.id}`}
						startIcon={<FuseSvgIcon size={15}>lucide:activity</FuseSvgIcon>}
						sx={{ textTransform: 'none' }}
					>
						Operations & Bills
					</Button>
					{(perms.editOrder || isAdmin) && !closed && (
						<Button
							variant="contained"
							color={order.job_work_mode === 'internal' ? 'primary' : 'success'}
							onClick={() => setMigrateOpen(true)}
							startIcon={<FuseSvgIcon size={15}>lucide:arrow-right-left</FuseSvgIcon>}
							sx={{ textTransform: 'none', fontWeight: 700 }}
						>
							{order.job_work_mode === 'internal' ? 'Migrate to External' : 'Migrate to Internal'}
						</Button>
					)}
					{isAdmin && (
						<Button
							variant="outlined"
							color="primary"
							onClick={() => setAllocateOpen(true)}
							startIcon={<FuseSvgIcon size={15}>lucide:users</FuseSvgIcon>}
							sx={{ textTransform: 'none' }}
						>
							Allocate members
						</Button>
					)}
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
			{(order.migrated_from_order || order.migrated_from_mode || (order.migrated_orders?.length ?? 0) > 0) && (
				<Alert
					severity="info"
					icon={<FuseSvgIcon size={18}>lucide:arrow-right-left</FuseSvgIcon>}
				>
					<Stack spacing={0.5}>
						{order.migrated_from_order && (
							<Typography variant="body2">
								<b>Migrated from </b>
								<Link to={`/apps/jobwork/orders/${order.migrated_from_order}`}>
									<b>{order.migrated_from_order_number}</b>
								</Link>
								{order.migrated_from_mode_display
									? ` (${order.migrated_from_mode_display} → ${order.job_work_mode_display})`
									: ''}
								{order.migrated_by_name ? ` by ${order.migrated_by_name}` : ''}
								{order.migrated_at ? ` on ${fmtDateTime(order.migrated_at)}` : ''}
								{order.migration_reason ? ` — ${order.migration_reason}` : ''}
							</Typography>
						)}
						{!order.migrated_from_order && order.migrated_from_mode && (
							<Typography variant="body2">
								<b>Switched mid-way:</b> {order.migrated_from_mode_display} → {order.job_work_mode_display}
								{order.migrated_by_name ? ` by ${order.migrated_by_name}` : ''}
								{order.migrated_at ? ` on ${fmtDateTime(order.migrated_at)}` : ''}
								{order.migration_reason ? ` — ${order.migration_reason}` : ''}
							</Typography>
						)}
						{(order.migrated_orders?.length ?? 0) > 0 && (
							<Stack
								direction="row"
								spacing={0.75}
								alignItems="center"
								flexWrap="wrap"
								useFlexGap
							>
								<Typography variant="body2">
									<b>Linked migrated orders:</b>
								</Typography>
								{order.migrated_orders.map((child) => (
									<Chip
										key={child.id}
										size="small"
										color={child.job_work_mode === 'internal' ? 'success' : 'primary'}
										variant="outlined"
										clickable
										component={Link}
										to={`/apps/jobwork/orders/${child.id}`}
										label={`${child.order_number} · ${child.job_work_mode === 'internal' ? 'Internal' : 'External'} (${fmtQty(child.qty_for_job_work)} ${child.uom_code})`}
									/>
								))}
							</Stack>
						)}
					</Stack>
				</Alert>
			)}
			{order.is_forced_order && (
				<Alert
					severity="warning"
					icon={<FuseSvgIcon size={18}>lucide:shield-alert</FuseSvgIcon>}
				>
					<b>Admin Forced Order</b>
					{order.forced_by_name ? ` by ${order.forced_by_name}` : ''}
					{order.forced_at ? ` on ${fmtDateTime(order.forced_at)}` : ''}
					{order.force_reason ? ` — Reason: ${order.force_reason}` : ''}
				</Alert>
			)}
			{order.status === 'cancelled' && (
				<Alert severity="error">
					Cancelled by {order.cancelled_by_name ?? '—'} on {fmtDateTime(order.cancelled_at)}
					{order.cancel_reason && ` · ${order.cancel_reason}`}
				</Alert>
			)}
			{order.status === 'completed' && <Alert severity="success">All stages are finished.</Alert>}
			{overdue && (
				<Alert severity="warning">
					This job work order is past its due date ({fmtDate(order.due_date)}). Prioritize active stages.
				</Alert>
			)}
			{order.sales_order_status === 'cancelled' && order.status !== 'cancelled' && (
				<Alert severity="warning">
					The sales order of this job work was cancelled. Please check before continuing.
				</Alert>
			)}

			{/* Warehouse & Manager Individual Login Status Handoff Panel */}
			{(() => {
				const myRoles = order.my_allocation_roles ?? [];
				const canUpdateWh =
					!closed &&
					(isAdmin || myRoles.includes('warehouse') || (myRoles.includes('member') && !myRoles.includes('manager')));
				const canUpdateMgr =
					!closed &&
					(isAdmin || myRoles.includes('manager') || (myRoles.includes('member') && !myRoles.includes('warehouse')));
				const whUsers = order.warehouse_members_detail ?? [];
				const mgrUsers = order.manager_members_detail ?? [];

				return (
					<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
						<Paper
							variant="outlined"
							sx={{ p: 2, borderRadius: 3 }}
						>
							<Stack
								direction="row"
								justifyContent="space-between"
								alignItems="center"
								spacing={1}
								flexWrap="wrap"
								useFlexGap
							>
								<Stack
									direction="row"
									spacing={1}
									alignItems="center"
								>
									<FuseSvgIcon
										size={18}
										color="warning"
									>
										lucide:warehouse
									</FuseSvgIcon>
									<Typography sx={{ fontWeight: 700, fontSize: 14 }}>Warehouse Status</Typography>
									<WarehouseStatusChip status={order.warehouse_status} />
								</Stack>
								{canUpdateWh && (
									<Button
										size="small"
										variant="contained"
										color="warning"
										onClick={() => setStatusModalScope('warehouse')}
										startIcon={<FuseSvgIcon size={14}>lucide:refresh-cw</FuseSvgIcon>}
										sx={{ textTransform: 'none', fontWeight: 600 }}
									>
										Update Warehouse Status
									</Button>
								)}
							</Stack>
							<Stack
								direction="row"
								spacing={0.5}
								alignItems="center"
								flexWrap="wrap"
								useFlexGap
								sx={{ mt: 1 }}
							>
								<Typography
									variant="caption"
									color="text.secondary"
									sx={{ fontWeight: 700 }}
								>
									Assigned Warehouse:
								</Typography>
								{whUsers.length === 0 ? (
									<Typography
										variant="caption"
										color="text.secondary"
									>
										Not allocated (Admin)
									</Typography>
								) : (
									whUsers.map((u) => (
										<Chip
											key={u.id}
											size="small"
											color="warning"
											variant="outlined"
											label={u.name}
										/>
									))
								)}
							</Stack>
							{order.warehouse_status_note && (
								<Typography
									variant="body2"
									sx={{ mt: 1, fontSize: 13 }}
								>
									{order.warehouse_status_note}
								</Typography>
							)}
							{order.warehouse_updated_at && (
								<Typography
									variant="caption"
									color="text.secondary"
									display="block"
									sx={{ mt: 0.5 }}
								>
									Last updated by {order.warehouse_updated_by_name ?? '—'} on{' '}
									{fmtDateTime(order.warehouse_updated_at)}
								</Typography>
							)}
						</Paper>

						<Paper
							variant="outlined"
							sx={{ p: 2, borderRadius: 3 }}
						>
							<Stack
								direction="row"
								justifyContent="space-between"
								alignItems="center"
								spacing={1}
								flexWrap="wrap"
								useFlexGap
							>
								<Stack
									direction="row"
									spacing={1}
									alignItems="center"
								>
									<FuseSvgIcon
										size={18}
										color="primary"
									>
										lucide:clipboard-check
									</FuseSvgIcon>
									<Typography sx={{ fontWeight: 700, fontSize: 14 }}>Manager Status</Typography>
									<ManagerStatusChip status={order.manager_status} />
								</Stack>
								{canUpdateMgr && (
									<Button
										size="small"
										variant="contained"
										color="primary"
										onClick={() => setStatusModalScope('manager')}
										startIcon={<FuseSvgIcon size={14}>lucide:refresh-cw</FuseSvgIcon>}
										sx={{ textTransform: 'none', fontWeight: 600 }}
									>
										Update Manager Status
									</Button>
								)}
							</Stack>
							<Stack
								direction="row"
								spacing={0.5}
								alignItems="center"
								flexWrap="wrap"
								useFlexGap
								sx={{ mt: 1 }}
							>
								<Typography
									variant="caption"
									color="text.secondary"
									sx={{ fontWeight: 700 }}
								>
									Assigned Managers:
								</Typography>
								{mgrUsers.length === 0 ? (
									<Typography
										variant="caption"
										color="text.secondary"
									>
										Not allocated (Admin)
									</Typography>
								) : (
									mgrUsers.map((u) => (
										<Chip
											key={u.id}
											size="small"
											color="primary"
											variant="outlined"
											label={u.name}
										/>
									))
								)}
							</Stack>
							{order.manager_status_note && (
								<Typography
									variant="body2"
									sx={{ mt: 1, fontSize: 13 }}
								>
									{order.manager_status_note}
								</Typography>
							)}
							{order.manager_updated_at && (
								<Typography
									variant="caption"
									color="text.secondary"
									display="block"
									sx={{ mt: 0.5 }}
								>
									Last updated by {order.manager_updated_by_name ?? '—'} on{' '}
									{fmtDateTime(order.manager_updated_at)}
								</Typography>
							)}
						</Paper>
					</div>
				);
			})()}

			{/* Visual Horizontal Stage Pipeline */}
			<Paper
				variant="outlined"
				sx={{ p: 2, borderRadius: 3 }}
			>
				<Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 2, flexWrap: 'wrap' }}>
					<OrderStatusChip status={order.status} />
					<JobWorkModeChip mode={order.job_work_mode} />
					{order.job_work_mode === 'internal' && order.warehouse_name && (
						<Chip
							size="small"
							color="info"
							variant="outlined"
							icon={<FuseSvgIcon size={13}>lucide:warehouse</FuseSvgIcon>}
							label={`Warehouse: ${order.warehouse_name}${order.warehouse_code ? ` (${order.warehouse_code})` : ''}`}
							sx={{ fontWeight: 600 }}
						/>
					)}
					{order.department_name && (
						<Chip
							size="small"
							color="success"
							variant="outlined"
							label={`Dept: ${order.department_name}`}
						/>
					)}
					{order.is_forced_order && <ForcedOrderChip />}
					<Chip
						size="small"
						variant="outlined"
						label={`${order.done_stages} / ${order.total_stages} stages done`}
					/>
					{order.current_stage && !closed && (
						<Chip
							size="small"
							color="info"
							variant="outlined"
							label={`Active stage: ${order.current_stage}`}
						/>
					)}
					<Box sx={{ flex: 1 }} />
					<Stack
						direction="row"
						spacing={0.5}
						alignItems="center"
						flexWrap="wrap"
						useFlexGap
					>
						<Typography
							variant="caption"
							color="text.secondary"
							sx={{ fontWeight: 700, mr: 0.5 }}
						>
							Allocated:
						</Typography>
						{(order.assigned_members_detail ?? []).length === 0 ? (
							<Chip
								size="small"
								variant="outlined"
								label="Admins only"
							/>
						) : (
							(order.assigned_members_detail ?? []).map((m) => (
								<Chip
									key={m.id}
									size="small"
									color="primary"
									variant="outlined"
									label={m.name}
								/>
							))
						)}
					</Stack>
				</Box>

				{order.stages.length > 0 && (
					<Box sx={{ mb: 2.5, overflowX: 'auto', pb: 0.5 }}>
						<Stepper
							activeStep={activeStepIdx === -1 ? order.stages.length : activeStepIdx}
							alternativeLabel
						>
							{order.stages.map((st) => (
								<Step
									key={st.id}
									completed={st.status === 'completed'}
								>
									<StepLabel
										optional={
											<Typography
												variant="caption"
												color="text.secondary"
											>
												{st.status === 'skipped'
													? 'Skipped'
													: `${fmtQty(st.received_total ?? 0)} / ${fmtQty(st.planned_qty)} ${st.uom_code ?? ''}`}
											</Typography>
										}
									>
										{st.category_name}
									</StepLabel>
								</Step>
							))}
						</Stepper>
					</Box>
				)}

				<div className="grid grid-cols-2 gap-x-8 gap-y-3 md:grid-cols-4">
					<Info
						label="Order date"
						value={fmtDate(order.order_date)}
						bold
					/>
					<Info
						label="Due date"
						value={fmtDate(order.due_date)}
					/>
					<Info
						label="Sales order"
						value={order.sales_order_number || 'Direct Force Order'}
					/>
					{canSeeClients && (
						<Info
							label="Customer PO"
							value={order.customer_po_ref || '—'}
						/>
					)}
					{canSeeClients && order.customer_name && (
						<Info
							label="Customer"
							value={order.customer_name}
						/>
					)}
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

				{/* External Job Worker & Warehouse Details — always visible to BOTH Admin & Manager */}
				{(() => {
					const assignedWorkers = order.assigned_workers_detail ?? [];
					const activeStageForAssign = order.stages.find(
						(s) => s.status === 'ready' || s.status === 'in_progress'
					);
					return (
						<Box
							sx={{
								mt: 2.5,
								pt: 2,
								borderTop: '1px dashed',
								borderColor: 'divider'
							}}
						>
							<Stack
								direction="row"
								justifyContent="space-between"
								alignItems="center"
								flexWrap="wrap"
								gap={1}
								sx={{ mb: 1.5 }}
							>
								<Stack
									direction="row"
									spacing={1}
									alignItems="center"
								>
									<FuseSvgIcon
										size={17}
										color="warning"
									>
										lucide:building-2
									</FuseSvgIcon>
									<Typography sx={{ fontWeight: 700, fontSize: 14 }}>
										{order.job_work_mode === 'external'
											? 'Job Worker Details'
											: 'Internal Warehouse & Production Unit Details'}
									</Typography>
									<JobWorkModeChip mode={order.job_work_mode} />
								</Stack>
								<Stack
									direction="row"
									spacing={1}
									alignItems="center"
								>
									{isAdmin && order.status !== 'cancelled' && (
										<Button
											size="small"
											variant={order.is_highlighted ? 'contained' : 'outlined'}
											color="warning"
											onClick={handleToggleHighlight}
											disabled={toggleHighlight.isPending}
											startIcon={<FuseSvgIcon size={14}>lucide:star</FuseSvgIcon>}
											sx={{ textTransform: 'none', fontWeight: 600 }}
										>
											{order.is_highlighted ? 'Highlighted Ongoing' : 'Highlight Ongoing'}
										</Button>
									)}
									{order.job_work_mode !== 'external' &&
										!closed &&
										perms.editOrder &&
										activeStageForAssign &&
										assignedWorkers.length === 0 && (
											<Button
												size="small"
												variant="outlined"
												color="warning"
												onClick={() => openStage('assign', activeStageForAssign)}
												startIcon={<FuseSvgIcon size={14}>lucide:user-plus</FuseSvgIcon>}
												sx={{ textTransform: 'none', fontWeight: 600 }}
											>
												Assign Operator
											</Button>
										)}
								</Stack>
							</Stack>

							<div className={order.job_work_mode === 'internal' ? 'grid grid-cols-1 gap-3 md:grid-cols-2' : 'grid grid-cols-1 gap-3'}>
								{/* Internal Warehouse Card — shown ONLY for Internal Job Work */}
								{order.job_work_mode === 'internal' && (
									<Paper
										variant="outlined"
										sx={{
											p: 1.5,
											borderRadius: 2,
											bgcolor: (t) =>
												t.palette.mode === 'dark' ? 'rgba(59,130,246,0.06)' : 'rgba(59,130,246,0.04)',
											borderColor: 'info.light'
										}}
									>
										<Stack
											direction="row"
											justifyContent="space-between"
											alignItems="center"
											spacing={1}
										>
											<Typography
												variant="caption"
												color="text.secondary"
												sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.4 }}
											>
												Internal Warehouse / Department
											</Typography>
											{order.warehouse && (isAdmin || perms.editOrder) && (
												<Button
													size="small"
													variant="text"
													onClick={openWhEdit}
													startIcon={<FuseSvgIcon size={12}>lucide:pencil</FuseSvgIcon>}
													sx={{ textTransform: 'none', py: 0, minHeight: 0, fontSize: 11.5 }}
												>
													Edit Warehouse Info
												</Button>
											)}
										</Stack>
										<Stack
											spacing={0.5}
											sx={{ mt: 0.6 }}
										>
											<Typography sx={{ fontWeight: 700, fontSize: 14 }}>
												Warehouse Name: {order.warehouse_name || 'Not selected yet'}
											</Typography>
											{order.warehouse_code && (
												<Typography
													variant="body2"
													sx={{ fontSize: 13 }}
												>
													<b>Warehouse ID:</b> {order.warehouse_code}
												</Typography>
											)}
											<Typography
												variant="body2"
												sx={{ fontSize: 13 }}
											>
												<b>Contact Number:</b>{' '}
												{order.warehouse_phone || (
													<Typography
														component="span"
														variant="caption"
														color="text.secondary"
													>
														Not set
													</Typography>
												)}
												{order.warehouse_contact_person ? ` (${order.warehouse_contact_person})` : ''}
											</Typography>
											<Typography
												variant="body2"
												sx={{ fontSize: 13 }}
											>
												<b>Address:</b>{' '}
												{order.warehouse_address || order.warehouse_location || (
													<Typography
														component="span"
														variant="caption"
														color="text.secondary"
													>
														Not set
													</Typography>
												)}
											</Typography>
										</Stack>
										{order.department_name && (
											<Stack
												direction="row"
												spacing={1}
												flexWrap="wrap"
												useFlexGap
												sx={{ mt: 0.75 }}
											>
												<Chip
													size="small"
													color="success"
													variant="outlined"
													label={`Dept: ${order.department_name}`}
													sx={{ height: 20, fontSize: 11 }}
												/>
											</Stack>
										)}
									</Paper>
								)}

								{/* Job Worker(s) Card */}
								<Paper
									variant="outlined"
									sx={{ p: 1.5, borderRadius: 2 }}
								>
									<Typography
										variant="caption"
										color="text.secondary"
										sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.4 }}
									>
										{order.job_work_mode === 'external'
											? `Assigned Job Worker (${assignedWorkers.length})`
											: `Assigned Operator (${assignedWorkers.length})`}
									</Typography>
									{assignedWorkers.length === 0 ? (
										<Typography
											variant="body2"
											color="text.secondary"
											sx={{ mt: 0.5, fontSize: 13 }}
										>
											{order.job_work_mode === 'external'
												? 'Ready to dispatch raw materials from your warehouse. Click Issue Material DC below to begin.'
												: 'No operator assigned yet. Assign an operator on the active stage below.'}
										</Typography>
									) : (
										<Stack
											spacing={1}
											sx={{ mt: 0.6 }}
										>
											{assignedWorkers.map((w) => (
												<Box
													key={w.assignment_id}
													sx={{
														pb: assignedWorkers.length > 1 ? 0.75 : 0,
														borderBottom: assignedWorkers.length > 1 ? '1px solid' : 'none',
														borderColor: 'divider'
													}}
												>
													<Stack
														direction="row"
														justifyContent="space-between"
														alignItems="center"
														flexWrap="wrap"
														gap={0.5}
													>
														<Typography sx={{ fontWeight: 700, fontSize: 13.5 }}>
															{w.name}{' '}
															<Typography
																component="span"
																variant="caption"
																color="text.secondary"
															>
																({w.worker_code})
															</Typography>
														</Typography>
														<Chip
															size="small"
															variant="outlined"
															color="primary"
															label={`${w.stage_name}${w.job_type_name ? ` · ${w.job_type_name}` : ''}`}
															sx={{ height: 20, fontSize: 11 }}
														/>
													</Stack>
													<Typography
														variant="caption"
														color="text.secondary"
														sx={{ display: 'block', mt: 0.25 }}
													>
														{[
															w.contact_person ? `Contact: ${w.contact_person}` : null,
															w.phone ? `Ph: ${w.phone}` : null,
															w.city || w.address ? `Location: ${[w.address, w.city].filter(Boolean).join(', ')}` : null,
															w.gst_number ? `GST: ${w.gst_number}` : null
														]
															.filter(Boolean)
															.join(' · ') || 'No contact details recorded'}
													</Typography>
													<Typography
														variant="caption"
														sx={{ display: 'block', mt: 0.25, fontWeight: 600 }}
													>
														Qty: {fmtQty(w.assigned_qty)} {order.uom_code} · Rate: ₹
														{Number(w.rate || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })} /{' '}
														{order.uom_code} · Est. Payable:{' '}
														<b>
															₹
															{Number(w.estimated_cost || 0).toLocaleString('en-IN', {
																minimumFractionDigits: 2,
																maximumFractionDigits: 2
															})}
														</b>
													</Typography>
												</Box>
											))}
										</Stack>
									)}
								</Paper>
							</div>
						</Box>
					);
				})()}
			</Paper>

			{/* Guided Next-Step Action Banner so clients & operators never get confused */}
			{order.status !== 'cancelled' &&
				(() => {
					const activeStage = order.stages.find((s) => s.status === 'ready' || s.status === 'in_progress');
					const activeAssigns = (activeStage?.assignments ?? []).filter((a) => a.status !== 'cancelled');
					const needsIssue = activeAssigns.find(
						(a) => (a.status === 'open' || a.status === 'partial') && a.issues_count === 0
					);
					const needsReceive = activeAssigns.find(
						(a) => (a.status === 'open' || a.status === 'partial') && a.issues_count > 0
					);
					const allReceived =
						activeAssigns.length > 0 && activeAssigns.every((a) => a.status === 'received');

					let stepNum = 1;
					let headline = '';
					let detail = '';
					let actionEl: React.ReactNode = null;

					const isExt = order.job_work_mode === 'external';
					if (order.status === 'completed') {
						stepNum = isExt ? 5 : 5;
						headline = isExt
							? 'All stages finished — Ready for PO & Balance Payment Approval'
							: 'All In-House Production Stages Finished';
						detail = isExt
							? 'Review received quantities, damaged/missing deductions, and approve balance payment below.'
							: 'All internal production stages are complete. Goods are ready in your in-house inventory.';
						actionEl = isExt ? (
							<Button
								size="small"
								variant="contained"
								color="success"
								component={Link}
								to={`/apps/jobwork/operations?tab=bills&order=${order.id}`}
								startIcon={<FuseSvgIcon size={15}>lucide:receipt</FuseSvgIcon>}
								sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
							>
								Go to Worker Bills
							</Button>
						) : null;
					} else if (activeStage && activeAssigns.length === 0) {
						if (isExt) {
							stepNum = 2;
							headline = `Next Step: Issue Raw Materials (Outward DC) to Job Worker`;
							detail = `Dispatch raw materials from your warehouse for "${activeStage.category_name}". Inventory deduction can be deferred until return reconciliation.`;
							actionEl = perms.editOrder ? (
								<Stack
									direction="row"
									spacing={1}
									flexWrap="wrap"
									useFlexGap
								>
									{!activeStage.job_sheet && (
										<Button
											size="small"
											variant="outlined"
											color="secondary"
											onClick={() => openStage('sheet', activeStage)}
											startIcon={<FuseSvgIcon size={15}>lucide:scissors</FuseSvgIcon>}
											sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
										>
											Cutting Sheet (optional)
										</Button>
									)}
									<Button
										size="small"
										variant="contained"
										disabled={prepareExternal.isPending}
										onClick={() => handleDirectExternalIssue(activeStage)}
										startIcon={<FuseSvgIcon size={15}>lucide:truck</FuseSvgIcon>}
										sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
									>
										{prepareExternal.isPending ? 'Preparing…' : 'Issue Material DC'}
									</Button>
								</Stack>
							) : null;
						} else {
							stepNum = 2;
							headline = `Next Step: Assign Operator to "${activeStage.category_name}"`;
							detail =
								'Optionally generate a Cutting Job Sheet first, then assign an internal operator to this active stage.';
							actionEl = perms.editOrder ? (
								<Stack
									direction="row"
									spacing={1}
									flexWrap="wrap"
									useFlexGap
								>
									{!activeStage.job_sheet && (
										<Button
											size="small"
											variant="outlined"
											color="secondary"
											onClick={() => openStage('sheet', activeStage)}
											startIcon={<FuseSvgIcon size={15}>lucide:scissors</FuseSvgIcon>}
											sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
										>
											1. Cutting Sheet (optional)
										</Button>
									)}
									<Button
										size="small"
										variant="contained"
										onClick={() => openStage('assign', activeStage)}
										startIcon={<FuseSvgIcon size={15}>lucide:user-plus</FuseSvgIcon>}
										sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
									>
										Assign Operator Now
									</Button>
								</Stack>
							) : null;
						}
					} else if (activeStage && needsIssue) {
						stepNum = isExt ? 2 : 3;
						headline = `Next Step: Issue Raw Materials (Outward DC) to ${needsIssue.worker_name}`;
						detail = `Stage "${activeStage.category_name}" is ready. Dispatch raw materials from your in-house warehouse to generate an Outward DC.`;
						actionEl = perms.editOrder ? (
							<Button
								size="small"
								variant="contained"
								onClick={() => setIssueTarget({ assignment: needsIssue, sheet: activeStage.job_sheet })}
								startIcon={<FuseSvgIcon size={15}>lucide:truck</FuseSvgIcon>}
								sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
							>
								Issue Material DC
							</Button>
						) : null;
					} else if (activeStage && needsReceive) {
						stepNum = isExt ? 3 : 4;
						headline = `Next Step: Receive Output (Inward DC) from ${needsReceive.worker_name}`;
						detail = `Materials have been issued for "${activeStage.category_name}". Record good, damaged, and missing output when processed goods return.`;
						actionEl = perms.editOrder ? (
							<Button
								size="small"
								variant="contained"
								color="info"
								onClick={() => setReceiveTarget(needsReceive)}
								startIcon={<FuseSvgIcon size={15}>lucide:package-check</FuseSvgIcon>}
								sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
							>
								Receive Output DC
							</Button>
						) : null;
					} else if (activeStage && allReceived) {
						stepNum = isExt ? 4 : 5;
						headline = `Next Step: Confirm "${activeStage.category_name}" Finished`;
						detail =
							'All outputs on this stage are received. Confirm completion to unlock the next production stage.';
						actionEl = perms.confirmStage ? (
							<Button
								size="small"
								variant="contained"
								color="success"
								onClick={() => openStage('confirm', activeStage)}
								startIcon={<FuseSvgIcon size={15}>lucide:check-circle-2</FuseSvgIcon>}
								sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
							>
								Confirm Stage Finished
							</Button>
						) : null;
					}

					const readyNextStages = order.stages.filter(
						(s) =>
							(s.status === 'ready' || s.status === 'in_progress') &&
							Boolean(s.prev_stage_name) &&
							Number(s.ready_to_start_qty ?? 0) > 0
					);
					const proceedNextEls =
						readyNextStages.length > 0 && perms.editOrder
							? readyNextStages.map((nextSt) => (
									<Button
										key={nextSt.id}
										size="small"
										variant="contained"
										color="success"
										disabled={isExt && prepareExternal.isPending}
										onClick={() => {
											const qty = Number(nextSt.ready_to_start_qty ?? 0);
											if (isExt) {
												handleDirectExternalIssue(nextSt, qty > 0 ? qty : undefined);
											} else {
												setAssignInitialQty(qty > 0 ? qty : null);
												openStage('assign', nextSt);
											}
										}}
										startIcon={<FuseSvgIcon size={15}>lucide:arrow-right-circle</FuseSvgIcon>}
										sx={{ textTransform: 'none', whiteSpace: 'nowrap', fontWeight: 700 }}
									>
										Proceed {fmtQty(nextSt.ready_to_start_qty)} {nextSt.uom_code} to{' '}
										{nextSt.category_name} →
									</Button>
								))
							: null;

					if (!headline && !proceedNextEls) return null;

					const flowSteps = isExt
						? [
								{ n: 1, label: 'Cutting Sheet' },
								{ n: 2, label: 'Issue Material DC' },
								{ n: 3, label: 'Receive Output DC' },
								{ n: 4, label: 'Confirm Stage' },
								{ n: 5, label: 'PO & Payment' }
							]
						: [
								{ n: 1, label: 'Cutting Sheet' },
								{ n: 2, label: 'Assign Operator' },
								{ n: 3, label: 'Issue Material' },
								{ n: 4, label: 'Receive Output' },
								{ n: 5, label: 'Confirm Stage' }
							];

					return (
						<Paper
							variant="outlined"
							sx={{
								p: 2,
								borderRadius: 3,
								borderColor: order.status === 'completed' ? 'success.main' : 'primary.main',
								bgcolor: (theme) =>
									order.status === 'completed'
										? theme.palette.mode === 'dark'
											? 'rgba(34,197,94,0.08)'
											: 'rgba(34,197,94,0.05)'
										: theme.palette.mode === 'dark'
											? 'rgba(59,130,246,0.08)'
											: 'rgba(59,130,246,0.04)'
							}}
						>
							<Stack
								direction={{ xs: 'column', md: 'row' }}
								spacing={1.5}
								justifyContent="space-between"
								alignItems={{ xs: 'flex-start', md: 'center' }}
							>
								<Box>
									<Stack
										direction="row"
										spacing={0.75}
										alignItems="center"
										flexWrap="wrap"
										useFlexGap
										sx={{ mb: 0.75 }}
									>
										{flowSteps.map((fs, i) => (
											<Stack
												key={fs.n}
												direction="row"
												spacing={0.5}
												alignItems="center"
											>
												<Chip
													size="small"
													label={`${fs.n}. ${fs.label}`}
													color={
														fs.n === stepNum
															? 'primary'
															: fs.n < stepNum
																? 'success'
																: 'default'
													}
													variant={fs.n === stepNum ? 'filled' : 'outlined'}
													sx={{ height: 22, fontSize: 11, fontWeight: fs.n === stepNum ? 700 : 500 }}
												/>
												{i < flowSteps.length - 1 && (
													<Typography
														variant="caption"
														color="text.disabled"
													>
														→
													</Typography>
												)}
											</Stack>
										))}
									</Stack>
									<Typography sx={{ fontWeight: 700, fontSize: 14.5 }}>{headline}</Typography>
									<Typography
										variant="caption"
										color="text.secondary"
									>
										{detail}
									</Typography>
									{readyNextStages.map((nextSt) => (
										<Typography
											key={nextSt.id}
											variant="caption"
											color="success.dark"
											sx={{ display: 'block', mt: 0.5, fontWeight: 700 }}
										>
											{fmtQty(nextSt.ready_to_start_qty)} {nextSt.uom_code} received from{' '}
											{nextSt.prev_stage_name} is ready to proceed to {nextSt.category_name}{' '}
											immediately!
										</Typography>
									))}
								</Box>
								<Stack
									direction="row"
									spacing={1}
									flexWrap="wrap"
									useFlexGap
									alignItems="center"
								>
									{proceedNextEls}
									{actionEl}
								</Stack>
							</Stack>
						</Paper>
					);
				})()}

			<Typography sx={{ fontWeight: 700, fontSize: 18, mt: 1 }}>Process Stages & Execution</Typography>
			<Stack spacing={1.5}>
				{order.stages.map((s) => (
					<StageCard
						key={s.id}
						stage={s}
						isExternal={order.job_work_mode === 'external'}
						orderClosed={closed}
						canEdit={perms.editOrder}
						canConfirm={perms.confirmStage}
						onConfirm={() => openStage('confirm', s)}
						onSkip={() => openStage('skip', s)}
						onEdit={() => openStage('edit', s)}
						onReopen={() => openStage('reopen', s)}
						onUnskip={() => doUnskip(s)}
						onAssignWorker={() => openStage('assign', s)}
						onDirectIssue={(qty) => handleDirectExternalIssue(s, qty)}
						onOpenJobSheet={() => openStage('sheet', s)}
						onIssueMaterial={(a) => setIssueTarget({ assignment: a, sheet: s.job_sheet })}
						onReceiveMaterial={(a) => setReceiveTarget(a)}
						onCancelAssignment={(a) => setCancelAssignTarget(a)}
					/>
				))}
			</Stack>

			{order.job_work_mode === 'external' && (
				<JobWorkOrderAccountsPanel
					order={order}
					canManage={perms.confirmStage || isAdmin}
					isAdmin={isAdmin}
					canRaisePo={
						isAdmin ||
						perms.editOrder ||
						(order.my_allocation_roles ?? []).includes('manager') ||
						(order.my_allocation_roles ?? []).includes('warehouse')
					}
				/>
			)}

			<ReservationsPanel
				orderId={order.id}
				canManage={perms.manageReservation}
				orderClosed={closed}
			/>

			<Paper
				variant="outlined"
				sx={{ p: 2, borderRadius: 3 }}
			>
				<Typography sx={{ fontWeight: 700, mb: 1 }}>Activity Trail</Typography>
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

			{/* Stage & Operational Dialogs */}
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
			<AssignWorkerDialog
				open={dialog === 'assign'}
				stage={stage}
				order={order}
				initialQty={assignInitialQty}
				onClose={() => {
					setDialog(null);
					setAssignInitialQty(null);
				}}
			/>
			<JobSheetDialog
				open={dialog === 'sheet'}
				stage={stage}
				onClose={() => setDialog(null)}
			/>
			<IssueMaterialDialog
				open={!!issueTarget}
				assignment={issueTarget?.assignment ?? null}
				jobSheet={issueTarget?.sheet ?? null}
				onClose={() => setIssueTarget(null)}
			/>
			{(() => {
				const currentReceiveStage = receiveTarget
					? order.stages.find((s) => s.id === receiveTarget.stage)
					: null;
				const nextStageForReceive = currentReceiveStage
					? order.stages.find(
							(s) =>
								s.sequence > currentReceiveStage.sequence &&
								s.status !== 'skipped' &&
								s.status !== 'completed'
						)
					: null;
				return (
					<ReceiveMaterialDialog
						open={!!receiveTarget}
						assignment={receiveTarget}
						nextStage={
							nextStageForReceive
								? { id: nextStageForReceive.id, category_name: nextStageForReceive.category_name }
								: null
						}
						onProceedNextStage={(nextStageId, goodQty) => {
							const targetStage = order.stages.find((s) => s.id === nextStageId);
							if (!targetStage) return;
							if (order.job_work_mode === 'external') {
								handleDirectExternalIssue(targetStage, goodQty > 0 ? goodQty : undefined);
							} else {
								setAssignInitialQty(goodQty > 0 ? goodQty : null);
								openStage('assign', targetStage);
							}
						}}
						onClose={() => setReceiveTarget(null)}
					/>
				);
			})()}
			<ReasonActionDialog
				open={!!cancelAssignTarget}
				title="Cancel worker assignment"
				description={`Cancel assignment for ${cancelAssignTarget?.worker_name ?? ''}? Only open assignments without posted issues or receipts can be cancelled.`}
				submitLabel="Cancel assignment"
				saving={cancelAssign.isPending}
				onClose={() => setCancelAssignTarget(null)}
				onConfirm={doCancelAssignment}
			/>
			<EditOrderDialog
				open={editOrder}
				order={order}
				onClose={() => setEditOrder(false)}
			/>
			<MigrateOrderModeDialog
				open={migrateOpen}
				order={order}
				onClose={() => setMigrateOpen(false)}
				onMigrated={(res) => {
					if (res.migration_type === 'split' && res.migrated_order) {
						navigate(`/apps/jobwork/orders/${res.migrated_order.id}`);
					}
				}}
			/>
			<AllocateMembersDialog
				open={allocateOpen}
				order={order}
				onClose={() => setAllocateOpen(false)}
			/>
			<UpdateOrderStatusDialog
				open={!!statusModalScope}
				order={order}
				initialScope={statusModalScope ?? undefined}
				onClose={() => setStatusModalScope(null)}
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

			<FormDialog
				open={whEditOpen}
				title={`${order.job_work_mode === 'external' ? 'External Workshop' : 'Warehouse'} Details — ${order.warehouse_code ?? ''}`}
				submitLabel="Save Details"
				saving={updateWarehouse.isPending}
				onClose={() => setWhEditOpen(false)}
				onSubmit={saveWhInfo}
				maxWidth="xs"
			>
				<TextField
					size="small"
					required
					label={order.job_work_mode === 'external' ? 'Workshop Name' : 'Warehouse Name'}
					value={whName}
					onChange={(e) => setWhName(e.target.value)}
					placeholder="e.g. A1 Zipper Finishing Workshop"
				/>
				<TextField
					size="small"
					label="Contact Number"
					value={whPhone}
					onChange={(e) => setWhPhone(e.target.value)}
					placeholder="e.g. +91 98422 12345"
				/>
				<TextField
					size="small"
					label="Contact Person (optional)"
					value={whContact}
					onChange={(e) => setWhContact(e.target.value)}
				/>
				<TextField
					size="small"
					label="Address"
					multiline
					minRows={2}
					value={whAddress}
					onChange={(e) => setWhAddress(e.target.value)}
					placeholder="Full address of external workshop / warehouse"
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
