'use client';

import { useMemo, useState } from 'react';
import { Alert, Box, Button, Chip, IconButton, MenuItem, Paper, Stack, TextField, Tooltip, Typography } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import { useNavigate, useSearchParams } from 'react-router';
import { GradientButton, KpiTile } from '@/components/admin/AdminUI';
import PageShell from '../ui/PageShell';
import MasterTable, { MasterColumn } from '../ui/MasterTable';
import {
	ForcedOrderChip,
	JobWorkModeChip,
	ManagerStatusChip,
	OrderStatusChip,
	WarehouseStatusChip
} from '../ui/StatusChips';
import { jobworkAccent } from '../ui/accent';
import { fmtCurrency, fmtDate, fmtQty, isDateOverdue } from '../ui/format';
import { useJobWorkPerms } from '../ui/usePerms';
import { DateRangeFilterBar, DateRangeValue } from '../ui/DateRangeFilterBar';
import { JobWorkModeSelector } from '../ui/JobWorkModeSelector';
import { AllocateMembersDialog } from '../ui/AllocateMembersDialog';
import { UpdateOrderStatusDialog } from '../ui/UpdateOrderStatusDialog';
import { ForceOrderDialog } from '../forms/ForceOrderDialog';
import MigrateOrderModeDialog from '../forms/MigrateOrderModeDialog';
import {
	useJobWorkCompanyMembers,
	useJobWorkOrders,
	useToggleHighlightOrder
} from '../../api/hooks/useJobWorkOrders';
import { useJobWorkDashboard } from '../../api/hooks/useJobWorkOperations';
import { useErrorMessage, useJobWorkStatus } from '../../api/hooks/useJobWorkSetup';
import SetupBanner from '../ui/SetupBanner';
import { JobWorkMode, JobWorkOrder } from '../../api/types';

function JobWorkOrdersView() {
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const rawMode = (searchParams.get('mode') || '').toLowerCase();
	const workMode: JobWorkMode | '' = rawMode === 'external' || rawMode === 'internal' ? rawMode : '';

	const setWorkMode = (next: JobWorkMode | '') => {
		const nextParams = new URLSearchParams(searchParams);
		if (next) {
			nextParams.set('mode', next);
		} else {
			nextParams.delete('mode');
		}
		setSearchParams(nextParams, { replace: true });
	};

	const perms = useJobWorkPerms();
	const { data: statusInfo } = useJobWorkStatus();
	const isAdmin = !!statusInfo?.is_admin;
	const canSeeClients = statusInfo?.can_view_client_details ?? perms.canViewClientDetails;
	const allocRoles = statusInfo?.allocation_roles;

	const [dateRange, setDateRange] = useState<DateRangeValue>({ date_from: '', date_to: '' });
	const [status, setStatus] = useState('');
	const [memberFilter, setMemberFilter] = useState('');
	const [allocateTarget, setAllocateTarget] = useState<JobWorkOrder | null>(null);
	const [statusTarget, setStatusTarget] = useState<JobWorkOrder | null>(null);
	const [migrateTarget, setMigrateTarget] = useState<JobWorkOrder | null>(null);
	const [forceOpen, setForceOpen] = useState(false);

	const queryParams = useMemo(
		() => ({
			date_from: dateRange.date_from || undefined,
			date_to: dateRange.date_to || undefined,
			assigned_member: memberFilter || undefined,
			job_work_mode: workMode || undefined
		}),
		[dateRange, memberFilter, workMode]
	);

	const { data = [], isLoading, error } = useJobWorkOrders(queryParams);
	const toggleHighlight = useToggleHighlightOrder();
	const { data: dash } = useJobWorkDashboard({
		date_from: dateRange.date_from || undefined,
		date_to: dateRange.date_to || undefined,
		job_work_mode: workMode || undefined
	});
	const { data: companyMembers = [] } = useJobWorkCompanyMembers(isAdmin);
	const errorMessage = useErrorMessage(error);

	const rows = useMemo(() => {
		if (!status) return data;
		if (status === 'highlighted') {
			return data.filter((o) => Boolean(o.is_highlighted));
		}
		if (status === 'overdue') {
			return data.filter(
				(o) => (o.status === 'pending' || o.status === 'in_progress') && isDateOverdue(o.due_date)
			);
		}
		if (status === 'forced') {
			return data.filter((o) => o.is_forced_order);
		}
		return data.filter((o) => o.status === status);
	}, [data, status]);

	const columns: MasterColumn<JobWorkOrder>[] = [
		{
			header: 'Job order',
			render: (r) => (
				<Box>
					<Stack
						direction="row"
						spacing={0.75}
						alignItems="center"
						flexWrap="wrap"
						useFlexGap
					>
						{isAdmin && r.status !== 'cancelled' && (
							<Tooltip title={r.is_highlighted ? 'Remove Admin Highlight' : 'Highlight Ongoing Job Work'}>
								<IconButton
									size="small"
									color={r.is_highlighted ? 'warning' : 'default'}
									onClick={(e) => {
										e.stopPropagation();
										toggleHighlight.mutate({ id: r.id, is_highlighted: !r.is_highlighted });
									}}
									sx={{ p: 0.25 }}
								>
									<FuseSvgIcon size={14}>lucide:star</FuseSvgIcon>
								</IconButton>
							</Tooltip>
						)}
						<Typography
							component={Link}
							to={`/apps/jobwork/orders/${r.id}`}
							sx={{ fontWeight: 700, fontSize: 13.5, '&:hover': { color: jobworkAccent.solid } }}
						>
							{r.order_number}
						</Typography>
						{r.is_highlighted && (
							<Chip
								size="small"
								color="warning"
								label="Highlighted"
								icon={<FuseSvgIcon size={11}>lucide:star</FuseSvgIcon>}
								sx={{ height: 20, fontSize: 10.5, fontWeight: 700 }}
							/>
						)}
						<JobWorkModeChip mode={r.job_work_mode} />
						{r.warehouse_code && (
							<Chip
								size="small"
								variant="outlined"
								color={
									r.warehouse_type === 'internal'
										? 'info'
										: r.warehouse_type === 'external'
											? 'warning'
											: 'default'
								}
								label={r.warehouse_code}
								sx={{ height: 20, fontSize: 10.5, fontWeight: 700 }}
							/>
						)}
						{r.is_forced_order && <ForcedOrderChip />}
					</Stack>
					<Typography
						variant="caption"
						display="block"
						color="text.secondary"
					>
						{r.sales_order_number || 'Direct Force Order'}
						{canSeeClients && r.customer_po_ref ? ` · PO ${r.customer_po_ref}` : ''}
						{r.department_name ? ` · Dept: ${r.department_name}` : ''}
					</Typography>
				</Box>
			)
		},
		{
			header: 'Order Date',
			render: (r) => (
				<Typography sx={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}>
					{fmtDate(r.order_date)}
				</Typography>
			)
		},
		...(canSeeClients ? [{ header: 'Customer', render: (r: JobWorkOrder) => r.customer_name || '—' }] : []),
		{
			header: 'Item',
			render: (r) => (
				<Box>
					<Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{r.product_name}</Typography>
					<Typography
						variant="caption"
						color="text.secondary"
					>
						{r.product_code}
					</Typography>
				</Box>
			)
		},
		{
			header: 'Job work qty',
			align: 'right',
			render: (r) => `${fmtQty(r.qty_for_job_work)} ${r.uom_code}`
		},
		{
			header: 'Progress',
			render: (r) => (
				<Box>
					<Typography sx={{ fontSize: 13 }}>
						{r.done_stages} / {r.total_stages} stages
					</Typography>
					{r.current_stage && r.status !== 'cancelled' && (
						<Chip
							size="small"
							variant="outlined"
							label={`Now: ${r.current_stage}`}
							sx={{ mt: 0.5 }}
						/>
					)}
				</Box>
			)
		},
		{
			header: 'Allocated (WH / Mgr)',
			render: (r) => {
				const whList = r.warehouse_members_detail ?? [];
				const mgrList = r.manager_members_detail ?? [];
				const legacyOnly =
					whList.length === 0 && mgrList.length === 0 ? (r.assigned_members_detail ?? []) : [];
				return (
					<Stack
						direction="row"
						spacing={0.5}
						alignItems="center"
						flexWrap="wrap"
						useFlexGap
					>
						{whList.map((m) => (
							<Chip
								key={`wh-${m.id}`}
								size="small"
								color="warning"
								variant="outlined"
								label={`WH: ${m.name}`}
							/>
						))}
						{mgrList.map((m) => (
							<Chip
								key={`mgr-${m.id}`}
								size="small"
								color="primary"
								variant="outlined"
								label={`Mgr: ${m.name}`}
							/>
						))}
						{legacyOnly.map((m) => (
							<Chip
								key={`m-${m.id}`}
								size="small"
								color="primary"
								variant="outlined"
								label={m.name}
							/>
						))}
						{whList.length === 0 && mgrList.length === 0 && legacyOnly.length === 0 && (
							<Typography
								variant="caption"
								color="text.secondary"
							>
								Admins only
							</Typography>
						)}
						{isAdmin && (
							<Tooltip title="Allocate Warehouse & Managers">
								<IconButton
									size="small"
									color="primary"
									onClick={() => setAllocateTarget(r)}
								>
									<FuseSvgIcon size={15}>lucide:user-plus</FuseSvgIcon>
								</IconButton>
							</Tooltip>
						)}
					</Stack>
				);
			}
		},
		{
			header: 'Due Date',
			render: (r) => {
				const overdue = (r.status === 'pending' || r.status === 'in_progress') && isDateOverdue(r.due_date);
				return (
					<Typography
						variant="body2"
						color={overdue ? 'error.main' : 'text.primary'}
						sx={{ fontWeight: overdue ? 700 : 400, whiteSpace: 'nowrap' }}
					>
						{fmtDate(r.due_date)}
						{overdue ? ' !' : ''}
					</Typography>
				);
			}
		},
		{
			header: 'Workflow Status',
			render: (r) => (
				<Stack
					spacing={0.5}
					alignItems="flex-start"
				>
					<OrderStatusChip status={r.status} />
					<Stack
						direction="row"
						spacing={0.5}
						flexWrap="wrap"
						useFlexGap
					>
						<WarehouseStatusChip status={r.warehouse_status} />
						<ManagerStatusChip status={r.manager_status} />
					</Stack>
					<Stack
						direction="row"
						spacing={0.5}
						flexWrap="wrap"
						useFlexGap
						sx={{ mt: 0.25 }}
					>
						{r.status !== 'cancelled' && (r.my_allocation_roles?.length > 0 || isAdmin) && (
							<Button
								size="small"
								variant="outlined"
								color="primary"
								onClick={() => setStatusTarget(r)}
								startIcon={<FuseSvgIcon size={13}>lucide:refresh-cw</FuseSvgIcon>}
								sx={{ textTransform: 'none', py: 0.15, px: 1, fontSize: 11.5 }}
							>
								Update Status
							</Button>
						)}
						{(perms.editOrder || isAdmin) && r.status !== 'completed' && r.status !== 'cancelled' && (
							<Button
								size="small"
								variant="outlined"
								color={r.job_work_mode === 'internal' ? 'info' : 'success'}
								onClick={() => setMigrateTarget(r)}
								startIcon={<FuseSvgIcon size={13}>lucide:arrow-right-left</FuseSvgIcon>}
								sx={{ textTransform: 'none', py: 0.15, px: 1, fontSize: 11.5 }}
							>
								{r.job_work_mode === 'internal' ? 'To External' : 'To Internal'}
							</Button>
						)}
					</Stack>
				</Stack>
			)
		}
	];

	return (
		<PageShell
			title="Job Work Orders"
			subtitle="External & Internal job work orders — switch or split-migrate between modes at any stage"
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
						component={Link}
						to="/apps/jobwork/overview"
						startIcon={<FuseSvgIcon size={15}>lucide:bar-chart-3</FuseSvgIcon>}
						sx={{ textTransform: 'none' }}
					>
						Overview & Charts
					</Button>
					<Button
						variant="outlined"
						component={Link}
						to="/apps/jobwork/operations"
						startIcon={<FuseSvgIcon size={15}>lucide:activity</FuseSvgIcon>}
						sx={{ textTransform: 'none' }}
					>
						Operations & Bill Passing
					</Button>
				</Stack>
			}
		>
			<SetupBanner />

			<JobWorkModeSelector
				value={workMode}
				onChange={setWorkMode}
				allowAll
				compact
				externalCount={dash?.orders.external ?? 0}
				internalCount={dash?.orders.internal ?? 0}
			/>

			{statusInfo && !isAdmin && (
				<Alert
					severity="info"
					icon={<FuseSvgIcon size={18}>lucide:user-check</FuseSvgIcon>}
				>
					<b>
						{allocRoles?.is_warehouse_member && allocRoles?.is_manager_member
							? 'Warehouse & Manager Workspace:'
							: allocRoles?.is_warehouse_member
								? 'Warehouse Login Workspace:'
								: allocRoles?.is_manager_member
									? 'Manager Login Workspace:'
									: 'Allocated Job Work:'}
					</b>{' '}
					Showing <b>only the Job Work Orders assigned to you</b> by Admin. Click <b>Update Status</b> on any
					row or open an order to post issues, receipts, and stage updates.
				</Alert>
			)}

			<DateRangeFilterBar
				label="Order Date Filter"
				value={dateRange}
				onChange={setDateRange}
			/>

			{dash && (
				<div className="grid grid-cols-2 gap-3 md:grid-cols-5">
					<KpiTile
						label="In Progress"
						value={dash.orders.in_progress}
						hint={`${dash.orders.pending} not started · ${dash.orders.completed} done`}
						icon="lucide:loader"
						color="#0284c7"
						tint="rgba(2, 132, 199, 0.12)"
					/>
					<KpiTile
						label="Overdue Orders"
						value={dash.orders.overdue}
						hint={`${dash.operations.overdue_assignments} overdue worker jobs`}
						icon="lucide:alert-triangle"
						color={dash.orders.overdue > 0 ? '#dc2626' : '#059669'}
						tint={dash.orders.overdue > 0 ? 'rgba(220, 38, 38, 0.12)' : 'rgba(5, 150, 105, 0.12)'}
					/>
					<KpiTile
						label="Active WIP Jobs"
						value={dash.operations.active_assignments}
						hint={`${fmtQty(dash.operations.pending_receipt_qty)} pending receipt`}
						icon="lucide:users"
						color="#7c3aed"
						tint="rgba(124, 58, 237, 0.12)"
					/>
					<KpiTile
						label="Overall Yield"
						value={`${dash.operations.overall_yield_percent.toFixed(1)}%`}
						hint={`${dash.operations.unbilled_receipts_count} unbilled receipts`}
						icon="lucide:check-circle-2"
						color="#059669"
						tint="rgba(5, 150, 105, 0.12)"
					/>
					<KpiTile
						label="Pending Bills"
						value={fmtCurrency(
							Number(dash.operations.draft_bills_payable) + Number(dash.operations.approved_bills_payable),
							0
						)}
						hint={`${fmtCurrency(dash.operations.paid_bills_total, 0)} settled`}
						icon="lucide:receipt"
						color="#d97706"
						tint="rgba(217, 119, 6, 0.12)"
					/>
				</div>
			)}

			{dash && dash.stage_pipeline.length > 0 && (
				<Paper
					variant="outlined"
					sx={{ p: 1.5, borderRadius: 3 }}
				>
					<Stack
						direction="row"
						spacing={1.5}
						alignItems="center"
						flexWrap="wrap"
						useFlexGap
					>
						<Typography
							variant="caption"
							color="text.secondary"
							sx={{ fontWeight: 700, textTransform: 'uppercase' }}
						>
							Stage Pipeline:
						</Typography>
						{dash.stage_pipeline.map((st) => (
							<Chip
								key={st.category_id}
								size="small"
								variant="outlined"
								label={`${st.sequence}. ${st.category_name}: ${st.ready} ready · ${st.in_progress} WIP · ${st.completed} done`}
							/>
						))}
					</Stack>
				</Paper>
			)}

			<MasterTable
				errorMessage={errorMessage}
				rows={rows}
				columns={columns}
				isLoading={isLoading}
				searchPlaceholder="Search job order, sales order, PO, customer, item, member…"
				searchText={(r) =>
					`${r.order_number} ${r.order_date} ${r.sales_order_number} ${r.customer_po_ref} ${r.customer_name} ${r.product_name} ${r.product_code} ${(r.assigned_members_detail ?? []).map((m) => m.name).join(' ')}`
				}
				addLabel="New job work order"
				canCreate={false}
				canEdit={false}
				canDelete={false}
				onAdd={() => undefined}
				onEdit={() => undefined}
				onDelete={() => undefined}
				toolbarExtra={
					<>
						<TextField
							select
							size="small"
							label="Status"
							value={status}
							onChange={(e) => setStatus(e.target.value)}
							sx={{ minWidth: 160, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
						>
							<MenuItem value="">All</MenuItem>
							<MenuItem value="highlighted">Highlighted Ongoing</MenuItem>
							<MenuItem value="overdue">Overdue Only</MenuItem>
							<MenuItem value="forced">Forced Orders</MenuItem>
							<MenuItem value="pending">Not started</MenuItem>
							<MenuItem value="in_progress">In progress</MenuItem>
							<MenuItem value="completed">Completed</MenuItem>
							<MenuItem value="cancelled">Cancelled</MenuItem>
						</TextField>
						{isAdmin && (
							<TextField
								select
								size="small"
								label="Allocated Member"
								value={memberFilter}
								onChange={(e) => setMemberFilter(e.target.value)}
								sx={{ minWidth: 185, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
							>
								<MenuItem value="">All Members</MenuItem>
								{companyMembers.map((m) => (
									<MenuItem
										key={m.id}
										value={String(m.id)}
									>
										{m.name} (@{m.username})
									</MenuItem>
								))}
							</TextField>
						)}
						{(perms.createOrder || isAdmin) && (
							<>
								<Box sx={{ flex: 1 }} />
								{isAdmin && (
									<Button
										variant="outlined"
										color="warning"
										onClick={() => setForceOpen(true)}
										startIcon={<FuseSvgIcon size={16}>lucide:shield-alert</FuseSvgIcon>}
										sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
									>
										Force Place Order
									</Button>
								)}
								{perms.createOrder && (
									<GradientButton
										accent={jobworkAccent}
										onClick={() =>
											navigate(
												workMode
													? `/apps/jobwork/orders/new?mode=${workMode}`
													: '/apps/jobwork/orders/new'
											)
										}
										startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
									>
										{workMode === 'internal'
											? 'New Internal Job Work'
											: workMode === 'external'
												? 'New External Job Work'
												: 'New job work order'}
									</GradientButton>
								)}
							</>
						)}
					</>
				}
			/>

			<AllocateMembersDialog
				open={!!allocateTarget}
				order={allocateTarget}
				onClose={() => setAllocateTarget(null)}
			/>

			<UpdateOrderStatusDialog
				open={!!statusTarget}
				order={statusTarget}
				onClose={() => setStatusTarget(null)}
			/>

			<MigrateOrderModeDialog
				open={!!migrateTarget}
				order={migrateTarget}
				onClose={() => setMigrateTarget(null)}
				onMigrated={(res) => {
					if (res.migration_type === 'split' && res.migrated_order) {
						navigate(`/apps/jobwork/orders/${res.migrated_order.id}`);
					}
				}}
			/>

			<ForceOrderDialog
				open={forceOpen}
				defaultMode={workMode || 'external'}
				onClose={() => setForceOpen(false)}
				onCreated={(order) => {
					setForceOpen(false);
					navigate(`/apps/jobwork/orders/${order.id}`);
				}}
			/>
		</PageShell>
	);
}

export default JobWorkOrdersView;
