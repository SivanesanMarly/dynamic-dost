'use client';

import { useEffect, useState } from 'react';
import {
	Alert,
	Box,
	Button,
	Chip,
	CircularProgress,
	IconButton,
	LinearProgress,
	MenuItem,
	Paper,
	Stack,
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
import Link from '@fuse/core/Link';
import { enqueueSnackbar } from 'notistack';
import FormDialog from './FormDialog';
import { BillStatusChip } from './StatusChips';
import { fmtCurrency, fmtDate, fmtQty, isDateOverdue } from './format';
import {
	useAdminDirectPay,
	useCancelPayment,
	useOrderAccounts,
	useRaiseOrderPo,
	useRecordPayment,
	useSaveOrderPaymentTerms
} from '../../api/hooks/useJobWorkOperations';
import { useJobWorkers } from '../../api/hooks/useJobWork';
import { getErrorMessage } from '../../api/services/jobworkApi';
import type { PaymentTermInput } from '../../api/services/jobworkOperationsApi';
import type { JobWorkOrder, JobWorkPayment, JobWorkPaymentTerm, PaymentType } from '../../api/types';

const todayIso = () => new Date().toISOString().slice(0, 10);

interface TermDraft {
	id?: number;
	term_label: string;
	percentage: string;
	planned_amount: string;
	due_date: string;
	notes: string;
}

export function JobWorkOrderAccountsPanel({
	order,
	canManage,
	isAdmin = false,
	canRaisePo = false
}: {
	order: JobWorkOrder;
	canManage: boolean;
	isAdmin?: boolean;
	canRaisePo?: boolean;
}) {
	const { data: accounts, isLoading } = useOrderAccounts(order.id);
	const { data: workers = [] } = useJobWorkers();
	const saveTerms = useSaveOrderPaymentTerms();
	const recordPayment = useRecordPayment();
	const cancelPayment = useCancelPayment();
	const raiseOrderPo = useRaiseOrderPo();
	const adminDirectPay = useAdminDirectPay();

	const [termsOpen, setTermsOpen] = useState(false);
	const [termRows, setTermRows] = useState<TermDraft[]>([]);
	const [contractBasis, setContractBasis] = useState('');

	const [payOpen, setPayOpen] = useState(false);
	const [payType, setPayType] = useState<PaymentType>('advance');
	const [payTermId, setPayTermId] = useState<number | ''>('');
	const [payBillId, setPayBillId] = useState<number | ''>('');
	const [payWorkerId, setPayWorkerId] = useState<number | ''>('');
	const [payLabel, setPayLabel] = useState('');
	const [payDate, setPayDate] = useState(todayIso());
	const [payAmount, setPayAmount] = useState('');
	const [payTds, setPayTds] = useState('0');
	const [payMode, setPayMode] = useState('NEFT');
	const [payRef, setPayRef] = useState('');
	const [payRemarks, setPayRemarks] = useState('');

	// Raise PO modal state (Manager & Admin — standard PO approval flow)
	const [poOpen, setPoOpen] = useState(false);
	const [poWorkerId, setPoWorkerId] = useState<number | ''>('');
	const [poQty, setPoQty] = useState('');
	const [poRate, setPoRate] = useState('');
	const [poDueDate, setPoDueDate] = useState('');
	const [poRemarks, setPoRemarks] = useState('');

	// Admin Direct Pay modal state (Auto-generates & approves PO + records payment)
	const [directPayOpen, setDirectPayOpen] = useState(false);
	const [dpWorkerId, setDpWorkerId] = useState<number | ''>('');
	const [dpQty, setDpQty] = useState('');
	const [dpRate, setDpRate] = useState('');
	const [dpAmount, setDpAmount] = useState('');
	const [dpTds, setDpTds] = useState('0');
	const [dpDate, setDpDate] = useState(todayIso());
	const [dpMode, setDpMode] = useState('NEFT');
	const [dpRef, setDpRef] = useState('');
	const [dpRemarks, setDpRemarks] = useState('');

	const [cancelTarget, setCancelTarget] = useState<JobWorkPayment | null>(null);
	const [cancelReason, setCancelReason] = useState('');

	const summary = accounts?.summary;
	const payableBreakdown = accounts?.payable_breakdown ?? [];
	const purchaseOrders = accounts?.purchase_orders ?? [];
	const terms = accounts?.terms ?? [];
	const bills = accounts?.bills ?? [];
	const payments = accounts?.payments ?? [];
	const openBills = bills.filter((b) => b.status === 'approved' || b.status === 'partially_paid');

	// Infer default worker, qty & rate from order assignments, bills, or stage default rate
	const firstAssignedRow = payableBreakdown.find((r) => !r.is_estimated_stage);
	const defaultWorkerId =
		bills[0]?.worker ??
		firstAssignedRow?.worker_id ??
		order.stages.flatMap((s) => s.assignments ?? []).find((a) => a.status !== 'cancelled')?.worker ??
		'';
	const totalGoodQty = payableBreakdown.reduce((s, r) => s + Number(r.good_qty || 0), 0);
	const defaultPoQty = totalGoodQty > 0 ? totalGoodQty : Number(order.qty_for_job_work || 0);
	const defaultPoRate =
		Number(firstAssignedRow?.rate || 0) || Number(summary?.suggested_unit_rate || 0);

	const openRaisePoModal = () => {
		setPoWorkerId(defaultWorkerId);
		setPoQty(defaultPoQty > 0 ? String(defaultPoQty) : '');
		setPoRate(defaultPoRate > 0 ? String(defaultPoRate) : '');
		setPoDueDate(order.due_date || '');
		setPoRemarks('');
		setPoOpen(true);
	};

	const submitRaisePo = async () => {
		const qtyNum = Number(poQty || 0);
		const rateNum = Number(poRate || 0);
		if (qtyNum <= 0) {
			enqueueSnackbar('Enter a PO quantity greater than zero.', { variant: 'warning' });
			return;
		}
		if (rateNum < 0) {
			enqueueSnackbar('Rate cannot be negative.', { variant: 'warning' });
			return;
		}
		try {
			const res = await raiseOrderPo.mutateAsync({
				orderId: order.id,
				worker: poWorkerId ? Number(poWorkerId) : null,
				quantity: qtyNum,
				rate: rateNum,
				expected_delivery: poDueDate || null,
				remarks: poRemarks.trim()
			});
			const poNum = res.purchase_order?.order_number;
			enqueueSnackbar(
				poNum
					? `Draft PO ${poNum} raised for ${order.order_number} (sent for usual PO approval flow)`
					: `Draft PO raised for ${order.order_number}`,
				{ variant: 'success' }
			);
			setPoOpen(false);
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	const openDirectPayModal = () => {
		setDpWorkerId(defaultWorkerId);
		setDpQty(defaultPoQty > 0 ? String(defaultPoQty) : '');
		setDpRate(defaultPoRate > 0 ? String(defaultPoRate) : '');
		const suggested =
			Number(summary?.balance_payable || 0) ||
			Number(summary?.earned_net_payable || 0) ||
			Number(summary?.estimated_value || 0) ||
			Number((defaultPoQty * defaultPoRate).toFixed(2));
		setDpAmount(suggested > 0 ? String(Number(suggested.toFixed(2))) : '');
		setDpTds('0');
		setDpDate(todayIso());
		setDpMode('NEFT');
		setDpRef('');
		setDpRemarks('');
		setDirectPayOpen(true);
	};

	const submitDirectPay = async () => {
		const amtNum = Number(dpAmount || 0);
		if (amtNum <= 0) {
			enqueueSnackbar('Enter a payment amount greater than zero.', { variant: 'warning' });
			return;
		}
		try {
			const res = await adminDirectPay.mutateAsync({
				orderId: order.id,
				worker: dpWorkerId ? Number(dpWorkerId) : null,
				quantity: dpQty ? Number(dpQty) : null,
				rate: dpRate ? Number(dpRate) : null,
				amount: amtNum,
				tds_amount: Number(dpTds || 0),
				payment_date: dpDate || todayIso(),
				payment_mode: dpMode,
				payment_reference: dpRef.trim(),
				remarks: dpRemarks.trim()
			});
			const poNum = res.purchase_order?.order_number;
			enqueueSnackbar(
				poNum
					? `Paid ${fmtCurrency(amtNum)} · Auto-approved PO ${poNum} generated!`
					: `Direct payment of ${fmtCurrency(amtNum)} recorded!`,
				{ variant: 'success' }
			);
			setDirectPayOpen(false);
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	const openTermsModal = () => {
		const basis = summary?.contract_total || summary?.estimated_value || 0;
		setContractBasis(basis > 0 ? String(Number(basis.toFixed(2))) : '');
		if (terms.length > 0) {
			setTermRows(
				terms.map((t) => ({
					id: t.id,
					term_label: t.term_label,
					percentage: String(Number(t.percentage || 0)),
					planned_amount: String(Number(t.planned_amount || 0)),
					due_date: t.due_date || '',
					notes: t.notes || ''
				}))
			);
		} else {
			applyPreset(basis, [
				{ label: 'Term 1 - Advance', pct: 30 },
				{ label: 'Term 2 - Part Payment', pct: 40 },
				{ label: 'Term 3 - Final Balance', pct: 30 }
			]);
		}
		setTermsOpen(true);
	};

	const applyPreset = (basisVal: number, splits: { label: string; pct: number }[]) => {
		setTermRows(
			splits.map((s) => ({
				term_label: s.label,
				percentage: String(s.pct),
				planned_amount: basisVal > 0 ? String(Number(((basisVal * s.pct) / 100).toFixed(2))) : '0',
				due_date: '',
				notes: ''
			}))
		);
	};

	const handleBasisChange = (val: string) => {
		setContractBasis(val);
		const num = Number(val || 0);
		if (num > 0) {
			setTermRows((prev) =>
				prev.map((r) => ({
					...r,
					planned_amount: String(Number(((num * Number(r.percentage || 0)) / 100).toFixed(2)))
				}))
			);
		}
	};

	const submitTerms = async () => {
		const cleaned: PaymentTermInput[] = termRows
			.filter((r) => r.term_label.trim())
			.map((r) => ({
				id: r.id,
				term_label: r.term_label.trim(),
				percentage: Number(r.percentage || 0),
				planned_amount: Number(r.planned_amount || 0),
				due_date: r.due_date || null,
				worker: defaultWorkerId ? Number(defaultWorkerId) : null,
				notes: r.notes.trim()
			}));
		try {
			await saveTerms.mutateAsync({ orderId: order.id, terms: cleaned });
			enqueueSnackbar(`Saved ${cleaned.length} payment term(s) for ${order.order_number}`, { variant: 'success' });
			setTermsOpen(false);
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	const openPayModal = (presetTerm?: JobWorkPaymentTerm) => {
		const defaultBill = openBills.length === 1 ? openBills[0].id : '';
		setPayBillId(presetTerm && openBills.length === 0 ? '' : defaultBill);
		setPayType(defaultBill ? 'installment' : 'advance');
		setPayTermId(presetTerm?.id ?? '');
		setPayWorkerId(presetTerm?.worker ?? defaultWorkerId ?? '');
		const nextNum = payments.filter((p) => p.status === 'posted').length + 1;
		setPayLabel(presetTerm?.term_label ?? (defaultBill ? `Term ${nextNum} Payment` : `Term ${nextNum} Advance`));
		setPayDate(todayIso());
		const suggested = presetTerm ? Number(presetTerm.balance_amount || 0) : Number(summary?.balance_payable || 0);
		setPayAmount(suggested > 0 ? String(Number(suggested.toFixed(2))) : '');
		setPayTds('0');
		setPayMode('NEFT');
		setPayRef('');
		setPayRemarks('');
		setPayOpen(true);
	};

	useEffect(() => {
		if (!payOpen) return;
		if (payBillId) {
			const b = openBills.find((x) => x.id === Number(payBillId));
			if (b) {
				setPayWorkerId(b.worker);
				if (payType === 'advance') setPayType('installment');
			}
		}
	}, [payBillId, payOpen]);

	const submitPayment = async () => {
		const amt = Number(payAmount || 0);
		const tds = Number(payTds || 0);
		if (amt <= 0) {
			enqueueSnackbar('Enter a payment amount greater than zero.', { variant: 'warning' });
			return;
		}
		try {
			await recordPayment.mutateAsync({
				job_order: order.id,
				bill: payBillId ? Number(payBillId) : null,
				worker: payWorkerId ? Number(payWorkerId) : null,
				payment_term: payTermId ? Number(payTermId) : null,
				payment_type: payType,
				term_label: payLabel.trim(),
				payment_date: payDate || todayIso(),
				amount: amt,
				tds_amount: tds,
				payment_mode: payMode,
				payment_reference: payRef.trim(),
				remarks: payRemarks.trim()
			});
			enqueueSnackbar(`Payment of ${fmtCurrency(amt)} recorded on ${order.order_number}`, {
				variant: 'success'
			});
			setPayOpen(false);
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	const submitCancelPayment = async () => {
		if (!cancelTarget) return;
		try {
			await cancelPayment.mutateAsync({ id: cancelTarget.id, reason: cancelReason.trim() });
			enqueueSnackbar(`Cancelled ${cancelTarget.payment_number}`, { variant: 'success' });
			setCancelTarget(null);
			setCancelReason('');
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	const poStatusColor = (st: string): 'default' | 'info' | 'warning' | 'success' | 'error' => {
		if (st === 'approved' || st === 'completed') return 'success';
		if (st === 'ordered' || st === 'partially_received') return 'info';
		if (st === 'cancelled') return 'error';
		return 'warning';
	};

	return (
		<Paper
			variant="outlined"
			sx={{ p: 2.5, borderRadius: 3 }}
		>
			<Stack
				direction="row"
				justifyContent="space-between"
				alignItems="center"
				flexWrap="wrap"
				gap={1.5}
				sx={{ mb: 2 }}
			>
				<Box>
					<Typography
						variant="h6"
						sx={{ fontWeight: 700, fontSize: 16 }}
					>
						Work Order Accounts, PO & Payments
					</Typography>
					<Typography
						variant="caption"
						color="text.secondary"
					>
						Live payable calculation (Good Qty × Rate − Damaged/Missing Deductions). Managers can raise a
						standard PO; Admin can Direct Pay to auto-generate & approve the PO in one step.
					</Typography>
				</Box>
				<Stack
					direction="row"
					spacing={1}
					flexWrap="wrap"
					useFlexGap
				>
					<Button
						size="small"
						variant="outlined"
						color="inherit"
						component={Link}
						to={`/apps/jobwork/print/order-statement/${order.id}`}
						startIcon={<FuseSvgIcon size={15}>lucide:printer</FuseSvgIcon>}
						sx={{ textTransform: 'none', fontWeight: 600 }}
					>
						Print Order Bill
					</Button>
					{(canRaisePo || canManage) && order.status !== 'cancelled' && (
						<Button
							size="small"
							variant="outlined"
							color="primary"
							onClick={openRaisePoModal}
							startIcon={<FuseSvgIcon size={15}>lucide:file-plus-2</FuseSvgIcon>}
							sx={{ textTransform: 'none', fontWeight: 700 }}
						>
							Raise PO
						</Button>
					)}
					{isAdmin && order.status !== 'cancelled' && (
						<Button
							size="small"
							variant="contained"
							color="success"
							onClick={openDirectPayModal}
							startIcon={<FuseSvgIcon size={15}>lucide:zap</FuseSvgIcon>}
							sx={{ textTransform: 'none', fontWeight: 700 }}
						>
							Direct Pay (Auto PO)
						</Button>
					)}
					{canManage && order.status !== 'cancelled' && (
						<>
							<Button
								size="small"
								variant="outlined"
								onClick={openTermsModal}
								startIcon={<FuseSvgIcon size={15}>lucide:calendar-clock</FuseSvgIcon>}
								sx={{ textTransform: 'none', fontWeight: 600 }}
							>
								{terms.length > 0 ? 'Edit Terms' : 'Payment Terms'}
							</Button>
							<Button
								size="small"
								variant="outlined"
								color="success"
								onClick={() => openPayModal()}
								startIcon={<FuseSvgIcon size={15}>lucide:indian-rupee</FuseSvgIcon>}
								sx={{ textTransform: 'none', fontWeight: 600 }}
							>
								Record Advance / Term Pay
							</Button>
						</>
					)}
				</Stack>
			</Stack>

			{isLoading ? (
				<Box sx={{ py: 3, textAlign: 'center' }}>
					<CircularProgress size={24} />
				</Box>
			) : (
				<Stack spacing={2.5}>
					{/* 4 Accounts KPI Summary Boxes */}
					<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
						<Paper
							variant="outlined"
							sx={{ p: 1.5, borderRadius: 2 }}
						>
							<Typography
								variant="caption"
								color="text.secondary"
							>
								Total Payable (Contract / PO)
							</Typography>
							<Typography sx={{ fontWeight: 800, fontSize: 17 }}>
								{fmtCurrency(summary?.contract_total ?? 0)}
							</Typography>
							<Typography
								variant="caption"
								color="text.secondary"
							>
								{summary?.rate_basis_label ? `${summary.rate_basis_label} · ` : ''}Est:{' '}
								{fmtCurrency(summary?.estimated_value ?? 0)}
							</Typography>
						</Paper>
						<Paper
							variant="outlined"
							sx={{ p: 1.5, borderRadius: 2 }}
						>
							<Typography
								variant="caption"
								color="text.secondary"
							>
								Total Paid ({payments.filter((p) => p.status === 'posted').length} entries)
							</Typography>
							<Typography sx={{ fontWeight: 800, fontSize: 17, color: 'success.main' }}>
								{fmtCurrency(summary?.total_paid ?? 0)}
							</Typography>
							<Typography
								variant="caption"
								color="text.secondary"
							>
								POs: {fmtCurrency(summary?.po_total ?? 0)} · Billed:{' '}
								{fmtCurrency(summary?.total_billed_payable ?? 0)}
							</Typography>
						</Paper>
						<Paper
							variant="outlined"
							sx={{ p: 1.5, borderRadius: 2 }}
						>
							<Typography
								variant="caption"
								color="text.secondary"
							>
								Balance To Pay
							</Typography>
							<Typography
								sx={{
									fontWeight: 800,
									fontSize: 17,
									color: (summary?.balance_payable ?? 0) > 0 ? 'warning.main' : 'success.main'
								}}
							>
								{fmtCurrency(summary?.balance_payable ?? 0)}
							</Typography>
							<Typography
								variant="caption"
								color="text.secondary"
							>
								Dmg / Miss Deductions: {fmtCurrency(summary?.shortage_deductions ?? 0)}
							</Typography>
						</Paper>
						<Paper
							variant="outlined"
							sx={{ p: 1.5, borderRadius: 2 }}
						>
							<Typography
								variant="caption"
								color="text.secondary"
							>
								Payment Progress
							</Typography>
							<Typography sx={{ fontWeight: 800, fontSize: 17 }}>
								{(summary?.payment_progress_pct ?? 0).toFixed(0)}%
							</Typography>
							<LinearProgress
								variant="determinate"
								value={summary?.payment_progress_pct ?? 0}
								color={(summary?.payment_progress_pct ?? 0) >= 100 ? 'success' : 'primary'}
								sx={{ mt: 0.75, height: 6, borderRadius: 3 }}
							/>
						</Paper>
					</div>

					{/* Payable Breakdown — clearly answers "What is the payment to pay?" */}
					<Box>
						<Typography
							variant="subtitle2"
							sx={{ fontWeight: 700, mb: 1 }}
						>
							Payable Calculation Breakdown ({payableBreakdown.length} assignment
							{payableBreakdown.length === 1 ? '' : 's'})
						</Typography>
						{payableBreakdown.length === 0 ? (
							<Alert severity="info">
								No job worker assigned with a rate yet for the{' '}
								<b>
									{fmtQty(order.qty_for_job_work)} {order.uom_code}
								</b>{' '}
								job work quantity. Assign a job worker (with rate per {order.uom_code}) on the active
								stage above, OR click <b>Raise PO</b>{' '}
								{isAdmin ? (
									<>
										/ <b>Direct Pay (Auto PO)</b>
									</>
								) : null}{' '}
								to set the rate and generate the PO directly.
							</Alert>
						) : (
							<TableContainer
								component={Paper}
								variant="outlined"
								sx={{ borderRadius: 2 }}
							>
								<Table size="small">
									<TableHead>
										<TableRow>
											<TableCell sx={{ fontWeight: 700 }}>External Worker / Stage</TableCell>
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
												Good / Dmg / Miss
											</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Rate
											</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Est. Total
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
												Earned To Pay
											</TableCell>
										</TableRow>
									</TableHead>
									<TableBody>
										{payableBreakdown.map((row) => (
											<TableRow
												key={row.assignment_id}
												hover
											>
												<TableCell>
													<Stack
														direction="row"
														spacing={0.75}
														alignItems="center"
														flexWrap="wrap"
														useFlexGap
													>
														<b>{row.worker_name}</b>
														{row.is_estimated_stage ? (
															<Chip
																size="small"
																color="info"
																variant="outlined"
																label="Est. Default Rate"
																sx={{ height: 18, fontSize: 10.5 }}
															/>
														) : (
															<Typography
																component="span"
																variant="caption"
																color="text.secondary"
															>
																({row.worker_code})
															</Typography>
														)}
													</Stack>
													<Typography
														variant="caption"
														color="text.secondary"
														sx={{ display: 'block' }}
													>
														{row.stage_name}
														{row.job_type_name ? ` · ${row.job_type_name}` : ''}
														{row.worker_phone ? ` · Ph: ${row.worker_phone}` : ''}
													</Typography>
												</TableCell>
												<TableCell align="right">
													{fmtQty(row.assigned_qty)} {row.uom_code}
												</TableCell>
												<TableCell align="right">
													{row.is_estimated_stage ? (
														<Typography
															variant="caption"
															color="text.secondary"
														>
															Pending receipt
														</Typography>
													) : (
														<>
															<Typography
																component="span"
																sx={{ fontWeight: 700, color: 'success.main', fontSize: 13 }}
															>
																{fmtQty(row.good_qty)}
															</Typography>
															{(row.damaged_qty > 0 || row.missing_qty > 0) && (
																<Typography
																	variant="caption"
																	color="error.main"
																	sx={{ display: 'block' }}
																>
																	Dmg: {fmtQty(row.damaged_qty)} · Miss: {fmtQty(row.missing_qty)}
																</Typography>
															)}
														</>
													)}
												</TableCell>
												<TableCell align="right">
													{fmtCurrency(row.rate)} / {row.uom_code}
												</TableCell>
												<TableCell align="right">{fmtCurrency(row.estimated_amount)}</TableCell>
												<TableCell
													align="right"
													sx={{ color: row.deductions > 0 ? 'error.main' : 'text.secondary' }}
												>
													{row.deductions > 0 ? `-${fmtCurrency(row.deductions)}` : '—'}
												</TableCell>
												<TableCell
													align="right"
													sx={{ fontWeight: 800, color: 'primary.main' }}
												>
													{fmtCurrency(row.earned_net)}
												</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							</TableContainer>
						)}
					</Box>

					{/* Linked Purchase Orders (Raised by Manager or Auto-Generated by Admin Direct Pay) */}
					<Box>
						<Stack
							direction="row"
							justifyContent="space-between"
							alignItems="center"
							sx={{ mb: 1 }}
						>
							<Typography
								variant="subtitle2"
								sx={{ fontWeight: 700 }}
							>
								Purchase Orders (PO) Linked to This Order ({purchaseOrders.length})
							</Typography>
						</Stack>
						{purchaseOrders.length === 0 ? (
							<Alert severity="warning">
								No Purchase Order raised yet. Manager can click <b>Raise PO</b> for the standard
								approval flow{isAdmin ? ', or Admin can click Direct Pay (Auto PO) to pay & auto-approve a PO immediately.' : '.'}
							</Alert>
						) : (
							<TableContainer
								component={Paper}
								variant="outlined"
								sx={{ borderRadius: 2 }}
							>
								<Table size="small">
									<TableHead>
										<TableRow>
											<TableCell sx={{ fontWeight: 700 }}>PO Number</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>External Vendor / Worker</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Qty
											</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												PO Total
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
										{purchaseOrders.map((po) => (
											<TableRow
												key={po.id}
												hover
											>
												<TableCell>
													<b>{po.order_number}</b>
													{po.created_by_name && (
														<Typography
															variant="caption"
															color="text.secondary"
															sx={{ display: 'block' }}
														>
															By {po.created_by_name}
															{po.approved_by_name ? ` · Approved by ${po.approved_by_name}` : ''}
														</Typography>
													)}
												</TableCell>
												<TableCell>{fmtDate(po.order_date)}</TableCell>
												<TableCell>{po.supplier_name}</TableCell>
												<TableCell align="right">
													{fmtQty(po.total_qty)} {order.uom_code}
												</TableCell>
												<TableCell
													align="right"
													sx={{ fontWeight: 700 }}
												>
													{fmtCurrency(po.grand_total)}
												</TableCell>
												<TableCell>
													<Chip
														size="small"
														label={po.status_display}
														color={poStatusColor(po.status)}
													/>
												</TableCell>
												<TableCell align="right">
													<Stack
														direction="row"
														spacing={0.5}
														justifyContent="flex-end"
													>
														<Button
															size="small"
															variant="outlined"
															component={Link}
															to={`/apps/purchases/orders/${po.id}`}
															sx={{ textTransform: 'none', py: 0.2, fontSize: 12 }}
														>
															View PO
														</Button>
														<Button
															size="small"
															variant="outlined"
															color="inherit"
															component={Link}
															to={`/apps/purchases/orders/${po.id}/print`}
															startIcon={<FuseSvgIcon size={12}>lucide:printer</FuseSvgIcon>}
															sx={{ textTransform: 'none', py: 0.2, fontSize: 12 }}
														>
															Print
														</Button>
													</Stack>
												</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							</TableContainer>
						)}
					</Box>

					{/* Planned Multi-Term Payment Schedule */}
					{terms.length > 0 && (
						<Box>
							<Typography
								variant="subtitle2"
								sx={{ fontWeight: 700, mb: 1 }}
							>
								Planned Payment Terms ({terms.length})
							</Typography>
							<TableContainer
								component={Paper}
								variant="outlined"
								sx={{ borderRadius: 2 }}
							>
								<Table size="small">
									<TableHead>
										<TableRow>
											<TableCell sx={{ fontWeight: 700 }}>Term</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Split %
											</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Planned
											</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Paid
											</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Balance
											</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Due Date</TableCell>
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
										{terms.map((t) => {
											const overdue = t.status !== 'paid' && isDateOverdue(t.due_date);
											return (
												<TableRow
													key={t.id}
													hover
												>
													<TableCell>
														<b>{t.term_label}</b>
														{t.notes && (
															<Typography
																variant="caption"
																color="text.secondary"
																sx={{ display: 'block' }}
															>
																{t.notes}
															</Typography>
														)}
													</TableCell>
													<TableCell align="right">{Number(t.percentage || 0)}%</TableCell>
													<TableCell align="right">{fmtCurrency(t.planned_amount)}</TableCell>
													<TableCell
														align="right"
														sx={{ color: 'success.main', fontWeight: 700 }}
													>
														{fmtCurrency(t.paid_amount)}
													</TableCell>
													<TableCell
														align="right"
														sx={{ fontWeight: 700 }}
													>
														{fmtCurrency(t.balance_amount)}
													</TableCell>
													<TableCell
														sx={{
															color: overdue ? 'error.main' : 'inherit',
															fontWeight: overdue ? 700 : 400
														}}
													>
														{fmtDate(t.due_date)}
														{overdue ? ' !' : ''}
													</TableCell>
													<TableCell>
														<Chip
															size="small"
															label={t.status_display}
															color={
																t.status === 'paid'
																	? 'success'
																	: t.status === 'partial'
																		? 'warning'
																		: 'default'
															}
														/>
													</TableCell>
													<TableCell align="right">
														{canManage && t.status !== 'paid' && order.status !== 'cancelled' && (
															<Button
																size="small"
																variant="outlined"
																color="success"
																onClick={() => openPayModal(t)}
																sx={{ textTransform: 'none', py: 0.2, fontSize: 12 }}
															>
																Pay Term
															</Button>
														)}
													</TableCell>
												</TableRow>
											);
										})}
									</TableBody>
								</Table>
							</TableContainer>
						</Box>
					)}

					{/* Linked Bills Summary (if any) */}
					{bills.length > 0 && (
						<Box>
							<Typography
								variant="subtitle2"
								sx={{ fontWeight: 700, mb: 1 }}
							>
								Worker Bills Linked to This Order ({bills.length})
							</Typography>
							<Stack
								direction="row"
								spacing={1}
								flexWrap="wrap"
								useFlexGap
							>
								{bills.map((b) => (
									<Paper
										key={b.id}
										variant="outlined"
										sx={{
											px: 1.5,
											py: 1,
											borderRadius: 2,
											display: 'flex',
											alignItems: 'center',
											gap: 1.25
										}}
									>
										<Box>
											<Typography sx={{ fontWeight: 700, fontSize: 13 }}>
												{b.bill_number} · {b.worker_name}
											</Typography>
											<Typography
												variant="caption"
												color="text.secondary"
											>
												Payable {fmtCurrency(b.payable_amount)} · Paid {fmtCurrency(b.paid_amount)} ·
												Balance <b>{fmtCurrency(b.balance_amount)}</b>
											</Typography>
										</Box>
										<BillStatusChip status={b.status} />
										<Button
											size="small"
											variant="outlined"
											component={Link}
											to={`/apps/jobwork/print/bill/${b.id}`}
											startIcon={<FuseSvgIcon size={13}>lucide:printer</FuseSvgIcon>}
											sx={{ textTransform: 'none', py: 0.2, fontSize: 12 }}
										>
											Print Invoice
										</Button>
									</Paper>
								))}
							</Stack>
						</Box>
					)}

					{/* Payment Entries History */}
					<Box>
						<Typography
							variant="subtitle2"
							sx={{ fontWeight: 700, mb: 1 }}
						>
							Payment History ({payments.length})
						</Typography>
						{payments.length === 0 ? (
							<Alert severity="info">
								No payments recorded yet. Click <b>Set Payment Terms</b> to plan installments or{' '}
								<b>Record Payment / Advance</b> to log a payment release.
							</Alert>
						) : (
							<TableContainer
								component={Paper}
								variant="outlined"
								sx={{ borderRadius: 2 }}
							>
								<Table size="small">
									<TableHead>
										<TableRow>
											<TableCell sx={{ fontWeight: 700 }}>Payment #</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Term / Type</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Worker / Bill</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Mode & Ref</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												Paid / TDS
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
										{payments.map((p) => (
											<TableRow
												key={p.id}
												hover
												sx={{ opacity: p.status === 'cancelled' ? 0.6 : 1 }}
											>
												<TableCell>
													<b>{p.payment_number}</b>
												</TableCell>
												<TableCell sx={{ whiteSpace: 'nowrap' }}>{fmtDate(p.payment_date)}</TableCell>
												<TableCell>
													<b>{p.term_label || p.payment_type_display}</b>
													<Typography
														variant="caption"
														color="text.secondary"
														sx={{ display: 'block' }}
													>
														{p.payment_type_display}
													</Typography>
												</TableCell>
												<TableCell>
													{p.worker_name || 'In-House / Direct'}
													{p.bill_number && (
														<Typography
															variant="caption"
															color="primary.main"
															sx={{ display: 'block', fontWeight: 600 }}
														>
															Bill: {p.bill_number}
														</Typography>
													)}
												</TableCell>
												<TableCell>
													{p.payment_mode}
													{p.payment_reference && (
														<Typography
															variant="caption"
															color="text.secondary"
															sx={{ display: 'block' }}
														>
															Ref: {p.payment_reference}
														</Typography>
													)}
												</TableCell>
												<TableCell align="right">
													<Typography sx={{ fontWeight: 700, fontSize: 13 }}>
														{fmtCurrency(p.amount)}
													</Typography>
													{Number(p.tds_amount) > 0 && (
														<Typography
															variant="caption"
															color="text.secondary"
															sx={{ display: 'block' }}
														>
															+ TDS {fmtCurrency(p.tds_amount)}
														</Typography>
													)}
												</TableCell>
												<TableCell>
													<Chip
														size="small"
														label={p.status_display}
														color={p.status === 'posted' ? 'success' : 'error'}
														variant={p.status === 'cancelled' ? 'outlined' : 'filled'}
													/>
												</TableCell>
												<TableCell align="right">
													{canManage && p.status === 'posted' && (
														<Button
															size="small"
															color="error"
															onClick={() => setCancelTarget(p)}
															sx={{ textTransform: 'none', minWidth: 0, px: 1 }}
														>
															Cancel
														</Button>
													)}
												</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							</TableContainer>
						)}
					</Box>
				</Stack>
			)}

			{/* Modal 1: Set / Edit Multi-Term Payment Schedule */}
			<FormDialog
				open={termsOpen}
				onClose={() => setTermsOpen(false)}
				title={`Payment Terms Schedule — ${order.order_number}`}
				submitLabel="Save Payment Terms"
				saving={saveTerms.isPending}
				onSubmit={submitTerms}
				maxWidth="md"
			>
				<Stack spacing={2}>
					<Stack
						direction="row"
						spacing={1.5}
						alignItems="center"
						flexWrap="wrap"
						useFlexGap
					>
						<TextField
							size="small"
							type="number"
							label="Total Planned Value (₹)"
							value={contractBasis}
							onChange={(e) => handleBasisChange(e.target.value)}
							sx={{ width: 200 }}
						/>
						<Typography
							variant="caption"
							color="text.secondary"
							sx={{ fontWeight: 700 }}
						>
							Quick Templates:
						</Typography>
						<Button
							size="small"
							variant="outlined"
							onClick={() =>
								applyPreset(Number(contractBasis || 0), [
									{ label: 'Term 1 - 30% Advance', pct: 30 },
									{ label: 'Term 2 - 40% Mid Payment', pct: 40 },
									{ label: 'Term 3 - 30% Final Balance', pct: 30 }
								])
							}
							sx={{ textTransform: 'none', fontSize: 12 }}
						>
							30 / 40 / 30
						</Button>
						<Button
							size="small"
							variant="outlined"
							onClick={() =>
								applyPreset(Number(contractBasis || 0), [
									{ label: 'Term 1 - 50% Advance', pct: 50 },
									{ label: 'Term 2 - 50% Final Balance', pct: 50 }
								])
							}
							sx={{ textTransform: 'none', fontSize: 12 }}
						>
							50 / 50
						</Button>
						<Button
							size="small"
							variant="outlined"
							onClick={() =>
								applyPreset(Number(contractBasis || 0), [
									{ label: 'Term 1 - 25% Advance', pct: 25 },
									{ label: 'Term 2 - 25% Stage 2', pct: 25 },
									{ label: 'Term 3 - 25% Delivery', pct: 25 },
									{ label: 'Term 4 - 25% Final QC', pct: 25 }
								])
							}
							sx={{ textTransform: 'none', fontSize: 12 }}
						>
							25 × 4 Terms
						</Button>
					</Stack>

					<Stack spacing={1.25}>
						{termRows.map((row, idx) => (
							<Paper
								key={idx}
								variant="outlined"
								sx={{ p: 1.25, borderRadius: 2 }}
							>
								<div className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-center">
									<TextField
										className="sm:col-span-4"
										size="small"
										label="Term Label"
										value={row.term_label}
										onChange={(e) =>
											setTermRows((prev) =>
												prev.map((r, i) => (i === idx ? { ...r, term_label: e.target.value } : r))
											)
										}
									/>
									<TextField
										className="sm:col-span-2"
										size="small"
										type="number"
										label="%"
										value={row.percentage}
										onChange={(e) => {
											const pct = e.target.value;
											const basis = Number(contractBasis || 0);
											setTermRows((prev) =>
												prev.map((r, i) =>
													i === idx
														? {
																...r,
																percentage: pct,
																planned_amount:
																	basis > 0
																		? String(Number(((basis * Number(pct || 0)) / 100).toFixed(2)))
																		: r.planned_amount
															}
														: r
												)
											);
										}}
									/>
									<TextField
										className="sm:col-span-3"
										size="small"
										type="number"
										label="Planned Amt (₹)"
										value={row.planned_amount}
										onChange={(e) =>
											setTermRows((prev) =>
												prev.map((r, i) =>
													i === idx ? { ...r, planned_amount: e.target.value } : r
												)
											)
										}
									/>
									<TextField
										className="sm:col-span-2"
										size="small"
										type="date"
										label="Due Date"
										value={row.due_date}
										onChange={(e) =>
											setTermRows((prev) =>
												prev.map((r, i) => (i === idx ? { ...r, due_date: e.target.value } : r))
											)
										}
										slotProps={{ inputLabel: { shrink: true } }}
									/>
									<Box className="sm:col-span-1 flex justify-end">
										<IconButton
											size="small"
											color="error"
											onClick={() => setTermRows((prev) => prev.filter((_, i) => i !== idx))}
										>
											<FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
										</IconButton>
									</Box>
								</div>
							</Paper>
						))}
					</Stack>

					<Button
						size="small"
						variant="outlined"
						onClick={() =>
							setTermRows((prev) => [
								...prev,
								{
									term_label: `Term ${prev.length + 1}`,
									percentage: '0',
									planned_amount: '0',
									due_date: '',
									notes: ''
								}
							])
						}
						startIcon={<FuseSvgIcon size={15}>lucide:plus</FuseSvgIcon>}
						sx={{ alignSelf: 'flex-start', textTransform: 'none' }}
					>
						Add Term Row
					</Button>
				</Stack>
			</FormDialog>

			{/* Modal 2: Record Payment / Advance / Term Installment */}
			<FormDialog
				open={payOpen}
				onClose={() => setPayOpen(false)}
				title={`Record Payment — ${order.order_number}`}
				submitLabel="Save Payment"
				saving={recordPayment.isPending}
				onSubmit={submitPayment}
				maxWidth="sm"
			>
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<TextField
						select
						size="small"
						label="Payment Type"
						value={payType}
						onChange={(e) => setPayType(e.target.value as PaymentType)}
					>
						<MenuItem value="advance">Advance Payment (Before Bill)</MenuItem>
						<MenuItem value="installment">Term / Part Payment</MenuItem>
						<MenuItem value="final">Final Settlement</MenuItem>
					</TextField>

					<TextField
						select
						size="small"
						label="Link to Approved Bill (optional)"
						value={payBillId}
						onChange={(e) => setPayBillId(e.target.value ? Number(e.target.value) : '')}
					>
						<MenuItem value="">None — Record directly on Work Order</MenuItem>
						{openBills.map((b) => (
							<MenuItem
								key={b.id}
								value={b.id}
							>
								{b.bill_number} · Bal {fmtCurrency(b.balance_amount)}
							</MenuItem>
						))}
					</TextField>

					<TextField
						select
						size="small"
						label="External Warehouse (Job Worker) (optional)"
						value={payWorkerId}
						onChange={(e) => setPayWorkerId(e.target.value ? Number(e.target.value) : '')}
					>
						<MenuItem value="">None / In-House</MenuItem>
						{workers.map((w) => (
							<MenuItem
								key={w.id}
								value={w.id}
							>
								{w.name} ({w.worker_code})
							</MenuItem>
						))}
					</TextField>

					{terms.length > 0 && (
						<TextField
							select
							size="small"
							label="Payment Term Milestone"
							value={payTermId}
							onChange={(e) => {
								const tid = e.target.value ? Number(e.target.value) : '';
								setPayTermId(tid);
								const found = terms.find((t) => t.id === tid);
								if (found) {
									setPayLabel(found.term_label);
									if (Number(found.balance_amount) > 0) {
										setPayAmount(String(Number(Number(found.balance_amount).toFixed(2))));
									}
								}
							}}
						>
							<MenuItem value="">Unlinked / Ad-hoc</MenuItem>
							{terms.map((t) => (
								<MenuItem
									key={t.id}
									value={t.id}
								>
									{t.term_label} (Bal {fmtCurrency(t.balance_amount)})
								</MenuItem>
							))}
						</TextField>
					)}

					<TextField
						size="small"
						label="Term Label"
						value={payLabel}
						onChange={(e) => setPayLabel(e.target.value)}
						placeholder="e.g. Term 1 - 30% Advance"
					/>
					<TextField
						size="small"
						type="date"
						label="Payment Date"
						value={payDate}
						onChange={(e) => setPayDate(e.target.value)}
						slotProps={{ inputLabel: { shrink: true } }}
					/>
					<TextField
						size="small"
						type="number"
						label="Amount Paid (₹) *"
						value={payAmount}
						onChange={(e) => setPayAmount(e.target.value)}
						slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
					/>
					<TextField
						size="small"
						type="number"
						label="TDS Deducted (₹)"
						value={payTds}
						onChange={(e) => setPayTds(e.target.value)}
						slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
					/>
					<TextField
						select
						size="small"
						label="Payment Mode"
						value={payMode}
						onChange={(e) => setPayMode(e.target.value)}
					>
						{['NEFT', 'RTGS', 'IMPS', 'UPI', 'Bank Transfer', 'Cheque', 'Cash'].map((m) => (
							<MenuItem
								key={m}
								value={m}
							>
								{m}
							</MenuItem>
						))}
					</TextField>
					<TextField
						size="small"
						label="UTR / Cheque / Ref No."
						value={payRef}
						onChange={(e) => setPayRef(e.target.value)}
					/>
				</div>
				<TextField
					size="small"
					label="Remarks (optional)"
					value={payRemarks}
					onChange={(e) => setPayRemarks(e.target.value)}
				/>
			</FormDialog>

			{/* Modal 3: Cancel Payment */}
			<FormDialog
				open={!!cancelTarget}
				onClose={() => setCancelTarget(null)}
				title={`Cancel Payment — ${cancelTarget?.payment_number ?? ''}`}
				submitLabel="Cancel Payment"
				saving={cancelPayment.isPending}
				onSubmit={submitCancelPayment}
				maxWidth="xs"
			>
				<Typography
					variant="body2"
					color="text.secondary"
				>
					Cancelling this payment ({fmtCurrency(cancelTarget?.amount ?? 0)}) will automatically restore the
					balance on any linked Worker Bill and Payment Term.
				</Typography>
				<TextField
					size="small"
					label="Reason"
					value={cancelReason}
					onChange={(e) => setCancelReason(e.target.value)}
				/>
			</FormDialog>

			{/* Modal 4: Raise PO (Manager / Admin — standard PO approval flow) */}
			<FormDialog
				open={poOpen}
				onClose={() => setPoOpen(false)}
				title={`Raise Purchase Order — ${order.order_number}`}
				submitLabel="Raise Draft PO"
				saving={raiseOrderPo.isPending}
				onSubmit={submitRaisePo}
				maxWidth="sm"
			>
				<Alert severity="info">
					Creates a standard <b>Draft Purchase Order</b> in Purchases linked to <b>{order.order_number}</b>{' '}
					({order.product_name}) for Admin approval & payment via the usual PO workflow.
				</Alert>
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<TextField
						select
						size="small"
						label="External Warehouse (Job Worker)"
						value={poWorkerId}
						onChange={(e) => setPoWorkerId(e.target.value ? Number(e.target.value) : '')}
					>
						<MenuItem value="">
							{order.warehouse_name ? `External Warehouse (${order.warehouse_name})` : 'Auto-detect'}
						</MenuItem>
						{workers.map((w) => (
							<MenuItem
								key={w.id}
								value={w.id}
							>
								{w.name} ({w.worker_code})
							</MenuItem>
						))}
					</TextField>
					<TextField
						size="small"
						type="date"
						label="Expected Delivery Date"
						value={poDueDate}
						onChange={(e) => setPoDueDate(e.target.value)}
						slotProps={{ inputLabel: { shrink: true } }}
					/>
					<TextField
						size="small"
						type="number"
						label={`Quantity (${order.uom_code}) *`}
						value={poQty}
						onChange={(e) => setPoQty(e.target.value)}
						slotProps={{ htmlInput: { min: 0, step: 'any' } }}
					/>
					<TextField
						size="small"
						type="number"
						label={`Job Work Rate (₹ / ${order.uom_code})`}
						value={poRate}
						onChange={(e) => setPoRate(e.target.value)}
						slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
					/>
				</div>
				<Paper
					variant="outlined"
					sx={{ p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}
				>
					<Stack
						direction="row"
						justifyContent="space-between"
						alignItems="center"
					>
						<Typography
							variant="body2"
							color="text.secondary"
						>
							Calculated PO Value ({fmtQty(Number(poQty || 0))} {order.uom_code} × ₹
							{Number(poRate || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })})
						</Typography>
						<Typography sx={{ fontWeight: 800, fontSize: 16, color: 'primary.main' }}>
							{fmtCurrency(Number(poQty || 0) * Number(poRate || 0))}
						</Typography>
					</Stack>
				</Paper>
				<TextField
					size="small"
					label="Remarks (optional)"
					value={poRemarks}
					onChange={(e) => setPoRemarks(e.target.value)}
					placeholder="e.g. Stitching & cutting charges for external warehouse"
				/>
			</FormDialog>

			{/* Modal 5: Admin Direct Pay (Auto-generates & approves PO + records payment) */}
			<FormDialog
				open={directPayOpen}
				onClose={() => setDirectPayOpen(false)}
				title={`Admin Direct Pay (Auto PO) — ${order.order_number}`}
				submitLabel="Pay Now & Auto-Generate PO"
				saving={adminDirectPay.isPending}
				onSubmit={submitDirectPay}
				maxWidth="sm"
			>
				<Alert severity="success">
					<b>One-Step Admin Payment:</b> Automatically generates &amp; approves a Purchase Order (or
					approves an existing Draft PO on this order) and immediately posts the payment to the ledger.
				</Alert>
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<TextField
						select
						size="small"
						label="External Warehouse (Job Worker)"
						value={dpWorkerId}
						onChange={(e) => setDpWorkerId(e.target.value ? Number(e.target.value) : '')}
					>
						<MenuItem value="">
							{order.warehouse_name ? `External Warehouse (${order.warehouse_name})` : 'Auto-detect'}
						</MenuItem>
						{workers.map((w) => (
							<MenuItem
								key={w.id}
								value={w.id}
							>
								{w.name} ({w.worker_code})
							</MenuItem>
						))}
					</TextField>
					<TextField
						size="small"
						type="date"
						label="Payment Date"
						value={dpDate}
						onChange={(e) => setDpDate(e.target.value)}
						slotProps={{ inputLabel: { shrink: true } }}
					/>
					<TextField
						size="small"
						type="number"
						label={`PO Qty (${order.uom_code})`}
						value={dpQty}
						onChange={(e) => {
							const q = e.target.value;
							setDpQty(q);
							if (Number(dpRate || 0) > 0 && Number(q || 0) > 0) {
								setDpAmount(String(Number((Number(q) * Number(dpRate)).toFixed(2))));
							}
						}}
						slotProps={{ htmlInput: { min: 0, step: 'any' } }}
					/>
					<TextField
						size="small"
						type="number"
						label={`Rate (₹ / ${order.uom_code})`}
						value={dpRate}
						onChange={(e) => {
							const r = e.target.value;
							setDpRate(r);
							if (Number(dpQty || 0) > 0 && Number(r || 0) > 0) {
								setDpAmount(String(Number((Number(dpQty) * Number(r)).toFixed(2))));
							}
						}}
						slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
					/>
					<TextField
						size="small"
						type="number"
						label="Amount To Pay Now (₹) *"
						value={dpAmount}
						onChange={(e) => setDpAmount(e.target.value)}
						slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
					/>
					<TextField
						size="small"
						type="number"
						label="TDS Deducted (₹)"
						value={dpTds}
						onChange={(e) => setDpTds(e.target.value)}
						slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
					/>
					<TextField
						select
						size="small"
						label="Payment Mode"
						value={dpMode}
						onChange={(e) => setDpMode(e.target.value)}
					>
						{['NEFT', 'RTGS', 'IMPS', 'UPI', 'Bank Transfer', 'Cheque', 'Cash'].map((m) => (
							<MenuItem
								key={m}
								value={m}
							>
								{m}
							</MenuItem>
						))}
					</TextField>
					<TextField
						size="small"
						label="UTR / Cheque / Ref No."
						value={dpRef}
						onChange={(e) => setDpRef(e.target.value)}
					/>
				</div>
				<TextField
					size="small"
					label="Remarks (optional)"
					value={dpRemarks}
					onChange={(e) => setDpRemarks(e.target.value)}
				/>
			</FormDialog>
		</Paper>
	);
}

export default JobWorkOrderAccountsPanel;
