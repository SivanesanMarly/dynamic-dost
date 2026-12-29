import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
	Alert,
	Box,
	Button,
	Card,
	Chip,
	Grid,
	Stack,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	ToggleButton,
	ToggleButtonGroup,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { KpiTile } from '@/components/admin/AdminUI';
import PageShell from '../ui/PageShell';
import {
	AreaChart,
	BarChart,
	ChartCard,
	Datum,
	DonutChart,
	HBarChart,
	RingGauge,
	StatRow
} from '@/app/(control-panel)/dashboard/components/charts/Charts';
import { useJobWorkDashboard } from '../../api/hooks/useJobWorkOperations';
import { useJobWorkStatus } from '../../api/hooks/useJobWorkSetup';
import { DateRangeFilterBar, DateRangeValue } from '../ui/DateRangeFilterBar';
import { JobWorkModeSelector } from '../ui/JobWorkModeSelector';
import SetupBanner from '../ui/SetupBanner';
import type { JobWorkMode } from '../../api/types';

const num = (v?: string | number | null) => Number(v ?? 0) || 0;
const inr = (v?: string | number | null) =>
	`₹${num(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const STAGE_COLORS = ['#2563eb', '#7c3aed', '#f59e0b', '#059669', '#0891b2', '#db2777'];
const WORKER_COLORS = ['#2563eb', '#0891b2', '#7c3aed', '#059669', '#d97706', '#e11d48'];

function shortDate(iso: string): string {
	if (!iso) return '';
	const parts = iso.split('-');
	if (parts.length !== 3) return iso;
	return `${parts[2]}/${parts[1]}`;
}

export default function JobWorkOverviewView() {
	const [dateRange, setDateRange] = useState<DateRangeValue>({ date_from: '', date_to: '' });
	const [workMode, setWorkMode] = useState<JobWorkMode | ''>('');
	const [trendMetric, setTrendMetric] = useState<'good_qty' | 'orders'>('good_qty');

	const { data: status } = useJobWorkStatus();
	const { data: dash, isLoading } = useJobWorkDashboard({
		date_from: dateRange.date_from || undefined,
		date_to: dateRange.date_to || undefined,
		job_work_mode: workMode || undefined
	});

	const orderSlices: Datum[] = useMemo(() => {
		const o = dash?.orders;
		if (!o) return [];
		return [
			{ label: 'Pending', value: o.pending, color: '#f59e0b' },
			{ label: 'In Progress', value: o.in_progress, color: '#2563eb' },
			{ label: 'Completed', value: o.completed, color: '#10b981' },
			{ label: 'Cancelled', value: o.cancelled, color: '#94a3b8' }
		];
	}, [dash]);

	const stageBars: Datum[] = useMemo(() => {
		const pipe = dash?.stage_pipeline ?? [];
		return pipe.map((s, idx) => ({
			label: s.category_name.split(' ')[0],
			value: s.ready + s.in_progress + s.completed,
			color: STAGE_COLORS[idx % STAGE_COLORS.length]
		}));
	}, [dash]);

	const financeSlices: Datum[] = useMemo(() => {
		const op = dash?.operations;
		if (!op) return [];
		return [
			{ label: 'Draft Bills', value: Math.round(num(op.draft_bills_payable)), color: '#f59e0b' },
			{ label: 'Approved Payable', value: Math.round(num(op.approved_bills_payable)), color: '#2563eb' },
			{ label: 'Paid Total', value: Math.round(num(op.paid_bills_total)), color: '#10b981' },
			{ label: 'Shortage Ded.', value: Math.round(num(op.total_shortage_deduction)), color: '#ef4444' }
		];
	}, [dash]);

	const topWorkers: Datum[] = useMemo(() => {
		return (dash?.worker_scorecard ?? [])
			.slice()
			.sort((a, b) => num(b.good_qty) - num(a.good_qty))
			.slice(0, 6)
			.map((w, i) => ({
				label: w.worker_name,
				value: Math.round(num(w.good_qty)),
				color: WORKER_COLORS[i % WORKER_COLORS.length]
			}));
	}, [dash]);

	const memberBars: Datum[] = useMemo(() => {
		return (dash?.member_workload ?? []).slice(0, 8).map((m, i) => ({
			label: `${m.name} (${m.in_progress_orders} active)`,
			value: m.total_orders,
			color: WORKER_COLORS[i % WORKER_COLORS.length]
		}));
	}, [dash]);

	const trendData = useMemo(() => {
		const raw = (dash?.daily_trend ?? []).slice(-10);
		if (raw.length === 1) {
			return {
				labels: ['Start', shortDate(raw[0].date)],
				points: [0, trendMetric === 'good_qty' ? Math.round(raw[0].good_qty) : raw[0].orders]
			};
		}
		return {
			labels: raw.map((r) => shortDate(r.date)),
			points: raw.map((r) => (trendMetric === 'good_qty' ? Math.round(r.good_qty) : r.orders))
		};
	}, [dash, trendMetric]);

	const totalPendingPayable =
		num(dash?.operations.draft_bills_payable) + num(dash?.operations.approved_bills_payable);

	return (
		<PageShell
			icon="lucide:bar-chart-3"
			title="Job Work Overview & Analytics"
			subtitle="Choose External Job Work or Internal Job Work below to view orders, stages, yield, and allocations."
			actions={
				<Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
					<Button
						component={Link}
						to={workMode ? `/apps/jobwork/orders?mode=${workMode}` : '/apps/jobwork/orders'}
						variant="outlined"
						size="small"
						startIcon={<FuseSvgIcon size={16}>lucide:clipboard-list</FuseSvgIcon>}
					>
						Orders
					</Button>
					<Button
						component={Link}
						to="/apps/jobwork/operations"
						variant="outlined"
						size="small"
						startIcon={<FuseSvgIcon size={16}>lucide:workflow</FuseSvgIcon>}
					>
						Operations
					</Button>
					{(status?.is_admin || status?.access?.['jobwork.order.create']) && (
						<Button
							component={Link}
							to={workMode ? `/apps/jobwork/orders/new?mode=${workMode}` : '/apps/jobwork/orders/new'}
							variant="contained"
							size="small"
							startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
						>
							New Job Work
						</Button>
					)}
				</Stack>
			}
		>
			<Stack spacing={2.5}>
				<SetupBanner />

				<JobWorkModeSelector
					value={workMode}
					onChange={setWorkMode}
					allowAll
					showQuickLinks
					canCreate={Boolean(status?.is_admin || status?.access?.['jobwork.order.create'])}
					externalCount={dash?.orders.external ?? 0}
					internalCount={dash?.orders.internal ?? 0}
				/>

				{dash && dash.is_admin_scope === false && (
					<Alert severity="info" icon={<FuseSvgIcon size={18}>lucide:user-check</FuseSvgIcon>}>
						<strong>My Allocated Job Work View:</strong> You are viewing metrics and records only for Job
						Work orders explicitly allocated to you by Admin.
					</Alert>
				)}

				<DateRangeFilterBar
					label="Overview Date Filter"
					value={dateRange}
					onChange={setDateRange}
				/>

				{/* KPI Tiles */}
				<Box
					sx={{
						display: 'grid',
						gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(3, 1fr)', lg: 'repeat(6, 1fr)' },
						gap: 1.5
					}}
				>
					<KpiTile
						icon="lucide:clipboard-list"
						label="Total Orders"
						value={dash?.orders.total ?? 0}
						color="#2563eb"
						tint="#eff6ff"
						hint={`${dash?.orders.in_progress ?? 0} in progress · ${dash?.orders.pending ?? 0} pending`}
						isLoading={isLoading}
					/>
					<KpiTile
						icon="lucide:check-circle-2"
						label="Completed Orders"
						value={dash?.orders.completed ?? 0}
						color="#059669"
						tint="#ecfdf5"
						hint={`${dash?.orders.overdue ?? 0} overdue orders`}
						isLoading={isLoading}
					/>
					<KpiTile
						icon="lucide:hard-hat"
						label="Active Assignments"
						value={dash?.operations.active_assignments ?? 0}
						color="#7c3aed"
						tint="#f5f3ff"
						hint={`Pending qty: ${num(dash?.operations.pending_receipt_qty).toLocaleString()}`}
						isLoading={isLoading}
					/>
					<KpiTile
						icon="lucide:award"
						label="Quality Yield"
						value={`${dash?.operations.overall_yield_percent ?? 100}%`}
						color="#0891b2"
						tint="#ecfeff"
						hint={`Good: ${num(dash?.operations.total_good_qty).toLocaleString()}`}
						isLoading={isLoading}
					/>
					<KpiTile
						icon="lucide:indian-rupee"
						label="Pending Payout"
						value={inr(totalPendingPayable)}
						color="#d97706"
						tint="#fffbeb"
						hint={`Unbilled receipts: ${dash?.operations.unbilled_receipts_count ?? 0}`}
						isLoading={isLoading}
					/>
					<KpiTile
						icon="lucide:alert-triangle"
						label="Overdue Tasks"
						value={dash?.operations.overdue_assignments ?? 0}
						color="#dc2626"
						tint="#fef2f2"
						hint={`Shortages: ${inr(dash?.operations.total_shortage_deduction)}`}
						isLoading={isLoading}
					/>
				</Box>

				{/* Charts Row 1 */}
				<Grid container spacing={2}>
					<Grid size={{ xs: 12, md: 6, lg: 4 }}>
						<ChartCard
							icon="lucide:pie-chart"
							title="Order Status Breakdown"
							headline={dash?.orders.total ?? 0}
							headlineLabel="Total job work orders in selected period"
							accent="#2563eb"
							footer={
								<Stack spacing={0.25}>
									<StatRow label="Overdue Orders" value={dash?.orders.overdue ?? 0} color="#dc2626" />
									<StatRow
										label="Linked Delivery Challans"
										value={dash?.operations.linked_delivery_challans ?? 0}
										color="#2563eb"
									/>
								</Stack>
							}
						>
							{dash && dash.orders.total > 0 ? (
								<DonutChart slices={orderSlices} centerLabel="Orders" />
							) : (
								<Typography variant="body2" color="text.secondary" textAlign="center">
									No job work orders in this date range.
								</Typography>
							)}
						</ChartCard>
					</Grid>

					<Grid size={{ xs: 12, md: 6, lg: 4 }}>
						<ChartCard
							icon="lucide:gauge"
							title="Production Quality & Yield"
							headline={`${dash?.operations.overall_yield_percent ?? 100}%`}
							headlineLabel="Good output vs total received"
							accent="#059669"
							footer={
								<Stack spacing={0.25}>
									<StatRow
										label="Good Qty"
										value={num(dash?.operations.total_good_qty).toLocaleString()}
										color="#059669"
									/>
									<StatRow
										label="Waste / Rejected"
										value={`${num(dash?.operations.total_waste_qty).toLocaleString()} / ${num(dash?.operations.total_rejected_qty).toLocaleString()}`}
										color="#d97706"
									/>
									<StatRow
										label="Active Shortage Deductions"
										value={inr(dash?.operations.total_shortage_deduction)}
										color="#dc2626"
									/>
								</Stack>
							}
						>
							<Box sx={{ display: 'flex', justifyContent: 'center' }}>
								<RingGauge
									value={dash?.operations.overall_yield_percent ?? 0}
									color={
										(dash?.operations.overall_yield_percent ?? 100) >= 90
											? '#059669'
											: (dash?.operations.overall_yield_percent ?? 100) >= 75
												? '#d97706'
												: '#dc2626'
									}
									centerLabel="Yield Rate"
								/>
							</Box>
						</ChartCard>
					</Grid>

					<Grid size={{ xs: 12, lg: 4 }}>
						<ChartCard
							icon="lucide:wallet"
							title="Billing & Financial Summary"
							headline={inr(num(dash?.operations.paid_bills_total) + totalPendingPayable)}
							headlineLabel="Total worker billing volume (INR)"
							accent="#d97706"
							footer={
								<Stack spacing={0.25}>
									<StatRow
										label="Paid to Workers"
										value={inr(dash?.operations.paid_bills_total)}
										color="#059669"
									/>
									<StatRow
										label="Approved & Ready to Pay"
										value={inr(dash?.operations.approved_bills_payable)}
										color="#2563eb"
									/>
									<StatRow
										label="Unbilled Receipts Waiting"
										value={dash?.operations.unbilled_receipts_count ?? 0}
										color="#d97706"
									/>
								</Stack>
							}
						>
							{financeSlices.some((s) => s.value > 0) ? (
								<DonutChart slices={financeSlices} centerLabel="INR" />
							) : (
								<Typography variant="body2" color="text.secondary" textAlign="center">
									No worker bills recorded in this date range.
								</Typography>
							)}
						</ChartCard>
					</Grid>
				</Grid>

				{/* Charts Row 2: Daily Trend & Stage Pipeline */}
				<Grid container spacing={2}>
					<Grid size={{ xs: 12, lg: 7 }}>
						<ChartCard
							icon="lucide:trending-up"
							title="Date-Wise Activity Trend"
							headline={
								<Stack direction="row" justifyContent="space-between" alignItems="center" width="100%">
									<Typography variant="h6" fontWeight={800}>
										{trendMetric === 'good_qty'
											? `${num(dash?.operations.total_good_qty).toLocaleString()} pcs`
											: `${dash?.orders.total ?? 0} orders`}
									</Typography>
									<ToggleButtonGroup
										size="small"
										exclusive
										value={trendMetric}
										onChange={(_, v) => v && setTrendMetric(v)}
									>
										<ToggleButton value="good_qty" sx={{ py: 0.25, px: 1.25, fontSize: '0.72rem' }}>
											Good Output
										</ToggleButton>
										<ToggleButton value="orders" sx={{ py: 0.25, px: 1.25, fontSize: '0.72rem' }}>
											Orders
										</ToggleButton>
									</ToggleButtonGroup>
								</Stack>
							}
							headlineLabel="Recent daily movement across the selected date window"
							accent="#0891b2"
						>
							{trendData.points.length >= 2 ? (
								<AreaChart
									points={trendData.points}
									labels={trendData.labels}
									color={trendMetric === 'good_qty' ? '#0891b2' : '#2563eb'}
									suffix={trendMetric === 'good_qty' ? 'good qty' : 'orders'}
								/>
							) : (
								<Typography variant="body2" color="text.secondary" textAlign="center">
									No dated job work activity yet in this period.
								</Typography>
							)}
						</ChartCard>
					</Grid>

					<Grid size={{ xs: 12, lg: 5 }}>
						<ChartCard
							icon="lucide:layers"
							title="Process Stage Pipeline"
							headline={`${dash?.stage_pipeline?.length ?? 0} Stages`}
							headlineLabel="Active & completed workload across Weaving → Cutting"
							accent="#7c3aed"
							footer={
								<Stack spacing={0.25}>
									{(dash?.stage_pipeline ?? []).map((st) => (
										<StatRow
											key={st.category_id}
											label={st.category_name}
											value={`${st.ready} ready · ${st.in_progress} live · ${st.completed} done`}
										/>
									))}
								</Stack>
							}
						>
							{stageBars.some((b) => b.value > 0) ? (
								<BarChart data={stageBars} height={155} />
							) : (
								<Typography variant="body2" color="text.secondary" textAlign="center">
									No stage activity yet in this period.
								</Typography>
							)}
						</ChartCard>
					</Grid>
				</Grid>

				{/* Charts Row 3: Top Workers & Team Member Allocation Workload */}
				<Grid container spacing={2}>
					<Grid size={{ xs: 12, md: dash?.is_admin_scope ? 6 : 12 }}>
						<ChartCard
							icon="lucide:trophy"
							title="Top Job Workers (Good Output)"
							headline={`${dash?.worker_scorecard?.length ?? 0} Active Workers`}
							headlineLabel="Ranked by verified good quantity received"
							accent="#059669"
						>
							{topWorkers.length > 0 ? (
								<HBarChart data={topWorkers} />
							) : (
								<Typography variant="body2" color="text.secondary" textAlign="center">
									No worker receipts logged in this date range.
								</Typography>
							)}
						</ChartCard>
					</Grid>

					{dash?.is_admin_scope && (
						<Grid size={{ xs: 12, md: 6 }}>
							<ChartCard
								icon="lucide:users"
								title="Team Member Allocations (Admin)"
								headline={`${dash.member_workload?.length ?? 0} Assigned Members`}
								headlineLabel="Job work orders allocated per team member by Super Admin"
								accent="#2563eb"
							>
								{memberBars.length > 0 ? (
									<HBarChart data={memberBars} />
								) : (
									<Typography variant="body2" color="text.secondary" textAlign="center">
										No orders have been allocated to team members yet. Open Orders to allocate.
									</Typography>
								)}
							</ChartCard>
						</Grid>
					)}
				</Grid>

				{/* Overdue Watchlist */}
				{dash && dash.overdue_assignments.length > 0 && (
					<Card variant="outlined" sx={{ p: 2 }}>
						<Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
							<Stack direction="row" spacing={1} alignItems="center">
								<FuseSvgIcon size={18} color="error">
									lucide:clock-alert
								</FuseSvgIcon>
								<Typography variant="subtitle1" fontWeight={700}>
									Overdue Worker Assignments ({dash.overdue_assignments.length})
								</Typography>
							</Stack>
							<Button component={Link} to="/apps/jobwork/operations?tab=assignments" size="small">
								Open Assignments
							</Button>
						</Stack>
						<TableContainer>
							<Table size="small">
								<TableHead>
									<TableRow>
										<TableCell>Order</TableCell>
										<TableCell>Stage</TableCell>
										<TableCell>Worker</TableCell>
										<TableCell>Job Type</TableCell>
										<TableCell align="right">Assigned Qty</TableCell>
										<TableCell>Due Date</TableCell>
										<TableCell align="right">Overdue</TableCell>
									</TableRow>
								</TableHead>
								<TableBody>
									{dash.overdue_assignments.map((row) => (
										<TableRow key={row.id} hover>
											<TableCell>
												<Button
													component={Link}
													to={`/apps/jobwork/orders/${row.order_id}`}
													size="small"
													sx={{ fontWeight: 700, p: 0, minWidth: 0 }}
												>
													{row.order_number}
												</Button>
											</TableCell>
											<TableCell>{row.stage_name}</TableCell>
											<TableCell>{row.worker_name}</TableCell>
											<TableCell>{row.job_type_name}</TableCell>
											<TableCell align="right">{num(row.assigned_qty).toLocaleString()}</TableCell>
											<TableCell>{row.due_date || '—'}</TableCell>
											<TableCell align="right">
												<Chip
													size="small"
													color="error"
													label={`${row.days_overdue}d late`}
												/>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</TableContainer>
					</Card>
				)}
			</Stack>
		</PageShell>
	);
}
