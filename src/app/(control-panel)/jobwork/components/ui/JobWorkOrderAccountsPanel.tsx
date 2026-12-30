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
import { fmtCurrency, fmtDate, isDateOverdue } from './format';
import {
	useCancelPayment,
	useOrderAccounts,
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
	canManage
}: {
	order: JobWorkOrder;
	canManage: boolean;
}) {
	const { data: accounts, isLoading } = useOrderAccounts(order.id);
	const { data: workers = [] } = useJobWorkers();
	const saveTerms = useSaveOrderPaymentTerms();
	const recordPayment = useRecordPayment();
	const cancelPayment = useCancelPayment();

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

	const [cancelTarget, setCancelTarget] = useState<JobWorkPayment | null>(null);
	const [cancelReason, setCancelReason] = useState('');

	const summary = accounts?.summary;
	const terms = accounts?.terms ?? [];
	const bills = accounts?.bills ?? [];
	const payments = accounts?.payments ?? [];
	const openBills = bills.filter((b) => b.status === 'approved' || b.status === 'partially_paid');

	// Infer default worker from order assignments or bills
	const defaultWorkerId =
		bills[0]?.worker ??
		order.stages.flatMap((s) => s.assignments ?? []).find((a) => a.status !== 'cancelled')?.worker ??
		'';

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
						Work Order Accounts & Multi-Term Payments
					</Typography>
					<Typography
						variant="caption"
						color="text.secondary"
					>
						Plan multi-term installments (e.g. 30% Advance / 40% Mid / 30% Final), record advances or part
						payments, and track live balance due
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
					{canManage && order.status !== 'cancelled' && (
						<>
							<Button
								size="small"
								variant="outlined"
								onClick={openTermsModal}
								startIcon={<FuseSvgIcon size={15}>lucide:calendar-clock</FuseSvgIcon>}
								sx={{ textTransform: 'none', fontWeight: 600 }}
							>
								{terms.length > 0 ? 'Edit Payment Terms' : 'Set Payment Terms'}
							</Button>
							<Button
								size="small"
								variant="contained"
								color="success"
								onClick={() => openPayModal()}
								startIcon={<FuseSvgIcon size={15}>lucide:indian-rupee</FuseSvgIcon>}
								sx={{ textTransform: 'none', fontWeight: 700 }}
							>
								Record Payment / Advance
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
								Order Value / Billed
							</Typography>
							<Typography sx={{ fontWeight: 800, fontSize: 17 }}>
								{fmtCurrency(summary?.contract_total ?? 0)}
							</Typography>
							<Typography
								variant="caption"
								color="text.secondary"
							>
								Billed: {fmtCurrency(summary?.total_billed_payable ?? 0)}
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
								Adv: {fmtCurrency(summary?.advance_paid ?? 0)} · Bills:{' '}
								{fmtCurrency(summary?.bill_installments_paid ?? 0)}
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
								Balance Payable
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
								Shortages: {fmtCurrency(summary?.shortage_deductions ?? 0)}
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
						label="Job Worker (optional)"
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
		</Paper>
	);
}

export default JobWorkOrderAccountsPanel;
