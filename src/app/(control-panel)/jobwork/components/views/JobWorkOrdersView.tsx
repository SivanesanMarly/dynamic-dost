'use client';

import { useMemo, useState } from 'react';
import { Alert, Box, Button, Chip, IconButton, MenuItem, Paper, Stack, TextField, Tooltip, Typography } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import { useNavigate } from 'react-router';
import { GradientButton, KpiTile } from '@/components/admin/AdminUI';
import PageShell from '../ui/PageShell';
import MasterTable, { MasterColumn } from '../ui/MasterTable';
import { OrderStatusChip } from '../ui/StatusChips';
import { jobworkAccent } from '../ui/accent';
import { fmtCurrency, fmtDate, fmtQty, isDateOverdue } from '../ui/format';
import { useJobWorkPerms } from '../ui/usePerms';
import { DateRangeFilterBar, DateRangeValue } from '../ui/DateRangeFilterBar';
import { AllocateMembersDialog } from '../ui/AllocateMembersDialog';
import { useJobWorkCompanyMembers, useJobWorkOrders } from '../../api/hooks/useJobWorkOrders';
import { useJobWorkDashboard } from '../../api/hooks/useJobWorkOperations';
import { useErrorMessage, useJobWorkStatus } from '../../api/hooks/useJobWorkSetup';
import SetupBanner from '../ui/SetupBanner';
import { JobWorkOrder } from '../../api/types';

function JobWorkOrdersView() {
	const navigate = useNavigate();
	const perms = useJobWorkPerms();
	const { data: statusInfo } = useJobWorkStatus();
	const isAdmin = !!statusInfo?.is_admin;

	const [dateRange, setDateRange] = useState<DateRangeValue>({ date_from: '', date_to: '' });
	const [status, setStatus] = useState('');
	const [memberFilter, setMemberFilter] = useState('');
	const [allocateTarget, setAllocateTarget] = useState<JobWorkOrder | null>(null);

	const queryParams = useMemo(
		() => ({
			date_from: dateRange.date_from || undefined,
			date_to: dateRange.date_to || undefined,
			assigned_member: memberFilter || undefined
		}),
		[dateRange, memberFilter]
	);

	const { data = [], isLoading, error } = useJobWorkOrders(queryParams);
	const { data: dash } = useJobWorkDashboard({
		date_from: dateRange.date_from || undefined,
		date_to: dateRange.date_to || undefined
	});
	const { data: companyMembers = [] } = useJobWorkCompanyMembers(isAdmin);
	const errorMessage = useErrorMessage(error);

	const rows = useMemo(() => {
		if (!status) return data;
		if (status === 'overdue') {
			return data.filter(
				(o) => (o.status === 'pending' || o.status === 'in_progress') && isDateOverdue(o.due_date)
			);
		}
		return data.filter((o) => o.status === status);
	}, [data, status]);

	const columns: MasterColumn<JobWorkOrder>[] = [
		{
			header: 'Job order',
			render: (r) => (
				<Box>
					<Typography
						component={Link}
						to={`/apps/jobwork/orders/${r.id}`}
						sx={{ fontWeight: 700, fontSize: 13.5, '&:hover': { color: jobworkAccent.solid } }}
					>
						{r.order_number}
					</Typography>
					<Typography
						variant="caption"
						display="block"
						color="text.secondary"
					>
						{r.sales_order_number}
						{r.customer_po_ref ? ` · PO ${r.customer_po_ref}` : ''}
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
		{ header: 'Customer', render: (r) => r.customer_name },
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
			header: 'Allocated To',
			render: (r) => {
				const allocated = r.assigned_members_detail ?? [];
				return (
					<Stack
						direction="row"
						spacing={0.5}
						alignItems="center"
						flexWrap="wrap"
						useFlexGap
					>
						{allocated.length === 0 ? (
							<Typography
								variant="caption"
								color="text.secondary"
							>
								Admins only
							</Typography>
						) : (
							allocated.slice(0, 2).map((m) => (
								<Chip
									key={m.id}
									size="small"
									color="primary"
									variant="outlined"
									label={m.name}
								/>
							))
						)}
						{allocated.length > 2 && (
							<Chip
								size="small"
								label={`+${allocated.length - 2}`}
							/>
						)}
						{isAdmin && (
							<Tooltip title="Allocate team members">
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
		{ header: 'Status', render: (r) => <OrderStatusChip status={r.status} /> }
	];

	return (
		<PageShell
			title="Job Work Orders"
			subtitle="Customer order lines manufactured through external job work, stage by stage"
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
					<Button
						variant="outlined"
						color="inherit"
						component={Link}
						to="/apps/delivery/job-work"
						startIcon={<FuseSvgIcon size={15}>lucide:truck</FuseSvgIcon>}
						sx={{ textTransform: 'none' }}
					>
						Delivery Challans
					</Button>
				</Stack>
			}
		>
			<SetupBanner />

			{statusInfo && !isAdmin && (
				<Alert severity="info">
					Showing only Job Work orders allocated to you by Super Admin / Company Admin.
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
							<MenuItem value="overdue">Overdue Only</MenuItem>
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
						{perms.createOrder && (
							<>
								<Box sx={{ flex: 1 }} />
								<GradientButton
									accent={jobworkAccent}
									onClick={() => navigate('/apps/jobwork/orders/new')}
									startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
								>
									New job work order
								</GradientButton>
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
		</PageShell>
	);
}

export default JobWorkOrdersView;
