'use client';

import { useMemo, useState } from 'react';
import { Box, Button, Chip, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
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
import { useJobWorkOrders } from '../../api/hooks/useJobWorkOrders';
import { useJobWorkDashboard } from '../../api/hooks/useJobWorkOperations';
import { useErrorMessage } from '../../api/hooks/useJobWorkSetup';
import SetupBanner from '../ui/SetupBanner';
import { JobWorkOrder } from '../../api/types';

function JobWorkOrdersView() {
	const navigate = useNavigate();
	const perms = useJobWorkPerms();
	const { data = [], isLoading, error } = useJobWorkOrders();
	const { data: dash } = useJobWorkDashboard();
	const errorMessage = useErrorMessage(error);
	const [status, setStatus] = useState('');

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
				<Typography
					component={Link}
					to={`/apps/jobwork/orders/${r.id}`}
					sx={{ fontWeight: 700, fontSize: 13.5, '&:hover': { color: jobworkAccent.solid } }}
				>
					{r.order_number}
				</Typography>
			)
		},
		{
			header: 'Sales order',
			render: (r) => (
				<Box>
					<Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{r.sales_order_number}</Typography>
					<Typography
						variant="caption"
						color="text.secondary"
					>
						{r.customer_po_ref ? `PO: ${r.customer_po_ref}` : '—'}
					</Typography>
				</Box>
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
			header: 'Due',
			render: (r) => {
				const overdue = (r.status === 'pending' || r.status === 'in_progress') && isDateOverdue(r.due_date);
				return (
					<Typography
						variant="body2"
						color={overdue ? 'error.main' : 'text.primary'}
						sx={{ fontWeight: overdue ? 700 : 400 }}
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
				>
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
							Number(dash.operations.draft_bills_payable) + Number(dash.operations.approved_bills_payable)
						)}
						hint={`${fmtCurrency(dash.operations.paid_bills_total)} settled`}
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
				searchPlaceholder="Search job order, sales order, PO, customer, item…"
				searchText={(r) =>
					`${r.order_number} ${r.sales_order_number} ${r.customer_po_ref} ${r.customer_name} ${r.product_name} ${r.product_code}`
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
							sx={{ minWidth: 170, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
						>
							<MenuItem value="">All</MenuItem>
							<MenuItem value="overdue">Overdue Only</MenuItem>
							<MenuItem value="pending">Not started</MenuItem>
							<MenuItem value="in_progress">In progress</MenuItem>
							<MenuItem value="completed">Completed</MenuItem>
							<MenuItem value="cancelled">Cancelled</MenuItem>
						</TextField>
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
		</PageShell>
	);
}

export default JobWorkOrdersView;
