'use client';

import { useEffect, useMemo, useState } from 'react';
import {
	Alert,
	Box,
	Button,
	Chip,
	CircularProgress,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	InputAdornment,
	LinearProgress,
	MenuItem,
	Paper,
	Stack,
	Tab,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	Tabs,
	TextField,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import { useSearchParams } from 'react-router';
import { enqueueSnackbar } from 'notistack';
import { GradientButton, KpiTile } from '@/components/admin/AdminUI';
import PageShell from '../ui/PageShell';
import { jobworkAccent } from '../ui/accent';
import { AssignmentStatusChip, BillStatusChip, YieldChip } from '../ui/StatusChips';
import { DateRangeFilterBar, DateRangeValue } from '../ui/DateRangeFilterBar';
import { downloadSafeCsv, fmtCurrency, fmtDate, fmtQty, isDateOverdue } from '../ui/format';
import { useJobWorkPerms } from '../ui/usePerms';
import WorkOrderStatementSection from '../ui/WorkOrderStatementSection';
import {
	CreateBillDialog,
	IssueMaterialDialog,
	PayBillDialog,
	QuickAssignWorkerDialog,
	ReasonActionDialog,
	ReceiveMaterialDialog
} from '../forms/OperationDialogs';
import {
	useApproveBill,
	useCancelAssignment,
	useCancelBill,
	useJobWorkAssignments,
	useJobWorkBills,
	useJobWorkDashboard,
	useJobWorkIssues,
	useJobWorkLedger,
	useJobWorkReceipts,
	useJobWorkSheets,
	useJobWorkShortages,
	useWaiveShortage
} from '../../api/hooks/useJobWorkOperations';
import { useJobWorkers } from '../../api/hooks/useJobWork';
import { getErrorMessage } from '../../api/services/jobworkApi';
import type { JobWorkAssignment, JobWorkBill, JobWorkReceipt, JobWorkShortage } from '../../api/types';

const TAB_KEYS = ['assignments', 'issues', 'receipts', 'sheets', 'shortages', 'bills', 'scorecard', 'ledger'] as const;
const TAB_DATE_LABELS = [
	'Assigned Date Filter',
	'Issue Date Filter',
	'Receipt Date Filter',
	'Sheet Date Filter',
	'Shortage Date Filter',
	'Bill Date Filter',
	'Scorecard Date Filter',
	'Ledger Date Filter'
] as const;

function tabIndexFromKey(key: string | null): number {
	if (!key) return 0;
	const idx = TAB_KEYS.indexOf(key.toLowerCase() as (typeof TAB_KEYS)[number]);
	return idx >= 0 ? idx : 0;
}

export default function JobWorkOperationsView() {
	const [searchParams, setSearchParams] = useSearchParams();
	const orderFilter = searchParams.get('order') || '';
	const tabParam = searchParams.get('tab');
	const perms = useJobWorkPerms();

	const [tab, setTab] = useState(() => tabIndexFromKey(tabParam));
	const [dateRange, setDateRange] = useState<DateRangeValue>({ date_from: '', date_to: '' });
	const [search, setSearch] = useState('');
	const [statusFilter, setStatusFilter] = useState('');
	const [ledgerWorkerId, setLedgerWorkerId] = useState('');

	useEffect(() => {
		if (tabParam) {
			const next = tabIndexFromKey(tabParam);
			setTab(next);
			setStatusFilter('');
		}
	}, [tabParam]);

	const [quickAssignOpen, setQuickAssignOpen] = useState(false);
	const [issueTarget, setIssueTarget] = useState<JobWorkAssignment | null>(null);
	const [receiveTarget, setReceiveTarget] = useState<JobWorkAssignment | null>(null);
	const [cancelAssignTarget, setCancelAssignTarget] = useState<JobWorkAssignment | null>(null);
	const [waiveTarget, setWaiveTarget] = useState<JobWorkShortage | null>(null);
	const [createBillOpen, setCreateBillOpen] = useState(false);
	const [payBillTarget, setPayBillTarget] = useState<JobWorkBill | null>(null);
	const [cancelBillTarget, setCancelBillTarget] = useState<JobWorkBill | null>(null);
	const [damageReportTarget, setDamageReportTarget] = useState<JobWorkReceipt | null>(null);

	const dateParams = useMemo(
		() => ({
			date_from: dateRange.date_from || undefined,
			date_to: dateRange.date_to || undefined
		}),
		[dateRange]
	);
	const qParams = useMemo(
		() => ({
			...(orderFilter ? { order: orderFilter } : {}),
			...dateParams
		}),
		[orderFilter, dateParams]
	);
	const ledgerParams = useMemo(
		() => ({
			...(ledgerWorkerId ? { worker: ledgerWorkerId } : {}),
			...dateParams
		}),
		[ledgerWorkerId, dateParams]
	);

	const dashboard = useJobWorkDashboard(dateParams);
	const assignments = useJobWorkAssignments(qParams);
	const issues = useJobWorkIssues(qParams);
	const receipts = useJobWorkReceipts(qParams);
	const sheets = useJobWorkSheets(qParams);
	const shortages = useJobWorkShortages(qParams);
	const bills = useJobWorkBills(dateParams);
	const ledger = useJobWorkLedger(ledgerParams, tab === 7);
	const workersQuery = useJobWorkers();

	const cancelAssign = useCancelAssignment();
	const waiveShortage = useWaiveShortage();
	const approveBill = useApproveBill();
	const cancelBill = useCancelBill();

	const q = search.trim().toLowerCase();

	const filteredAssignments = useMemo(() => {
		const list = assignments.data ?? [];
		return list.filter((a) => {
			if (statusFilter && a.status !== statusFilter) return false;
			if (!q) return true;
			return `${a.order_number} ${a.worker_name} ${a.worker_code} ${a.stage_name} ${a.job_type_name} ${a.product_name}`
				.toLowerCase()
				.includes(q);
		});
	}, [assignments.data, statusFilter, q]);

	const filteredIssues = useMemo(() => {
		const list = issues.data ?? [];
		return list.filter((x) => {
			if (!q) return true;
			return `${x.issue_number} ${x.order_number} ${x.worker_name} ${x.warehouse_name} ${x.lr_number} ${x.delivery_challan_number ?? ''}`
				.toLowerCase()
				.includes(q);
		});
	}, [issues.data, q]);

	const filteredReceipts = useMemo(() => {
		const list = receipts.data ?? [];
		return list.filter((x) => {
			if (statusFilter === 'unbilled' && x.is_billed) return false;
			if (statusFilter === 'billed' && !x.is_billed) return false;
			if (!q) return true;
			return `${x.receipt_number} ${x.order_number} ${x.worker_name} ${x.output_product_name} ${x.bill_number ?? ''}`
				.toLowerCase()
				.includes(q);
		});
	}, [receipts.data, statusFilter, q]);

	const filteredSheets = useMemo(() => {
		const list = sheets.data ?? [];
		return list.filter((x) => {
			if (!q) return true;
			return `${x.order_number} ${x.product_name} ${x.stage_name} ${x.bom_code ?? ''} ${x.customer_name}`
				.toLowerCase()
				.includes(q);
		});
	}, [sheets.data, q]);

	const filteredShortages = useMemo(() => {
		const list = shortages.data ?? [];
		return list.filter((x) => {
			if (statusFilter === 'active' && x.is_waived) return false;
			if (statusFilter === 'waived' && !x.is_waived) return false;
			if (!q) return true;
			return `${x.material_name} ${x.order_number} ${x.worker_name} ${x.receipt_number ?? ''}`
				.toLowerCase()
				.includes(q);
		});
	}, [shortages.data, statusFilter, q]);

	const filteredBills = useMemo(() => {
		const list = bills.data ?? [];
		return list.filter((x) => {
			if (statusFilter && x.status !== statusFilter) return false;
			if (!q) return true;
			return `${x.bill_number} ${x.worker_name} ${x.worker_code} ${x.payment_reference}`
				.toLowerCase()
				.includes(q);
		});
	}, [bills.data, statusFilter, q]);

	const handleApproveBill = async (b: JobWorkBill) => {
		try {
			await approveBill.mutateAsync(b.id);
			enqueueSnackbar(`${b.bill_number} approved for payment`, { variant: 'success' });
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	const handleExportCsv = () => {
		if (tab === 0) {
			downloadSafeCsv(
				'jobwork-assignments.csv',
				['Order', 'Stage', 'Worker', 'Work Type', 'Assigned Date', 'Assigned', 'Received', 'Pending', 'Rate', 'Due', 'Status'],
				filteredAssignments.map((a) => [
					a.order_number,
					a.stage_name,
					a.worker_name,
					a.job_type_name,
					a.assigned_date,
					a.assigned_qty,
					a.received_qty,
					a.pending_qty,
					a.rate,
					a.due_date,
					a.status
				])
			);
		} else if (tab === 1) {
			downloadSafeCsv(
				'jobwork-issue-dcs.csv',
				['Issue #', 'Date', 'Order', 'Stage', 'Worker', 'Warehouse', 'Lines', 'Transport', 'LR', 'Delivery DC'],
				filteredIssues.map((x) => [
					x.issue_number,
					x.issue_date,
					x.order_number,
					x.stage_name,
					x.worker_name,
					x.warehouse_name,
					x.lines.length,
					x.transport_name,
					x.lr_number,
					x.delivery_challan_number
				])
			);
		} else if (tab === 2) {
			downloadSafeCsv(
				'jobwork-receipt-dcs.csv',
				['Receipt #', 'Date', 'Order', 'Worker', 'Product', 'Good', 'Waste', 'Rejected', 'Yield %', 'Bill #'],
				filteredReceipts.map((x) => [
					x.receipt_number,
					x.receipt_date,
					x.order_number,
					x.worker_name,
					x.output_product_name,
					x.good_qty,
					x.waste_qty,
					x.rejected_qty,
					x.yield_percent,
					x.bill_number
				])
			);
		} else if (tab === 3) {
			downloadSafeCsv(
				'jobwork-cutting-sheets.csv',
				['Sheet Date', 'Order', 'Stage', 'Product', 'BOM', 'Cut In', 'Margin In', 'Total In', 'Rolls w/ Extra'],
				filteredSheets.map((x) => [
					x.sheet_date,
					x.order_number,
					x.stage_name,
					x.product_name,
					x.bom_code,
					x.cut_length_inches,
					x.margin_inches,
					x.total_inches,
					x.rolls_with_extra
				])
			);
		} else if (tab === 4) {
			downloadSafeCsv(
				'jobwork-shortages.csv',
				['Shortage Date', 'Order', 'Worker', 'Receipt #', 'Material', 'Issued', 'Used', 'Shortage', 'Deduction', 'Waived'],
				filteredShortages.map((x) => [
					x.shortage_date,
					x.order_number,
					x.worker_name,
					x.receipt_number,
					x.material_name,
					x.issued_qty,
					x.used_qty,
					x.shortage_qty,
					x.deduction_amount,
					x.is_waived ? 'Yes' : 'No'
				])
			);
		} else if (tab === 5) {
			downloadSafeCsv(
				'jobwork-bills.csv',
				['Bill #', 'Date', 'Worker', 'Gross', 'Deduction', 'GST', 'TDS', 'Payable', 'Status', 'Payment Ref'],
				filteredBills.map((x) => [
					x.bill_number,
					x.bill_date,
					x.worker_name,
					x.gross_amount,
					x.deduction_amount,
					x.gst_amount,
					x.tds_amount,
					x.payable_amount,
					x.status,
					x.payment_reference
				])
			);
		} else if (tab === 6 && dashboard.data) {
			downloadSafeCsv(
				'jobwork-worker-scorecard.csv',
				['Worker', 'Code', 'Jobs', 'Active', 'Assigned', 'Good', 'Waste', 'Rejected', 'Yield %', 'Shortage', 'Billed'],
				dashboard.data.worker_scorecard.map((w) => [
					w.worker_name,
					w.worker_code,
					w.total_assignments,
					w.active_assignments,
					w.assigned_qty,
					w.good_qty,
					w.waste_qty,
					w.rejected_qty,
					w.yield_percent,
					w.shortage_deduction,
					w.total_billed
				])
			);
		}
	};

	const dash = dashboard.data;
	const activeQuery = [assignments, issues, receipts, sheets, shortages, bills, dashboard, ledger][tab];

	const handleTabChange = (nextTab: number) => {
		setTab(nextTab);
		setStatusFilter('');
		const nextParams: Record<string, string> = { tab: TAB_KEYS[nextTab] };
		if (orderFilter) nextParams.order = orderFilter;
		setSearchParams(nextParams, { replace: true });
	};

	return (
		<PageShell
			title="Job Work Operations"
			subtitle="Worker assignments, Issue/Receipt DCs, cutting sheets, shortages & bills"
			icon="lucide:activity"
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
						color="inherit"
						component={Link}
						to="/apps/jobwork/orders"
						sx={{ textTransform: 'none' }}
					>
						Job Work Orders
					</Button>
					<Button
						variant="outlined"
						color="inherit"
						onClick={handleExportCsv}
						startIcon={<FuseSvgIcon size={15}>lucide:download</FuseSvgIcon>}
						sx={{ textTransform: 'none' }}
					>
						Export CSV
					</Button>
					{perms.editOrder && (
						<>
							<Button
								variant="contained"
								color="primary"
								onClick={() => setQuickAssignOpen(true)}
								startIcon={<FuseSvgIcon size={15}>lucide:user-plus</FuseSvgIcon>}
								sx={{ textTransform: 'none', borderRadius: 2, fontWeight: 600 }}
							>
								Assign Job Worker
							</Button>
							<GradientButton
								accent={jobworkAccent}
								onClick={() => setCreateBillOpen(true)}
								startIcon={<FuseSvgIcon size={15}>lucide:receipt</FuseSvgIcon>}
							>
								Create Worker Bill
							</GradientButton>
						</>
					)}
				</Stack>
			}
		>
			{orderFilter && (
				<Alert
					severity="info"
					action={
						<Button
							size="small"
							color="inherit"
							onClick={() => setSearchParams({ tab: TAB_KEYS[tab] })}
						>
							Show all orders
						</Button>
					}
				>
					Filtered to Job Work Order #{orderFilter}.
				</Alert>
			)}

			{/* Quick visual workflow guide linking each step to its exact tab */}
			<Paper
				variant="outlined"
				sx={{ px: 2, py: 1.25, borderRadius: 3 }}
			>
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
						sx={{ fontWeight: 700, mr: 0.5 }}
					>
						Workflow:
					</Typography>
					{[
						{ label: '1. Assign Worker', tabIdx: 0 },
						{ label: '2. Issue Material DC', tabIdx: 1 },
						{ label: '3. Receive Output DC', tabIdx: 2 },
						{ label: '4. Cutting Sheets', tabIdx: 3 },
						{ label: '5. Shortages', tabIdx: 4 },
						{ label: '6. Worker Bills', tabIdx: 5 },
						{ label: '7. Scorecard', tabIdx: 6 }
					].map((step, i, arr) => (
						<Stack
							key={step.tabIdx}
							direction="row"
							spacing={0.5}
							alignItems="center"
						>
							<Chip
								size="small"
								clickable
								label={step.label}
								color={tab === step.tabIdx ? 'primary' : 'default'}
								variant={tab === step.tabIdx ? 'filled' : 'outlined'}
								onClick={() => handleTabChange(step.tabIdx)}
								sx={{ height: 24, fontSize: 11.5, fontWeight: tab === step.tabIdx ? 700 : 500 }}
							/>
							{i < arr.length - 1 && (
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
			</Paper>

			<DateRangeFilterBar
				label={TAB_DATE_LABELS[tab]}
				value={dateRange}
				onChange={setDateRange}
			/>

			{dash && (
				<div className="grid grid-cols-2 gap-3 md:grid-cols-6">
					<KpiTile
						label="Active Jobs"
						value={dash.operations.active_assignments}
						hint={`${dash.operations.overdue_assignments} overdue`}
						icon="lucide:briefcase"
						color="#0284c7"
						tint="rgba(2, 132, 199, 0.12)"
					/>
					<KpiTile
						label="Pending Receipt"
						value={fmtQty(dash.operations.pending_receipt_qty, 0)}
						hint={`${fmtQty(dash.operations.total_good_qty, 0)} good received`}
						icon="lucide:package-check"
						color="#7c3aed"
						tint="rgba(124, 58, 237, 0.12)"
					/>
					<KpiTile
						label="Overall Yield"
						value={`${dash.operations.overall_yield_percent.toFixed(1)}%`}
						hint={`${fmtQty(dash.operations.total_waste_qty, 0)} waste · ${fmtQty(dash.operations.total_rejected_qty, 0)} rej`}
						icon="lucide:gauge"
						color="#059669"
						tint="rgba(5, 150, 105, 0.12)"
					/>
					<KpiTile
						label="Unbilled Receipts"
						value={dash.operations.unbilled_receipts_count}
						hint="Ready for bill passing"
						icon="lucide:file-clock"
						color="#ea580c"
						tint="rgba(234, 88, 12, 0.12)"
					/>
					<KpiTile
						label="Shortages"
						value={fmtCurrency(dash.operations.total_shortage_deduction, 0)}
						hint="Active unwaived"
						icon="lucide:alert-octagon"
						color="#dc2626"
						tint="rgba(220, 38, 38, 0.12)"
					/>
					<KpiTile
						label="Bills Payable"
						value={fmtCurrency(
							Number(dash.operations.draft_bills_payable) + Number(dash.operations.approved_bills_payable),
							0
						)}
						hint={`${fmtCurrency(dash.operations.paid_bills_total, 0)} paid`}
						icon="lucide:indian-rupee"
						color="#d97706"
						tint="rgba(217, 119, 6, 0.12)"
					/>
				</div>
			)}

			<Paper
				variant="outlined"
				sx={{ borderRadius: 3, overflow: 'hidden' }}
			>
				<Tabs
					value={tab}
					onChange={(_, n) => handleTabChange(n)}
					variant="scrollable"
					scrollButtons="auto"
					sx={{ borderBottom: 1, borderColor: 'divider', px: 1 }}
				>
					<Tab
						label={`Assignments (${(assignments.data ?? []).length})`}
						sx={{ textTransform: 'none', fontWeight: 600 }}
					/>
					<Tab
						label={`Issue DCs (${(issues.data ?? []).length})`}
						sx={{ textTransform: 'none', fontWeight: 600 }}
					/>
					<Tab
						label={`Receipt DCs (${(receipts.data ?? []).length})`}
						sx={{ textTransform: 'none', fontWeight: 600 }}
					/>
					<Tab
						label={`Cutting Sheets (${(sheets.data ?? []).length})`}
						sx={{ textTransform: 'none', fontWeight: 600 }}
					/>
					<Tab
						label={`Shortages (${(shortages.data ?? []).length})`}
						sx={{ textTransform: 'none', fontWeight: 600 }}
					/>
					<Tab
						label={`Worker Bills (${(bills.data ?? []).length})`}
						sx={{ textTransform: 'none', fontWeight: 600 }}
					/>
					<Tab
						label="Worker Scorecard & Overdue"
						sx={{ textTransform: 'none', fontWeight: 600 }}
					/>
					<Tab
						label="Accounts & Party Ledger"
						sx={{ textTransform: 'none', fontWeight: 600 }}
					/>
				</Tabs>

				{tab < 6 && (
					<Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider', display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
						<TextField
							size="small"
							placeholder="Search order, worker, DC #, product, bill #…"
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							sx={{ minWidth: 260, flex: 1, maxWidth: 420 }}
							slotProps={{
								input: {
									startAdornment: (
										<InputAdornment position="start">
											<FuseSvgIcon size={16}>lucide:search</FuseSvgIcon>
										</InputAdornment>
									)
								}
							}}
						/>
						{tab === 0 && (
							<TextField
								select
								size="small"
								label="Status"
								value={statusFilter}
								onChange={(e) => setStatusFilter(e.target.value)}
								sx={{ minWidth: 160 }}
							>
								<MenuItem value="">All</MenuItem>
								<MenuItem value="open">Open</MenuItem>
								<MenuItem value="partial">Partial</MenuItem>
								<MenuItem value="received">Received</MenuItem>
								<MenuItem value="cancelled">Cancelled</MenuItem>
							</TextField>
						)}
						{tab === 2 && (
							<TextField
								select
								size="small"
								label="Billing"
								value={statusFilter}
								onChange={(e) => setStatusFilter(e.target.value)}
								sx={{ minWidth: 160 }}
							>
								<MenuItem value="">All Receipts</MenuItem>
								<MenuItem value="unbilled">Unbilled Only</MenuItem>
								<MenuItem value="billed">Already Billed</MenuItem>
							</TextField>
						)}
						{tab === 4 && (
							<TextField
								select
								size="small"
								label="Status"
								value={statusFilter}
								onChange={(e) => setStatusFilter(e.target.value)}
								sx={{ minWidth: 160 }}
							>
								<MenuItem value="">All</MenuItem>
								<MenuItem value="active">Active Deductions</MenuItem>
								<MenuItem value="waived">Waived</MenuItem>
							</TextField>
						)}
						{tab === 5 && (
							<TextField
								select
								size="small"
								label="Bill Status"
								value={statusFilter}
								onChange={(e) => setStatusFilter(e.target.value)}
								sx={{ minWidth: 170 }}
							>
								<MenuItem value="">All</MenuItem>
								<MenuItem value="draft">Draft</MenuItem>
								<MenuItem value="approved">Approved</MenuItem>
								<MenuItem value="partially_paid">Partially Paid</MenuItem>
								<MenuItem value="paid">Paid</MenuItem>
								<MenuItem value="cancelled">Cancelled</MenuItem>
							</TextField>
						)}
					</Box>
				)}

				{activeQuery.isLoading ? (
					<Box sx={{ py: 8, textAlign: 'center' }}>
						<CircularProgress />
					</Box>
				) : activeQuery.isError ? (
					<Box sx={{ p: 3 }}>
						<Alert severity="error">Unable to load operational records.</Alert>
					</Box>
				) : (
					<Box sx={{ p: tab >= 6 ? 2.5 : 0 }}>
						{/* TAB 0: ASSIGNMENTS */}
						{tab === 0 && (
							<TableContainer>
								<Table size="small">
									<TableHead>
										<TableRow>
											<TableCell sx={{ fontWeight: 700 }}>Order / Stage</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Assigned Date</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Worker</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Work Type</TableCell>
											<TableCell sx={{ fontWeight: 700, minWidth: 170 }}>Progress</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Rate
											</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Due</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Actions
											</TableCell>
										</TableRow>
									</TableHead>
									<TableBody>
										{filteredAssignments.map((a) => {
											const pct =
												Number(a.assigned_qty) > 0
													? Math.min(
															100,
															Math.round(
																(Number(a.received_qty) / Number(a.assigned_qty)) * 100
															)
														)
													: 0;
											const overdue =
												(a.status === 'open' || a.status === 'partial') &&
												isDateOverdue(a.due_date);
											return (
												<TableRow
													key={a.id}
													hover
												>
													<TableCell>
														<Typography
															component={Link}
															to={`/apps/jobwork/orders/${a.order_id}`}
															sx={{ fontWeight: 700, fontSize: 13 }}
														>
															{a.order_number}
														</Typography>
														<Typography
															variant="caption"
															color="text.secondary"
															sx={{ display: 'block' }}
														>
															{a.stage_name} · {a.product_name}
														</Typography>
													</TableCell>
													<TableCell sx={{ whiteSpace: 'nowrap' }}>
														{fmtDate(a.assigned_date)}
													</TableCell>
													<TableCell>
														<Typography sx={{ fontWeight: 600, fontSize: 13 }}>
															{a.worker_name}
														</Typography>
														<Typography
															variant="caption"
															color="text.secondary"
														>
															{a.worker_code}
														</Typography>
													</TableCell>
													<TableCell>{a.job_type_name}</TableCell>
													<TableCell>
														<Typography variant="caption">
															<b>{fmtQty(a.received_qty)}</b> / {fmtQty(a.assigned_qty)}{' '}
															{a.uom_code} ({pct}%)
														</Typography>
														<LinearProgress
															variant="determinate"
															value={pct}
															color={pct >= 100 ? 'success' : 'info'}
															sx={{ height: 5, borderRadius: 2, mt: 0.4 }}
														/>
													</TableCell>
													<TableCell align="right">{fmtCurrency(a.rate)}</TableCell>
													<TableCell>
														<Typography
															variant="body2"
															color={overdue ? 'error.main' : 'text.primary'}
															sx={{ fontWeight: overdue ? 700 : 400, whiteSpace: 'nowrap' }}
														>
															{fmtDate(a.due_date)}
															{overdue ? ' !' : ''}
														</Typography>
													</TableCell>
													<TableCell>
														<AssignmentStatusChip status={a.status} />
													</TableCell>
													<TableCell align="right">
														{perms.editOrder && (a.status === 'open' || a.status === 'partial') && (
															<Stack
																direction="row"
																spacing={0.5}
																justifyContent="flex-end"
															>
																<Button
																	size="small"
																	variant={a.issues_count > 0 ? 'outlined' : 'contained'}
																	color="primary"
																	onClick={() => setIssueTarget(a)}
																	sx={{ textTransform: 'none', minWidth: 0, px: 1 }}
																>
																	{a.issues_count > 0 ? 'Issue' : '1. Issue'}
																</Button>
																<Button
																	size="small"
																	variant={a.issues_count > 0 ? 'contained' : 'outlined'}
																	color="info"
																	onClick={() => setReceiveTarget(a)}
																	sx={{ textTransform: 'none', minWidth: 0, px: 1 }}
																>
																	{a.issues_count > 0 ? 'Receive' : '2. Receive'}
																</Button>
																{a.status === 'open' &&
																	a.issues_count === 0 &&
																	a.receipts_count === 0 && (
																		<Button
																			size="small"
																			color="error"
																			onClick={() => setCancelAssignTarget(a)}
																			sx={{
																				textTransform: 'none',
																				minWidth: 0,
																				px: 1
																			}}
																		>
																			Cancel
																		</Button>
																	)}
															</Stack>
														)}
													</TableCell>
												</TableRow>
											);
										})}
										{filteredAssignments.length === 0 && (
											<EmptyRow
												colSpan={9}
												message="No assignments found for the selected filters."
											/>
										)}
									</TableBody>
								</Table>
							</TableContainer>
						)}

						{/* TAB 1: ISSUE DCs */}
						{tab === 1 && (
							<TableContainer>
								<Table size="small">
									<TableHead>
										<TableRow>
											<TableCell sx={{ fontWeight: 700 }}>Issue DC #</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Order / Stage</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Worker</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Warehouse</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Materials</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Transport / Link</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Print
											</TableCell>
										</TableRow>
									</TableHead>
									<TableBody>
										{filteredIssues.map((x) => (
											<TableRow
												key={x.id}
												hover
											>
												<TableCell>
													<b>{x.issue_number}</b>
												</TableCell>
												<TableCell sx={{ whiteSpace: 'nowrap' }}>{fmtDate(x.issue_date)}</TableCell>
												<TableCell>
													<Typography
														component={Link}
														to={`/apps/jobwork/orders/${x.order_id}`}
														sx={{ fontWeight: 600, fontSize: 13 }}
													>
														{x.order_number}
													</Typography>
													<Typography
														variant="caption"
														color="text.secondary"
														sx={{ display: 'block' }}
													>
														{x.stage_name}
													</Typography>
												</TableCell>
												<TableCell>{x.worker_name}</TableCell>
												<TableCell>{x.warehouse_name}</TableCell>
												<TableCell>
													{x.lines.map((l) => (
														<Typography
															key={l.id}
															variant="caption"
															sx={{ display: 'block' }}
														>
															{l.product_name}: <b>{fmtQty(l.qty)} {l.uom_code}</b>
															{Number(l.rolls_issued) > 0 && ` (${fmtQty(l.rolls_issued)} rolls)`}
														</Typography>
													))}
												</TableCell>
												<TableCell>
													{x.transport_name || x.lr_number ? (
														<Typography variant="caption">
															{[x.transport_name, x.lr_number, x.vehicle_number]
																.filter(Boolean)
																.join(' · ')}
														</Typography>
													) : (
														'—'
													)}
													{x.delivery_challan && x.delivery_challan_number && (
														<Box sx={{ mt: 0.5 }}>
															<Chip
																size="small"
																variant="outlined"
																label={`DC: ${x.delivery_challan_number}`}
																component={Link}
																to={`/apps/delivery/job-work/${x.delivery_challan}/print`}
																clickable
															/>
														</Box>
													)}
												</TableCell>
												<TableCell align="right">
													<Button
														size="small"
														variant="outlined"
														component={Link}
														to={`/apps/jobwork/print/issue/${x.id}`}
														startIcon={<FuseSvgIcon size={14}>lucide:printer</FuseSvgIcon>}
														sx={{ textTransform: 'none' }}
													>
														Print DC
													</Button>
												</TableCell>
											</TableRow>
										))}
										{filteredIssues.length === 0 && (
											<EmptyRow
												colSpan={8}
												message="No Outward Material Issue DCs found for the selected filters."
											/>
										)}
									</TableBody>
								</Table>
							</TableContainer>
						)}

						{/* TAB 2: RECEIPT DCs */}
						{tab === 2 && (
							<TableContainer>
								<Table size="small">
									<TableHead>
										<TableRow>
											<TableCell sx={{ fontWeight: 700 }}>Receipt # / Split</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Order / Stage</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Worker</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Output Item</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Good Qty
											</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Damage &amp; Report</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Yield</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Net Payable
											</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Billing</TableCell>
										</TableRow>
									</TableHead>
									<TableBody>
										{filteredReceipts.map((x) => {
											const dmg = Number(x.damaged_qty || 0);
											const mis = Number(x.missing_qty || 0);
											const ded = Number(x.shortage_deduction || 0);
											const hasDamageInfo =
												dmg > 0 ||
												mis > 0 ||
												Boolean(x.damage_report) ||
												Boolean(x.damage_notes) ||
												Boolean(x.damage_photo_url);
											const netVal = Number(
												x.net_billable_value ?? Math.max(0, Number(x.gross_value || 0) - ded)
											);
											return (
												<TableRow
													key={x.id}
													hover
												>
													<TableCell>
														<Stack
															direction="row"
															spacing={0.5}
															alignItems="center"
															flexWrap="wrap"
															useFlexGap
														>
															<b>{x.receipt_number}</b>
															<Chip
																size="small"
																color="info"
																variant="outlined"
																label={`Split #${x.split_number || 1}`}
																sx={{ height: 18, fontSize: 10, fontWeight: 700 }}
															/>
														</Stack>
														{x.received_by_name && (
															<Typography
																variant="caption"
																color="text.secondary"
																sx={{ display: 'block' }}
															>
																By: {x.received_by_name}
															</Typography>
														)}
													</TableCell>
													<TableCell sx={{ whiteSpace: 'nowrap' }}>{fmtDate(x.receipt_date)}</TableCell>
													<TableCell>
														<Typography
															component={Link}
															to={`/apps/jobwork/orders/${x.order_id}`}
															sx={{ fontWeight: 600, fontSize: 13 }}
														>
															{x.order_number}
														</Typography>
														<Typography
															variant="caption"
															color="text.secondary"
															sx={{ display: 'block' }}
														>
															{x.stage_name}
														</Typography>
													</TableCell>
													<TableCell>{x.worker_name}</TableCell>
													<TableCell>{x.output_product_name}</TableCell>
													<TableCell align="right">
														<Box>
															<b>{fmtQty(x.good_qty)}</b> {x.uom_code}
															{(Number(x.waste_qty || 0) > 0 || Number(x.rejected_qty || 0) > 0) && (
																<Typography
																	variant="caption"
																	color="text.secondary"
																	sx={{ display: 'block' }}
																>
																	Waste {fmtQty(x.waste_qty)} · Rej {fmtQty(x.rejected_qty)}
																</Typography>
															)}
														</Box>
													</TableCell>
													<TableCell>
														{!hasDamageInfo ? (
															<Typography
																variant="caption"
																color="text.disabled"
															>
																No damage
															</Typography>
														) : (
															<Stack
																spacing={0.5}
																alignItems="flex-start"
															>
																<Stack
																	direction="row"
																	spacing={0.5}
																	flexWrap="wrap"
																	useFlexGap
																>
																	{dmg > 0 && (
																		<Chip
																			size="small"
																			color="warning"
																			variant="outlined"
																			label={`Dmg ${fmtQty(dmg)}`}
																			sx={{ height: 18, fontSize: 10, fontWeight: 700 }}
																		/>
																	)}
																	{mis > 0 && (
																		<Chip
																			size="small"
																			color="error"
																			variant="outlined"
																			label={`Miss ${fmtQty(mis)}`}
																			sx={{ height: 18, fontSize: 10, fontWeight: 700 }}
																		/>
																	)}
																</Stack>
																{(x.damage_report || x.damage_notes) && (
																	<Typography
																		variant="caption"
																		color="text.secondary"
																		sx={{
																			maxWidth: 200,
																			display: '-webkit-box',
																			WebkitLineClamp: 2,
																			WebkitBoxOrient: 'vertical',
																			overflow: 'hidden'
																		}}
																	>
																		{x.damage_report || x.damage_notes}
																	</Typography>
																)}
																<Button
																	size="small"
																	variant="text"
																	color="warning"
																	onClick={() => setDamageReportTarget(x)}
																	startIcon={
																		<FuseSvgIcon size={13}>
																			{x.damage_photo_url ? 'lucide:image' : 'lucide:file-text'}
																		</FuseSvgIcon>
																	}
																	sx={{
																		textTransform: 'none',
																		p: 0,
																		minHeight: 0,
																		fontSize: 11.5,
																		fontWeight: 700
																	}}
																>
																	{x.damage_photo_url ? 'View Report & Photo' : 'View Damage Report'}
																</Button>
															</Stack>
														)}
													</TableCell>
													<TableCell>
														<YieldChip pct={x.yield_percent} />
													</TableCell>
													<TableCell align="right">
														<b>{fmtCurrency(netVal)}</b>
														{ded > 0 && (
															<Typography
																variant="caption"
																color="error.main"
																sx={{ display: 'block' }}
															>
																Gross {fmtCurrency(x.gross_value)} − {fmtCurrency(ded)}
															</Typography>
														)}
													</TableCell>
													<TableCell>
														{x.is_billed ? (
															<Chip
																size="small"
																color="success"
																variant="outlined"
																label={x.bill_number || 'Billed'}
															/>
														) : (
															<Chip
																size="small"
																color="warning"
																variant="outlined"
																label="Unbilled"
															/>
														)}
													</TableCell>
												</TableRow>
											);
										})}
										{filteredReceipts.length === 0 && (
											<EmptyRow
												colSpan={10}
												message="No Inward Receipt DCs found for the selected filters."
											/>
										)}
									</TableBody>
								</Table>
							</TableContainer>
						)}

						{/* TAB 3: CUTTING / JOB SHEETS */}
						{tab === 3 && (
							<TableContainer>
								<Table size="small">
									<TableHead>
										<TableRow>
											<TableCell sx={{ fontWeight: 700 }}>Order / Stage</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Sheet Date</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Item & BOM</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Cut + Margin</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Total Inches
											</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Rolls (+ Extra %)
											</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												BOM Lines
											</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Print
											</TableCell>
										</TableRow>
									</TableHead>
									<TableBody>
										{filteredSheets.map((s) => (
											<TableRow
												key={s.id}
												hover
											>
												<TableCell>
													<Typography
														component={Link}
														to={`/apps/jobwork/orders/${s.order_id}`}
														sx={{ fontWeight: 700, fontSize: 13 }}
													>
														{s.order_number}
													</Typography>
													<Typography
														variant="caption"
														color="text.secondary"
														sx={{ display: 'block' }}
													>
														{s.stage_name}
														{s.customer_name ? ` · ${s.customer_name}` : ''}
													</Typography>
												</TableCell>
												<TableCell sx={{ whiteSpace: 'nowrap' }}>
													{fmtDate(s.sheet_date)}
												</TableCell>
												<TableCell>
													<b>{s.product_name}</b>
													<Typography
														variant="caption"
														color="text.secondary"
														sx={{ display: 'block' }}
													>
														BOM: {s.bom_code ?? '—'}
													</Typography>
												</TableCell>
												<TableCell>
													{fmtQty(s.cut_length_inches)}″ + {fmtQty(s.margin_inches)}″
													<Typography
														variant="caption"
														color="text.secondary"
														sx={{ display: 'block' }}
													>
														{s.zip_end_type_display}
													</Typography>
												</TableCell>
												<TableCell align="right">{fmtQty(s.total_inches)}″</TableCell>
												<TableCell align="right">
													<b>{fmtQty(s.rolls_with_extra, 3)}</b> ({fmtQty(s.extra_percent)}%)
												</TableCell>
												<TableCell align="right">{s.lines.length}</TableCell>
												<TableCell align="right">
													<Button
														size="small"
														variant="outlined"
														component={Link}
														to={`/apps/jobwork/print/sheet/${s.stage}`}
														startIcon={<FuseSvgIcon size={14}>lucide:printer</FuseSvgIcon>}
														sx={{ textTransform: 'none' }}
													>
														Print Sheet
													</Button>
												</TableCell>
											</TableRow>
										))}
										{filteredSheets.length === 0 && (
											<EmptyRow
												colSpan={8}
												message="No Cutting Job Sheets found for the selected filters."
											/>
										)}
									</TableBody>
								</Table>
							</TableContainer>
						)}

						{/* TAB 4: SHORTAGES */}
						{tab === 4 && (
							<TableContainer>
								<Table size="small">
									<TableHead>
										<TableRow>
											<TableCell sx={{ fontWeight: 700 }}>Order / Worker</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Shortage Date</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Receipt #</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Material</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Issued / Used
											</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Shortage
											</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Deduction
											</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Action
											</TableCell>
										</TableRow>
									</TableHead>
									<TableBody>
										{filteredShortages.map((s) => (
											<TableRow
												key={s.id}
												hover
												sx={{ opacity: s.is_waived ? 0.65 : 1 }}
											>
												<TableCell>
													<Typography
														component={Link}
														to={`/apps/jobwork/orders/${s.order_id}`}
														sx={{ fontWeight: 700, fontSize: 13 }}
													>
														{s.order_number}
													</Typography>
													<Typography
														variant="caption"
														color="text.secondary"
														sx={{ display: 'block' }}
													>
														{s.worker_name} · {s.stage_name}
													</Typography>
												</TableCell>
												<TableCell sx={{ whiteSpace: 'nowrap' }}>
													{fmtDate(s.shortage_date)}
												</TableCell>
												<TableCell>{s.receipt_number || '—'}</TableCell>
												<TableCell>
													<b>{s.material_name}</b>
												</TableCell>
												<TableCell align="right">
													{fmtQty(s.issued_qty)} / {fmtQty(s.used_qty)}
												</TableCell>
												<TableCell
													align="right"
													sx={{ color: 'error.main', fontWeight: 700 }}
												>
													{fmtQty(s.shortage_qty)}
												</TableCell>
												<TableCell
													align="right"
													sx={{ fontWeight: 700 }}
												>
													{fmtCurrency(s.deduction_amount)}
												</TableCell>
												<TableCell>
													{s.is_waived ? (
														<Chip
															size="small"
															variant="outlined"
															label={`Waived (${s.waive_reason || 'Process loss'})`}
														/>
													) : (
														<Chip
															size="small"
															color="error"
															label="Deductible"
														/>
													)}
												</TableCell>
												<TableCell align="right">
													{!s.is_waived && perms.confirmStage && (
														<Button
															size="small"
															variant="outlined"
															color="warning"
															onClick={() => setWaiveTarget(s)}
															sx={{ textTransform: 'none' }}
														>
															Waive
														</Button>
													)}
												</TableCell>
											</TableRow>
										))}
										{filteredShortages.length === 0 && (
											<EmptyRow
												colSpan={9}
												message="No material shortages found for the selected filters."
											/>
										)}
									</TableBody>
								</Table>
							</TableContainer>
						)}

						{/* TAB 5: WORKER BILLS */}
						{tab === 5 && (
							<TableContainer>
								<Table size="small">
									<TableHead>
										<TableRow>
											<TableCell sx={{ fontWeight: 700 }}>Bill #</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Worker</TableCell>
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
												Deductions
											</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												GST / TDS
											</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Net Payable
											</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Actions
											</TableCell>
										</TableRow>
									</TableHead>
									<TableBody>
										{filteredBills.map((b) => (
											<TableRow
												key={b.id}
												hover
											>
												<TableCell>
													<b>{b.bill_number}</b>
													<Typography
														variant="caption"
														color="text.secondary"
														sx={{ display: 'block' }}
													>
														{b.lines.length} receipt(s)
													</Typography>
												</TableCell>
												<TableCell>{fmtDate(b.bill_date)}</TableCell>
												<TableCell>
													<b>{b.worker_name}</b>
													<Typography
														variant="caption"
														color="text.secondary"
														sx={{ display: 'block' }}
													>
														{b.worker_code}
														{b.payment_reference ? ` · Ref: ${b.payment_reference}` : ''}
													</Typography>
												</TableCell>
												<TableCell align="right">{fmtCurrency(b.gross_amount)}</TableCell>
												<TableCell
													align="right"
													sx={{ color: Number(b.deduction_amount) > 0 ? 'error.main' : 'inherit' }}
												>
													{fmtCurrency(b.deduction_amount)}
												</TableCell>
												<TableCell align="right">
													<Typography variant="caption">
														+{fmtCurrency(b.gst_amount)} / -{fmtCurrency(b.tds_amount)}
													</Typography>
												</TableCell>
												<TableCell
													align="right"
													sx={{ fontWeight: 800 }}
												>
													{fmtCurrency(b.payable_amount)}
													{Number(b.paid_amount ?? 0) > 0 && (
														<Typography
															variant="caption"
															sx={{ display: 'block', color: 'success.main', fontWeight: 600 }}
														>
															Paid: {fmtCurrency(b.paid_amount)}
															{Number(b.balance_amount ?? 0) > 0
																? ` · Bal: ${fmtCurrency(b.balance_amount)}`
																: ''}
														</Typography>
													)}
												</TableCell>
												<TableCell>
													<Stack
														spacing={0.5}
														alignItems="flex-start"
													>
														<BillStatusChip status={b.status} />
														{(b.payments_count ?? 0) > 0 && (
															<Typography
																variant="caption"
																color="text.secondary"
															>
																{b.payments_count} term(s) paid
															</Typography>
														)}
													</Stack>
												</TableCell>
												<TableCell align="right">
													<Stack
														direction="row"
														spacing={0.5}
														justifyContent="flex-end"
													>
														{b.status === 'draft' && perms.confirmStage && (
															<Button
																size="small"
																variant="contained"
																color="info"
																disabled={approveBill.isPending}
																onClick={() => handleApproveBill(b)}
																sx={{ textTransform: 'none', minWidth: 0, px: 1 }}
															>
																Approve
															</Button>
														)}
														{(b.status === 'approved' || b.status === 'partially_paid') &&
															perms.confirmStage && (
																<Button
																	size="small"
																	variant="contained"
																	color="success"
																	onClick={() => setPayBillTarget(b)}
																	sx={{ textTransform: 'none', minWidth: 0, px: 1 }}
																>
																	{b.status === 'partially_paid' ? 'Pay Next Term' : 'Pay Term'}
																</Button>
															)}
														{(b.status === 'draft' || b.status === 'approved') &&
															perms.confirmStage && (
																<Button
																	size="small"
																	color="error"
																	onClick={() => setCancelBillTarget(b)}
																	sx={{ textTransform: 'none', minWidth: 0, px: 1 }}
																>
																	Cancel
																</Button>
															)}
														<Button
															size="small"
															variant="outlined"
															component={Link}
															to={`/apps/jobwork/print/bill/${b.id}`}
															sx={{ textTransform: 'none', minWidth: 0, px: 1 }}
														>
															Print
														</Button>
													</Stack>
												</TableCell>
											</TableRow>
										))}
										{filteredBills.length === 0 && (
											<EmptyRow
												colSpan={9}
												message="No worker bills yet. Click 'Create Worker Bill' to settle unbilled receipts."
											/>
										)}
									</TableBody>
								</Table>
							</TableContainer>
						)}

						{/* TAB 6: WORKER SCORECARD & OVERDUE ATTENTION */}
						{tab === 6 && dash && (
							<Stack spacing={3}>
								{dash.overdue_assignments.length > 0 && (
									<Box>
										<Typography sx={{ fontWeight: 700, fontSize: 16, mb: 1, color: 'error.main' }}>
											Overdue Worker Assignments ({dash.overdue_assignments.length})
										</Typography>
										<TableContainer
											component={Paper}
											variant="outlined"
											sx={{ borderRadius: 2 }}
										>
											<Table size="small">
												<TableHead>
													<TableRow>
														<TableCell sx={{ fontWeight: 700 }}>Order</TableCell>
														<TableCell sx={{ fontWeight: 700 }}>Stage</TableCell>
														<TableCell sx={{ fontWeight: 700 }}>Worker</TableCell>
														<TableCell sx={{ fontWeight: 700 }}>Work Type</TableCell>
														<TableCell
															align="right"
															sx={{ fontWeight: 700 }}
														>
															Assigned Qty
														</TableCell>
														<TableCell sx={{ fontWeight: 700 }}>Due Date</TableCell>
														<TableCell sx={{ fontWeight: 700 }}>Overdue</TableCell>
													</TableRow>
												</TableHead>
												<TableBody>
													{dash.overdue_assignments.map((o) => (
														<TableRow
															key={o.id}
															hover
														>
															<TableCell>
																<Typography
																	component={Link}
																	to={`/apps/jobwork/orders/${o.order_id}`}
																	sx={{ fontWeight: 700, fontSize: 13 }}
																>
																	{o.order_number}
																</Typography>
															</TableCell>
															<TableCell>{o.stage_name}</TableCell>
															<TableCell>{o.worker_name}</TableCell>
															<TableCell>{o.job_type_name}</TableCell>
															<TableCell align="right">{fmtQty(o.assigned_qty)}</TableCell>
															<TableCell>{fmtDate(o.due_date)}</TableCell>
															<TableCell>
																<Chip
																	size="small"
																	color="error"
																	label={`${o.days_overdue}d late`}
																/>
															</TableCell>
														</TableRow>
													))}
												</TableBody>
											</Table>
										</TableContainer>
									</Box>
								)}

								<Box>
									<Typography sx={{ fontWeight: 700, fontSize: 16, mb: 1 }}>
										Job Worker Performance & Yield Scorecard
									</Typography>
									<TableContainer
										component={Paper}
										variant="outlined"
										sx={{ borderRadius: 2 }}
									>
										<Table size="small">
											<TableHead>
												<TableRow>
													<TableCell sx={{ fontWeight: 700 }}>Worker</TableCell>
													<TableCell
														align="right"
														sx={{ fontWeight: 700 }}
													>
														Jobs (Active)
													</TableCell>
													<TableCell
														align="right"
														sx={{ fontWeight: 700 }}
													>
														Assigned
													</TableCell>
													<TableCell
														align="right"
														sx={{ fontWeight: 700 }}
													>
														Good Output
													</TableCell>
													<TableCell
														align="right"
														sx={{ fontWeight: 700 }}
													>
														Pending WIP
													</TableCell>
													<TableCell sx={{ fontWeight: 700 }}>Quality Yield</TableCell>
													<TableCell
														align="right"
														sx={{ fontWeight: 700 }}
													>
														Shortages
													</TableCell>
													<TableCell
														align="right"
														sx={{ fontWeight: 700 }}
													>
														Total Billed
													</TableCell>
												</TableRow>
											</TableHead>
											<TableBody>
												{dash.worker_scorecard.map((w) => (
													<TableRow
														key={w.worker_id}
														hover
													>
														<TableCell>
															<b>{w.worker_name}</b>
															<Typography
																variant="caption"
																color="text.secondary"
																sx={{ display: 'block' }}
															>
																{w.worker_code}
															</Typography>
														</TableCell>
														<TableCell align="right">
															{w.total_assignments} ({w.active_assignments})
														</TableCell>
														<TableCell align="right">{fmtQty(w.assigned_qty)}</TableCell>
														<TableCell align="right">{fmtQty(w.good_qty)}</TableCell>
														<TableCell align="right">{fmtQty(w.pending_qty)}</TableCell>
														<TableCell>
															<YieldChip pct={w.yield_percent} />
														</TableCell>
														<TableCell
															align="right"
															sx={{
																color: Number(w.shortage_deduction) > 0 ? 'error.main' : 'inherit'
															}}
														>
															{fmtCurrency(w.shortage_deduction)}
														</TableCell>
														<TableCell
															align="right"
															sx={{ fontWeight: 700 }}
														>
															{fmtCurrency(w.total_billed)}
														</TableCell>
													</TableRow>
												))}
												{dash.worker_scorecard.length === 0 && (
													<EmptyRow
														colSpan={8}
														message="Worker performance metrics will appear once assignments and receipts are posted."
													/>
												)}
											</TableBody>
										</Table>
									</TableContainer>
								</Box>
							</Stack>
						)}

						{/* TAB 7: ACCOUNTS & PARTY LEDGER */}
						{tab === 7 && (
							<Stack spacing={3}>
								<Stack
									direction="row"
									justifyContent="space-between"
									alignItems="center"
									flexWrap="wrap"
									gap={1.5}
								>
									<Box>
										<Typography sx={{ fontWeight: 700, fontSize: 16 }}>
											Job Worker Party Ledger & Statement of Account
										</Typography>
										<Typography
											variant="caption"
											color="text.secondary"
										>
											Tracks approved bills, multi-term installments, work-order advances, and live
											closing balance per job worker
										</Typography>
									</Box>
									<TextField
										select
										size="small"
										label="Filter by Job Worker"
										value={ledgerWorkerId}
										onChange={(e) => setLedgerWorkerId(e.target.value)}
										sx={{ minWidth: 240 }}
									>
										<MenuItem value="">All Job Workers</MenuItem>
										{(workersQuery.data ?? []).map((w) => (
											<MenuItem
												key={w.id}
												value={String(w.id)}
											>
												{w.name} ({w.worker_code})
											</MenuItem>
										))}
									</TextField>
								</Stack>

								{ledger.data && (
									<>
										<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
											<Paper
												variant="outlined"
												sx={{ p: 1.75, borderRadius: 2 }}
											>
												<Typography
													variant="caption"
													color="text.secondary"
												>
													Total Billed (Approved)
												</Typography>
												<Typography sx={{ fontWeight: 800, fontSize: 18 }}>
													{fmtCurrency(ledger.data.totals.total_billed)}
												</Typography>
											</Paper>
											<Paper
												variant="outlined"
												sx={{ p: 1.75, borderRadius: 2 }}
											>
												<Typography
													variant="caption"
													color="text.secondary"
												>
													Total Paid (All Terms)
												</Typography>
												<Typography sx={{ fontWeight: 800, fontSize: 18, color: 'success.main' }}>
													{fmtCurrency(ledger.data.totals.total_paid)}
												</Typography>
											</Paper>
											<Paper
												variant="outlined"
												sx={{ p: 1.75, borderRadius: 2 }}
											>
												<Typography
													variant="caption"
													color="text.secondary"
												>
													Advances Paid (Unbilled)
												</Typography>
												<Typography sx={{ fontWeight: 800, fontSize: 18, color: 'info.main' }}>
													{fmtCurrency(ledger.data.totals.advance_paid)}
												</Typography>
											</Paper>
											<Paper
												variant="outlined"
												sx={{ p: 1.75, borderRadius: 2 }}
											>
												<Typography
													variant="caption"
													color="text.secondary"
												>
													Net Outstanding Balance
												</Typography>
												<Typography
													sx={{
														fontWeight: 800,
														fontSize: 18,
														color:
															ledger.data.totals.outstanding_balance > 0
																? 'warning.main'
																: 'success.main'
													}}
												>
													{fmtCurrency(ledger.data.totals.outstanding_balance)}
												</Typography>
											</Paper>
										</div>

										<Box>
											<Typography sx={{ fontWeight: 700, fontSize: 15, mb: 1 }}>
												Worker Outstanding Summary ({ledger.data.workers.length})
											</Typography>
											<TableContainer
												component={Paper}
												variant="outlined"
												sx={{ borderRadius: 2 }}
											>
												<Table size="small">
													<TableHead>
														<TableRow>
															<TableCell sx={{ fontWeight: 700 }}>Worker</TableCell>
															<TableCell
																align="right"
																sx={{ fontWeight: 700 }}
															>
																Bills
															</TableCell>
															<TableCell
																align="right"
																sx={{ fontWeight: 700 }}
															>
																Total Billed
															</TableCell>
															<TableCell
																align="right"
																sx={{ fontWeight: 700 }}
															>
																Advances
															</TableCell>
															<TableCell
																align="right"
																sx={{ fontWeight: 700 }}
															>
																Total Paid
															</TableCell>
															<TableCell
																align="right"
																sx={{ fontWeight: 700 }}
															>
																Balance Payable
															</TableCell>
														</TableRow>
													</TableHead>
													<TableBody>
														{ledger.data.workers.map((w) => (
															<TableRow
																key={w.worker_id}
																hover
																onClick={() => setLedgerWorkerId(String(w.worker_id))}
																sx={{ cursor: 'pointer' }}
															>
																<TableCell>
																	<b>{w.worker_name}</b>
																	<Typography
																		variant="caption"
																		color="text.secondary"
																		sx={{ display: 'block' }}
																	>
																		{w.worker_code} · {w.phone}
																	</Typography>
																</TableCell>
																<TableCell align="right">
																	{w.bills_count} bills / {w.payments_count} pmts
																</TableCell>
																<TableCell align="right">
																	{fmtCurrency(w.total_billed)}
																</TableCell>
																<TableCell align="right">
																	{fmtCurrency(w.advance_paid)}
																</TableCell>
																<TableCell
																	align="right"
																	sx={{ color: 'success.main', fontWeight: 700 }}
																>
																	{fmtCurrency(w.total_paid)}
																</TableCell>
																<TableCell
																	align="right"
																	sx={{
																		fontWeight: 800,
																		color:
																			w.outstanding_balance > 0
																				? 'warning.main'
																				: 'success.main'
																	}}
																>
																	{fmtCurrency(w.outstanding_balance)}
																</TableCell>
															</TableRow>
														))}
														{ledger.data.workers.length === 0 && (
															<EmptyRow
																colSpan={6}
																message="No approved bills or payments found in this period."
															/>
														)}
													</TableBody>
												</Table>
											</TableContainer>
										</Box>

										<WorkOrderStatementSection
											ledger={ledger.data}
											workerLabel={
												ledgerWorkerId
													? workersQuery.data?.find((w) => String(w.id) === ledgerWorkerId)?.name
													: undefined
											}
											dateFrom={dateRange.date_from}
											dateTo={dateRange.date_to}
										/>
									</>
								)}
							</Stack>
						)}
					</Box>
				)}
			</Paper>

			{/* Dialogs */}
			<QuickAssignWorkerDialog
				open={quickAssignOpen}
				initialOrderId={orderFilter ? Number(orderFilter) : null}
				onClose={() => setQuickAssignOpen(false)}
			/>
			<IssueMaterialDialog
				open={!!issueTarget}
				assignment={issueTarget}
				jobSheet={sheets.data?.find((s) => s.stage === issueTarget?.stage) ?? null}
				onClose={() => setIssueTarget(null)}
			/>
			<ReceiveMaterialDialog
				open={!!receiveTarget}
				assignment={receiveTarget}
				onClose={() => setReceiveTarget(null)}
			/>
			<CreateBillDialog
				open={createBillOpen}
				onClose={() => setCreateBillOpen(false)}
			/>
			<PayBillDialog
				open={!!payBillTarget}
				bill={payBillTarget}
				onClose={() => setPayBillTarget(null)}
			/>
			<ReasonActionDialog
				open={!!cancelAssignTarget}
				title="Cancel Worker Assignment"
				description={`Cancel assignment for ${cancelAssignTarget?.worker_name ?? ''}?`}
				submitLabel="Cancel Assignment"
				saving={cancelAssign.isPending}
				onClose={() => setCancelAssignTarget(null)}
				onConfirm={async (reason) => {
					if (!cancelAssignTarget) return;
					try {
						await cancelAssign.mutateAsync({ id: cancelAssignTarget.id, reason });
						enqueueSnackbar('Assignment cancelled', { variant: 'success' });
						setCancelAssignTarget(null);
					} catch (e) {
						enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
					}
				}}
			/>
			<ReasonActionDialog
				open={!!waiveTarget}
				title="Waive Material Shortage"
				description={`Waive ₹${waiveTarget?.deduction_amount ?? 0} shortage for ${waiveTarget?.material_name ?? ''}? Draft bills will auto-recalculate.`}
				submitLabel="Waive Shortage"
				saving={waiveShortage.isPending}
				onClose={() => setWaiveTarget(null)}
				onConfirm={async (reason) => {
					if (!waiveTarget) return;
					try {
						await waiveShortage.mutateAsync({ id: waiveTarget.id, reason });
						enqueueSnackbar('Shortage waived', { variant: 'success' });
						setWaiveTarget(null);
					} catch (e) {
						enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
					}
				}}
			/>
			<ReasonActionDialog
				open={!!cancelBillTarget}
				title={`Cancel Bill ${cancelBillTarget?.bill_number ?? ''}`}
				description="Cancelling this bill releases all linked receipts so they can be included in a new bill."
				submitLabel="Cancel Bill"
				saving={cancelBill.isPending}
				onClose={() => setCancelBillTarget(null)}
				onConfirm={async (reason) => {
					if (!cancelBillTarget) return;
					try {
						await cancelBill.mutateAsync({ id: cancelBillTarget.id, reason });
						enqueueSnackbar('Bill cancelled and receipts released', { variant: 'success' });
						setCancelBillTarget(null);
					} catch (e) {
						enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
					}
				}}
			/>
			<Dialog
				open={!!damageReportTarget}
				onClose={() => setDamageReportTarget(null)}
				maxWidth="sm"
				fullWidth
			>
				<DialogTitle>
					<Stack
						direction="row"
						justifyContent="space-between"
						alignItems="center"
					>
						<span>
							Damage Report — {damageReportTarget?.receipt_number} (Split #
							{damageReportTarget?.split_number || 1})
						</span>
						<Chip
							size="small"
							color="warning"
							label={damageReportTarget?.order_number}
						/>
					</Stack>
				</DialogTitle>
				<DialogContent dividers>
					{damageReportTarget && (
						<Stack spacing={2}>
							<div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
								<Paper
									variant="outlined"
									sx={{ p: 1, borderRadius: 2 }}
								>
									<Typography
										variant="caption"
										color="text.secondary"
									>
										Good Qty
									</Typography>
									<Typography sx={{ fontWeight: 700, color: 'success.main' }}>
										{fmtQty(damageReportTarget.good_qty)} {damageReportTarget.uom_code}
									</Typography>
								</Paper>
								<Paper
									variant="outlined"
									sx={{ p: 1, borderRadius: 2 }}
								>
									<Typography
										variant="caption"
										color="text.secondary"
									>
										Damaged Qty
									</Typography>
									<Typography sx={{ fontWeight: 700, color: 'warning.main' }}>
										{fmtQty(damageReportTarget.damaged_qty || 0)} {damageReportTarget.uom_code}
									</Typography>
								</Paper>
								<Paper
									variant="outlined"
									sx={{ p: 1, borderRadius: 2 }}
								>
									<Typography
										variant="caption"
										color="text.secondary"
									>
										Missing Qty
									</Typography>
									<Typography sx={{ fontWeight: 700, color: 'error.main' }}>
										{fmtQty(damageReportTarget.missing_qty || 0)} {damageReportTarget.uom_code}
									</Typography>
								</Paper>
								<Paper
									variant="outlined"
									sx={{ p: 1, borderRadius: 2 }}
								>
									<Typography
										variant="caption"
										color="text.secondary"
									>
										Deduction
									</Typography>
									<Typography sx={{ fontWeight: 700, color: 'error.main' }}>
										{fmtCurrency(damageReportTarget.shortage_deduction || 0)}
									</Typography>
								</Paper>
							</div>

							<Box>
								<Typography
									variant="caption"
									color="text.secondary"
									sx={{ fontWeight: 700, textTransform: 'uppercase' }}
								>
									Inspection Report / Reason
								</Typography>
								<Paper
									variant="outlined"
									sx={{ p: 1.5, mt: 0.5, borderRadius: 2, whiteSpace: 'pre-wrap' }}
								>
									<Typography variant="body2">
										{damageReportTarget.damage_report ||
											damageReportTarget.damage_notes ||
											'No written report provided.'}
									</Typography>
								</Paper>
							</Box>

							{damageReportTarget.damage_photo_url && (
								<Box>
									<Typography
										variant="caption"
										color="text.secondary"
										sx={{ fontWeight: 700, textTransform: 'uppercase', display: 'block', mb: 0.5 }}
									>
										Uploaded Damage Photo
									</Typography>
									<Box
										component="img"
										src={damageReportTarget.damage_photo_url}
										alt="Damage evidence"
										sx={{
											width: '100%',
											maxHeight: 360,
											objectFit: 'contain',
											borderRadius: 2,
											border: '1px solid',
											borderColor: 'divider'
										}}
									/>
								</Box>
							)}
						</Stack>
					)}
				</DialogContent>
				<DialogActions>
					{damageReportTarget?.damage_photo_url && (
						<Button
							component="a"
							href={damageReportTarget.damage_photo_url}
							target="_blank"
							rel="noreferrer"
							startIcon={<FuseSvgIcon size={15}>lucide:external-link</FuseSvgIcon>}
							sx={{ textTransform: 'none' }}
						>
							Open Full Image
						</Button>
					)}
					<Button
						onClick={() => setDamageReportTarget(null)}
						variant="contained"
						sx={{ textTransform: 'none' }}
					>
						Close
					</Button>
				</DialogActions>
			</Dialog>
		</PageShell>
	);
}

const EmptyRow = ({ colSpan, message }: { colSpan: number; message: string }) => (
	<TableRow>
		<TableCell
			colSpan={colSpan}
			align="center"
		>
			<Typography
				variant="body2"
				color="text.secondary"
				sx={{ py: 4 }}
			>
				{message}
			</Typography>
		</TableCell>
	</TableRow>
);
