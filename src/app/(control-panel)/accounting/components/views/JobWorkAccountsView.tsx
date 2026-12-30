'use client';

import { useEffect, useMemo, useState } from 'react';
import {
	Alert,
	Autocomplete,
	Box,
	Button,
	Chip,
	CircularProgress,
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
import { KpiTile } from '@/components/admin/AdminUI';
import { useAppPermission } from '@/contexts/PermissionProvider';
import PageShell from '@/app/(control-panel)/jobwork/components/ui/PageShell';
import { DateRangeFilterBar, DateRangeValue } from '@/app/(control-panel)/jobwork/components/ui/DateRangeFilterBar';
import { BillStatusChip, JobWorkModeChip, OrderStatusChip } from '@/app/(control-panel)/jobwork/components/ui/StatusChips';
import { fmtCurrency, fmtDate, fmtQty } from '@/app/(control-panel)/jobwork/components/ui/format';
import { useJobWorkPerms } from '@/app/(control-panel)/jobwork/components/ui/usePerms';
import JobWorkOrderAccountsPanel from '@/app/(control-panel)/jobwork/components/ui/JobWorkOrderAccountsPanel';
import {
	CreateBillDialog,
	PayBillDialog,
	ReasonActionDialog
} from '@/app/(control-panel)/jobwork/components/forms/OperationDialogs';
import { useJobWorkOrders } from '@/app/(control-panel)/jobwork/api/hooks/useJobWorkOrders';
import {
	useApproveBill,
	useCancelBill,
	useJobWorkBills,
	useJobWorkLedger
} from '@/app/(control-panel)/jobwork/api/hooks/useJobWorkOperations';
import { useJobWorkers } from '@/app/(control-panel)/jobwork/api/hooks/useJobWork';
import { useJobWorkStatus } from '@/app/(control-panel)/jobwork/api/hooks/useJobWorkSetup';
import { getErrorMessage } from '@/app/(control-panel)/jobwork/api/services/jobworkApi';
import type { JobWorkBill, JobWorkOrder } from '@/app/(control-panel)/jobwork/api/types';

export default function JobWorkAccountsView() {
	const [searchParams, setSearchParams] = useSearchParams();
	const initialTabParam = (searchParams.get('tab') || '').toLowerCase();
	const initialOrderParam = searchParams.get('order');

	const [tab, setTab] = useState(() => {
		if (initialTabParam === 'bills') return 1;
		if (initialTabParam === 'ledger') return 2;
		return 0;
	});
	const [dateRange, setDateRange] = useState<DateRangeValue>({ date_from: '', date_to: '' });
	const [selectedOrderId, setSelectedOrderId] = useState<number | null>(
		initialOrderParam ? Number(initialOrderParam) : null
	);
	const [billStatusFilter, setBillStatusFilter] = useState('');
	const [ledgerWorkerId, setLedgerWorkerId] = useState('');

	const [createBillOpen, setCreateBillOpen] = useState(false);
	const [payBillTarget, setPayBillTarget] = useState<JobWorkBill | null>(null);
	const [cancelBillTarget, setCancelBillTarget] = useState<JobWorkBill | null>(null);

	const { hasPermission } = useAppPermission();
	const perms = useJobWorkPerms();
	const { data: statusInfo } = useJobWorkStatus();
	const canManagePayments = Boolean(
		statusInfo?.is_admin ||
			perms.confirmStage ||
			hasPermission(['admin', 'perm:accounts.payment.view', 'perm:jobwork.stage.confirm'])
	);

	const dateParams = useMemo(
		() => ({
			date_from: dateRange.date_from || undefined,
			date_to: dateRange.date_to || undefined
		}),
		[dateRange]
	);

	const ordersQuery = useJobWorkOrders(dateParams);
	const billsQuery = useJobWorkBills(dateParams);
	const ledgerQuery = useJobWorkLedger(
		useMemo(
			() => ({
				...(ledgerWorkerId ? { worker: ledgerWorkerId } : {}),
				...dateParams
			}),
			[ledgerWorkerId, dateParams]
		)
	);
	const workersQuery = useJobWorkers();

	const approveBill = useApproveBill();
	const cancelBill = useCancelBill();

	const orders = ordersQuery.data ?? [];
	const bills = billsQuery.data ?? [];
	const ledger = ledgerQuery.data;

	// Auto-select the first open/recent Job Work Order so the payment progress panel is immediately visible
	useEffect(() => {
		if (orders.length > 0 && (!selectedOrderId || !orders.some((o) => o.id === selectedOrderId))) {
			const preferred = orders.find((o) => o.status !== 'cancelled') ?? orders[0];
			setSelectedOrderId(preferred.id);
		}
	}, [orders, selectedOrderId]);

	const selectedOrder: JobWorkOrder | null = useMemo(
		() => orders.find((o) => o.id === selectedOrderId) ?? null,
		[orders, selectedOrderId]
	);

	const filteredBills = useMemo(() => {
		if (!billStatusFilter) return bills;
		return bills.filter((b) => b.status === billStatusFilter);
	}, [bills, billStatusFilter]);

	const handleApproveBill = async (b: JobWorkBill) => {
		try {
			await approveBill.mutateAsync(b.id);
			enqueueSnackbar(`${b.bill_number} approved for payment`, { variant: 'success' });
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	const handleTabChange = (next: number) => {
		setTab(next);
		const key = next === 1 ? 'bills' : next === 2 ? 'ledger' : 'orders';
		setSearchParams({ tab: key }, { replace: true });
	};

	return (
		<PageShell
			title="Job Work Payments & Accounts"
			subtitle="Multi-term payment schedules, advances, partial bill installments, and Job Worker party ledger"
			icon="lucide:indian-rupee"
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
						to="/apps/jobwork/orders"
						startIcon={<FuseSvgIcon size={15}>lucide:clipboard-list</FuseSvgIcon>}
						sx={{ textTransform: 'none' }}
					>
						Job Work Orders
					</Button>
					<Button
						variant="contained"
						color="primary"
						onClick={() => setCreateBillOpen(true)}
						startIcon={<FuseSvgIcon size={15}>lucide:receipt</FuseSvgIcon>}
						sx={{ textTransform: 'none', fontWeight: 700 }}
					>
						Create Worker Bill
					</Button>
				</Stack>
			}
		>
			<DateRangeFilterBar
				value={dateRange}
				onChange={setDateRange}
				label="Accounts Date Range"
			/>

			{/* Top Live Accounting KPIs */}
			{ledger && (
				<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
					<KpiTile
						label="Total Billed (Approved)"
						value={fmtCurrency(ledger.totals.total_billed, 0)}
						hint={`${bills.filter((b) => b.status !== 'cancelled').length} bills`}
						icon="lucide:file-text"
						color="#2563eb"
						tint="rgba(37, 99, 235, 0.12)"
					/>
					<KpiTile
						label="Total Paid (All Terms)"
						value={fmtCurrency(ledger.totals.total_paid, 0)}
						hint="Advances + Bill installments"
						icon="lucide:check-circle-2"
						color="#16a34a"
						tint="rgba(22, 163, 74, 0.12)"
					/>
					<KpiTile
						label="Advances Paid"
						value={fmtCurrency(ledger.totals.advance_paid, 0)}
						hint="Unbilled work-order advances"
						icon="lucide:wallet"
						color="#0284c7"
						tint="rgba(2, 132, 199, 0.12)"
					/>
					<KpiTile
						label="Net Balance Payable"
						value={fmtCurrency(ledger.totals.outstanding_balance, 0)}
						hint={`${ledger.workers.length} active worker account(s)`}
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
						label={`Work Order Multi-Term Payments (${orders.length})`}
						sx={{ textTransform: 'none', fontWeight: 700 }}
					/>
					<Tab
						label={`Worker Bills & Installments (${bills.length})`}
						sx={{ textTransform: 'none', fontWeight: 700 }}
					/>
					<Tab
						label="Job Worker Party Ledger"
						sx={{ textTransform: 'none', fontWeight: 700 }}
					/>
				</Tabs>

				<Box sx={{ p: 2.5 }}>
					{/* TAB 0: WORK ORDER MULTI-TERM PAYMENTS */}
					{tab === 0 && (
						<Stack spacing={2.5}>
							{ordersQuery.isLoading ? (
								<Box sx={{ py: 6, textAlign: 'center' }}>
									<CircularProgress />
								</Box>
							) : orders.length === 0 ? (
								<Alert severity="info">
									No Job Work Orders found for this date range. Create a Job Work Order first to plan
									multi-term payments and advances.
								</Alert>
							) : (
								<>
									<Paper
										variant="outlined"
										sx={{ p: 2, borderRadius: 2.5, bgcolor: 'action.hover' }}
									>
										<Stack
											direction={{ xs: 'column', md: 'row' }}
											spacing={2}
											alignItems={{ xs: 'stretch', md: 'center' }}
											justifyContent="space-between"
										>
											<Autocomplete
												options={orders}
												value={selectedOrder}
												onChange={(_, v) => setSelectedOrderId(v?.id ?? null)}
												getOptionLabel={(o) =>
													`${o.order_number} · ${o.product_name} (${fmtQty(o.qty_for_job_work)} ${o.uom_code}) · ${o.customer_name}`
												}
												isOptionEqualToValue={(a, b) => a.id === b.id}
												sx={{ minWidth: { md: 460 }, flex: 1 }}
												renderInput={(params) => (
													<TextField
														{...params}
														size="small"
														label="Select Work Order to Manage Multi-Term Payments"
														placeholder="Search by JWO #, item, or customer..."
														sx={{ bgcolor: 'background.paper' }}
													/>
												)}
											/>
											{selectedOrder && (
												<Stack
													direction="row"
													spacing={1}
													alignItems="center"
													flexWrap="wrap"
													useFlexGap
												>
													<JobWorkModeChip mode={selectedOrder.job_work_mode} />
													<OrderStatusChip status={selectedOrder.status} />
													<Button
														size="small"
														variant="outlined"
														component={Link}
														to={`/apps/jobwork/orders/${selectedOrder.id}`}
														sx={{ textTransform: 'none' }}
													>
														Open Order Detail
													</Button>
												</Stack>
											)}
										</Stack>
									</Paper>

									{selectedOrder && (
										<JobWorkOrderAccountsPanel
											order={selectedOrder}
											canManage={canManagePayments}
										/>
									)}
								</>
							)}
						</Stack>
					)}

					{/* TAB 1: WORKER BILLS & MULTI-TERM INSTALLMENTS */}
					{tab === 1 && (
						<Stack spacing={2}>
							<Stack
								direction="row"
								justifyContent="space-between"
								alignItems="center"
								flexWrap="wrap"
								gap={1.5}
							>
								<Typography sx={{ fontWeight: 700, fontSize: 15 }}>
									Worker Bills ({filteredBills.length})
								</Typography>
								<TextField
									select
									size="small"
									label="Bill Status"
									value={billStatusFilter}
									onChange={(e) => setBillStatusFilter(e.target.value)}
									sx={{ minWidth: 180 }}
								>
									<MenuItem value="">All Statuses</MenuItem>
									<MenuItem value="draft">Draft</MenuItem>
									<MenuItem value="approved">Approved</MenuItem>
									<MenuItem value="partially_paid">Partially Paid</MenuItem>
									<MenuItem value="paid">Paid</MenuItem>
									<MenuItem value="cancelled">Cancelled</MenuItem>
								</TextField>
							</Stack>

							{billsQuery.isLoading ? (
								<Box sx={{ py: 6, textAlign: 'center' }}>
									<CircularProgress />
								</Box>
							) : (
								<TableContainer
									component={Paper}
									variant="outlined"
									sx={{ borderRadius: 2 }}
								>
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
													Net Payable
												</TableCell>
												<TableCell
													align="right"
													sx={{ fontWeight: 700 }}
												>
													Paid / Balance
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
													<TableCell sx={{ whiteSpace: 'nowrap' }}>
														{fmtDate(b.bill_date)}
													</TableCell>
													<TableCell>
														<b>{b.worker_name}</b>
														<Typography
															variant="caption"
															color="text.secondary"
															sx={{ display: 'block' }}
														>
															{b.worker_code}
														</Typography>
													</TableCell>
													<TableCell
														align="right"
														sx={{ fontWeight: 700 }}
													>
														{fmtCurrency(b.payable_amount)}
													</TableCell>
													<TableCell align="right">
														<Typography
															sx={{
																fontSize: 13,
																fontWeight: 700,
																color: 'success.main'
															}}
														>
															Paid: {fmtCurrency(b.paid_amount ?? 0)}
														</Typography>
														<Typography
															variant="caption"
															sx={{
																display: 'block',
																fontWeight: 700,
																color:
																	Number(b.balance_amount ?? 0) > 0
																		? 'warning.main'
																		: 'text.secondary'
															}}
														>
															Bal: {fmtCurrency(b.balance_amount ?? 0)}
														</Typography>
													</TableCell>
													<TableCell>
														<Stack
															spacing={0.5}
															alignItems="flex-start"
														>
															<BillStatusChip status={b.status} />
															{(b.payments_count ?? 0) > 0 && (
																<Chip
																	size="small"
																	variant="outlined"
																	label={`${b.payments_count} term(s)`}
																	sx={{ height: 20, fontSize: 11 }}
																/>
															)}
														</Stack>
													</TableCell>
													<TableCell align="right">
														<Stack
															direction="row"
															spacing={0.5}
															justifyContent="flex-end"
														>
															{b.status === 'draft' && (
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
															{(b.status === 'approved' ||
																b.status === 'partially_paid') && (
																<Button
																	size="small"
																	variant="contained"
																	color="success"
																	onClick={() => setPayBillTarget(b)}
																	sx={{ textTransform: 'none', minWidth: 0, px: 1 }}
																>
																	{b.status === 'partially_paid'
																		? 'Pay Next Term'
																		: 'Pay Term'}
																</Button>
															)}
															{(b.status === 'draft' || b.status === 'approved') && (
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
												<TableRow>
													<TableCell
														colSpan={7}
														align="center"
													>
														<Typography
															variant="body2"
															color="text.secondary"
															sx={{ py: 4 }}
														>
															No worker bills found.
														</Typography>
													</TableCell>
												</TableRow>
											)}
										</TableBody>
									</Table>
								</TableContainer>
							)}
						</Stack>
					)}

					{/* TAB 2: WORKER PARTY LEDGER */}
					{tab === 2 && (
						<Stack spacing={3}>
							<Stack
								direction="row"
								justifyContent="space-between"
								alignItems="center"
								flexWrap="wrap"
								gap={1.5}
							>
								<Typography sx={{ fontWeight: 700, fontSize: 16 }}>
									Job Worker Party Ledger & Statement of Account
								</Typography>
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

							{ledgerQuery.isLoading ? (
								<Box sx={{ py: 6, textAlign: 'center' }}>
									<CircularProgress />
								</Box>
							) : (
								ledger && (
									<>
										<TableContainer
											component={Paper}
											variant="outlined"
											sx={{ borderRadius: 2 }}
										>
											<Table size="small">
												<TableHead>
													<TableRow>
														<TableCell sx={{ fontWeight: 700 }}>Job Worker</TableCell>
														<TableCell
															align="right"
															sx={{ fontWeight: 700 }}
														>
															Bills / Pmts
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
													{ledger.workers.map((w) => (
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
																{w.bills_count} / {w.payments_count}
															</TableCell>
															<TableCell align="right">{fmtCurrency(w.total_billed)}</TableCell>
															<TableCell align="right">{fmtCurrency(w.advance_paid)}</TableCell>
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
													{ledger.workers.length === 0 && (
														<TableRow>
															<TableCell
																colSpan={6}
																align="center"
															>
																<Typography
																	variant="body2"
																	color="text.secondary"
																	sx={{ py: 3 }}
																>
																	No worker balances found in this period.
																</Typography>
															</TableCell>
														</TableRow>
													)}
												</TableBody>
											</Table>
										</TableContainer>

										<Box>
											<Typography sx={{ fontWeight: 700, fontSize: 15, mb: 1 }}>
												Chronological Account Statement ({ledger.entries.length} entries)
											</Typography>
											<TableContainer
												component={Paper}
												variant="outlined"
												sx={{ borderRadius: 2 }}
											>
												<Table size="small">
													<TableHead>
														<TableRow>
															<TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
															<TableCell sx={{ fontWeight: 700 }}>Ref #</TableCell>
															<TableCell sx={{ fontWeight: 700 }}>Worker</TableCell>
															<TableCell sx={{ fontWeight: 700 }}>Work Order</TableCell>
															<TableCell sx={{ fontWeight: 700 }}>Particulars</TableCell>
															<TableCell
																align="right"
																sx={{ fontWeight: 700 }}
															>
																Bill Payable (Cr)
															</TableCell>
															<TableCell
																align="right"
																sx={{ fontWeight: 700 }}
															>
																Paid (Dr)
															</TableCell>
															<TableCell
																align="right"
																sx={{ fontWeight: 700 }}
															>
																Running Balance
															</TableCell>
														</TableRow>
													</TableHead>
													<TableBody>
														{ledger.entries.map((e) => (
															<TableRow
																key={e.id}
																hover
															>
																<TableCell sx={{ whiteSpace: 'nowrap' }}>
																	{fmtDate(e.date)}
																</TableCell>
																<TableCell>
																	<b>{e.ref_number}</b>
																</TableCell>
																<TableCell>{e.worker_name}</TableCell>
																<TableCell>{e.order_number || '—'}</TableCell>
																<TableCell>
																	{e.description}
																	{e.payment_mode && (
																		<Typography
																			variant="caption"
																			color="text.secondary"
																			sx={{ display: 'block' }}
																		>
																			{e.payment_mode}
																			{e.payment_reference
																				? ` · Ref: ${e.payment_reference}`
																				: ''}
																		</Typography>
																	)}
																</TableCell>
																<TableCell align="right">
																	{e.credit > 0 ? fmtCurrency(e.credit) : '—'}
																</TableCell>
																<TableCell
																	align="right"
																	sx={{ color: 'success.main', fontWeight: 700 }}
																>
																	{e.debit > 0 ? fmtCurrency(e.debit) : '—'}
																</TableCell>
																<TableCell
																	align="right"
																	sx={{ fontWeight: 800 }}
																>
																	{fmtCurrency(e.running_balance)}
																</TableCell>
															</TableRow>
														))}
														{ledger.entries.length === 0 && (
															<TableRow>
																<TableCell
																	colSpan={8}
																	align="center"
																>
																	<Typography
																		variant="body2"
																		color="text.secondary"
																		sx={{ py: 3 }}
																	>
																		No ledger entries yet.
																	</Typography>
																</TableCell>
															</TableRow>
														)}
													</TableBody>
												</Table>
											</TableContainer>
										</Box>
									</>
								)
							)}
						</Stack>
					)}
				</Box>
			</Paper>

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
		</PageShell>
	);
}
