'use client';

import { Fragment, useMemo, useRef, useState } from 'react';
import {
	Box,
	Button,
	Chip,
	Collapse,
	IconButton,
	Paper,
	Stack,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	ToggleButton,
	ToggleButtonGroup,
	Tooltip,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import { useReactToPrint } from 'react-to-print';
import { useCompany } from '@/app/(control-panel)/companies/api/hooks/useCompany';
import { convertToRupeesWords } from '@/utils/number_to_rupees';
import { JobWorkModeChip } from './StatusChips';
import { fmtCurrency, fmtDate } from './format';
import type { JobWorkLedgerResponse, JobWorkLedgerWorkOrderGroup } from '../../api/types';

interface Props {
	ledger: JobWorkLedgerResponse;
	workerLabel?: string;
	dateFrom?: string;
	dateTo?: string;
}

/**
 * Work-Order-Wise Account Statement with click-to-expand division breakdown
 * AND built-in Print / Save PDF support (per Work Order or Full Statement).
 */
export function WorkOrderStatementSection({ ledger, workerLabel, dateFrom, dateTo }: Props) {
	const [viewMode, setViewMode] = useState<'workorder' | 'flat'>('workorder');
	const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});
	const [printGroup, setPrintGroup] = useState<JobWorkLedgerWorkOrderGroup | null>(null);

	const companyId = typeof window !== 'undefined' ? localStorage.getItem('company_id') : null;
	const { data: company } = useCompany(companyId);

	const fullPrintRef = useRef<HTMLDivElement>(null);
	const groupPrintRef = useRef<HTMLDivElement>(null);

	const handlePrintFull = useReactToPrint({
		contentRef: fullPrintRef,
		documentTitle: `JobWork-Account-Statement${workerLabel ? `-${workerLabel}` : ''}`
	});

	const handlePrintGroup = useReactToPrint({
		contentRef: groupPrintRef,
		documentTitle: printGroup ? `WorkOrder-Account-Bill-${printGroup.order_number}` : 'WorkOrder-Account-Bill'
	});

	// Use backend-grouped `work_orders` if present, otherwise derive Work-Order-wise grouping client-side
	const groups: JobWorkLedgerWorkOrderGroup[] = useMemo(() => {
		if (ledger.work_orders && ledger.work_orders.length > 0) {
			return ledger.work_orders;
		}
		const map = new Map<string, JobWorkLedgerWorkOrderGroup>();
		for (const e of ledger.entries) {
			const orderNum = e.order_number || 'General / Unlinked';
			const key = e.order_id != null ? String(e.order_id) : orderNum;
			if (!map.has(key)) {
				map.set(key, {
					order_id: e.order_id ?? null,
					order_number: orderNum,
					job_work_mode: e.job_work_mode ?? '',
					product_name: e.product_name ?? '',
					customer_name: '',
					order_date: null,
					due_date: null,
					order_status: '',
					order_status_display: '',
					workers: [],
					total_billed: 0,
					total_paid: 0,
					advance_paid: 0,
					balance_payable: 0,
					bills_count: 0,
					payments_count: 0,
					entries_count: 0,
					entries: []
				});
			}
			const g = map.get(key)!;
			if (e.worker_name && !g.workers.includes(e.worker_name)) {
				g.workers.push(e.worker_name);
			}
			g.total_billed = Number((g.total_billed + e.credit).toFixed(2));
			g.total_paid = Number((g.total_paid + e.debit).toFixed(2));
			if (e.entry_type === 'bill') g.bills_count += 1;
			else {
				g.payments_count += 1;
				if (!e.bill_id && e.description.toLowerCase().includes('advance')) {
					g.advance_paid = Number((g.advance_paid + e.debit).toFixed(2));
				}
			}
			const prevRun = g.entries.length ? (g.entries[g.entries.length - 1].order_running_balance ?? 0) : 0;
			const nextRun = Number((prevRun + e.credit - e.debit).toFixed(2));
			g.entries.push({ ...e, order_running_balance: nextRun });
			g.entries_count = g.entries.length;
			g.balance_payable = Number((g.total_billed - g.total_paid).toFixed(2));
		}
		return Array.from(map.values());
	}, [ledger.work_orders, ledger.entries]);

	const groupKey = (g: JobWorkLedgerWorkOrderGroup, idx: number) =>
		g.order_id != null ? `wo-${g.order_id}` : `wo-${g.order_number}-${idx}`;

	const toggleRow = (key: string) => {
		setExpandedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
	};

	const allExpanded = groups.length > 0 && groups.every((g, idx) => !!expandedKeys[groupKey(g, idx)]);

	const toggleAll = () => {
		if (allExpanded) {
			setExpandedKeys({});
		} else {
			const next: Record<string, boolean> = {};
			groups.forEach((g, idx) => {
				next[groupKey(g, idx)] = true;
			});
			setExpandedKeys(next);
		}
	};

	const triggerDirectGroupPrint = (g: JobWorkLedgerWorkOrderGroup) => {
		setPrintGroup(g);
		setTimeout(() => {
			handlePrintGroup();
		}, 60);
	};

	const addr = company?.billing_address;

	return (
		<Box>
			<Stack
				direction="row"
				justifyContent="space-between"
				alignItems="center"
				flexWrap="wrap"
				gap={1.5}
				sx={{ mb: 1.25 }}
			>
				<Box>
					<Typography sx={{ fontWeight: 700, fontSize: 15.5 }}>
						{viewMode === 'workorder'
							? `Work Order-Wise Account Statement (${groups.length} work order${groups.length === 1 ? '' : 's'} · ${ledger.entries.length} entries)`
							: `Chronological Account Statement (${ledger.entries.length} entries)`}
					</Typography>
					<Typography
						variant="caption"
						color="text.secondary"
					>
						{viewMode === 'workorder'
							? 'Click any Work Order row to expand its bill & multi-term payment division, or click Print Bill for an A4 invoice statement'
							: 'Complete chronological debit/credit statement across all work orders'}
					</Typography>
				</Box>

				<Stack
					direction="row"
					spacing={1}
					alignItems="center"
					flexWrap="wrap"
					useFlexGap
				>
					<ToggleButtonGroup
						size="small"
						exclusive
						value={viewMode}
						onChange={(_, v) => v && setViewMode(v)}
					>
						<ToggleButton
							value="workorder"
							sx={{ textTransform: 'none', px: 1.25, py: 0.4, fontSize: 12, fontWeight: 700 }}
						>
							Work Order-Wise
						</ToggleButton>
						<ToggleButton
							value="flat"
							sx={{ textTransform: 'none', px: 1.25, py: 0.4, fontSize: 12, fontWeight: 700 }}
						>
							Flat Chronological
						</ToggleButton>
					</ToggleButtonGroup>

					{viewMode === 'workorder' && groups.length > 0 && (
						<Button
							size="small"
							variant="outlined"
							color="inherit"
							onClick={toggleAll}
							sx={{ textTransform: 'none', fontSize: 12 }}
						>
							{allExpanded ? 'Collapse All' : 'Expand All'}
						</Button>
					)}

					{ledger.entries.length > 0 && (
						<Button
							size="small"
							variant="contained"
							color="primary"
							onClick={() => handlePrintFull()}
							startIcon={<FuseSvgIcon size={14}>lucide:printer</FuseSvgIcon>}
							sx={{ textTransform: 'none', fontWeight: 700, fontSize: 12 }}
						>
							Print Statement Bill
						</Button>
					)}
				</Stack>
			</Stack>

			{/* VIEW 1: WORK ORDER-WISE WITH CLICK-TO-EXPAND DIVISION */}
			{viewMode === 'workorder' && (
				<TableContainer
					component={Paper}
					variant="outlined"
					sx={{ borderRadius: 2 }}
				>
					<Table size="small">
						<TableHead>
							<TableRow sx={{ bgcolor: 'action.hover' }}>
								<TableCell sx={{ width: 38 }} />
								<TableCell sx={{ fontWeight: 700 }}>Work Order</TableCell>
								<TableCell sx={{ fontWeight: 700 }}>Worker(s)</TableCell>
								<TableCell
									align="center"
									sx={{ fontWeight: 700 }}
								>
									Division
								</TableCell>
								<TableCell
									align="right"
									sx={{ fontWeight: 700 }}
								>
									Total Billed (Cr)
								</TableCell>
								<TableCell
									align="right"
									sx={{ fontWeight: 700 }}
								>
									Total Paid (Dr)
								</TableCell>
								<TableCell
									align="right"
									sx={{ fontWeight: 700 }}
								>
									Balance Payable
								</TableCell>
								<TableCell
									align="right"
									sx={{ fontWeight: 700 }}
								>
									Bill / Print
								</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{groups.map((g, idx) => {
								const key = groupKey(g, idx);
								const open = !!expandedKeys[key];
								return (
									<Fragment key={key}>
										<TableRow
											hover
											onClick={() => toggleRow(key)}
											sx={{
												cursor: 'pointer',
												bgcolor: open ? 'rgba(37, 99, 235, 0.04)' : undefined
											}}
										>
											<TableCell sx={{ pr: 0 }}>
												<IconButton
													size="small"
													onClick={(ev) => {
														ev.stopPropagation();
														toggleRow(key);
													}}
												>
													<FuseSvgIcon size={16}>
														{open ? 'lucide:chevron-down' : 'lucide:chevron-right'}
													</FuseSvgIcon>
												</IconButton>
											</TableCell>
											<TableCell>
												<Stack
													direction="row"
													spacing={0.75}
													alignItems="center"
													flexWrap="wrap"
													useFlexGap
												>
													<Typography sx={{ fontWeight: 800, fontSize: 13.5 }}>
														{g.order_number}
													</Typography>
													{g.job_work_mode && <JobWorkModeChip mode={g.job_work_mode} />}
												</Stack>
												{(g.product_name || g.customer_name) && (
													<Typography
														variant="caption"
														color="text.secondary"
														sx={{ display: 'block' }}
													>
														{[g.product_name, g.customer_name].filter(Boolean).join(' · ')}
													</Typography>
												)}
											</TableCell>
											<TableCell>
												<Typography variant="body2">
													{g.workers.length ? g.workers.join(', ') : '—'}
												</Typography>
											</TableCell>
											<TableCell align="center">
												<Chip
													size="small"
													color={open ? 'primary' : 'default'}
													variant={open ? 'filled' : 'outlined'}
													label={`${g.entries_count} item${g.entries_count === 1 ? '' : 's'} (${g.bills_count}B / ${g.payments_count}P)`}
													sx={{ fontWeight: 600, fontSize: 11 }}
												/>
											</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700 }}
											>
												{fmtCurrency(g.total_billed)}
											</TableCell>
											<TableCell
												align="right"
												sx={{ fontWeight: 700, color: 'success.main' }}
											>
												{fmtCurrency(g.total_paid)}
												{g.advance_paid > 0 && (
													<Typography
														variant="caption"
														color="text.secondary"
														sx={{ display: 'block' }}
													>
														Adv: {fmtCurrency(g.advance_paid)}
													</Typography>
												)}
											</TableCell>
											<TableCell
												align="right"
												sx={{
													fontWeight: 800,
													color: g.balance_payable > 0 ? 'warning.main' : 'success.main'
												}}
											>
												{fmtCurrency(g.balance_payable)}
											</TableCell>
											<TableCell
												align="right"
												onClick={(ev) => ev.stopPropagation()}
											>
												<Stack
													direction="row"
													spacing={0.5}
													justifyContent="flex-end"
												>
													{g.order_id ? (
														<Tooltip title="Open full printable Work Order Account Bill">
															<Button
																size="small"
																variant="outlined"
																color="primary"
																component={Link}
																to={`/apps/jobwork/print/order-statement/${g.order_id}`}
																startIcon={
																	<FuseSvgIcon size={13}>lucide:printer</FuseSvgIcon>
																}
																sx={{ textTransform: 'none', py: 0.2, fontSize: 11.5 }}
															>
																Print Bill
															</Button>
														</Tooltip>
													) : (
														<Button
															size="small"
															variant="outlined"
															color="primary"
															onClick={() => triggerDirectGroupPrint(g)}
															startIcon={<FuseSvgIcon size={13}>lucide:printer</FuseSvgIcon>}
															sx={{ textTransform: 'none', py: 0.2, fontSize: 11.5 }}
														>
															Print Bill
														</Button>
													)}
												</Stack>
											</TableCell>
										</TableRow>

										{/* COLLAPSIBLE DIVISION BREAKDOWN */}
										<TableRow>
											<TableCell
												colSpan={8}
												sx={{ p: 0, borderBottom: open ? undefined : 'none' }}
											>
												<Collapse
													in={open}
													timeout="auto"
													unmountOnExit
												>
													<Box
														sx={{
															p: 2,
															bgcolor: 'background.default',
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
															sx={{ mb: 1 }}
														>
															<Typography
																variant="subtitle2"
																sx={{ fontWeight: 700, fontSize: 13 }}
															>
																Division Breakdown — {g.order_number} ({g.entries.length}{' '}
																entries)
															</Typography>
															<Stack
																direction="row"
																spacing={1}
															>
																{g.order_id && (
																	<Button
																		size="small"
																		variant="text"
																		component={Link}
																		to={`/apps/jobwork/orders/${g.order_id}`}
																		sx={{ textTransform: 'none', fontSize: 12 }}
																	>
																		Open Order
																	</Button>
																)}
																<Button
																	size="small"
																	variant="contained"
																	color="primary"
																	onClick={() => triggerDirectGroupPrint(g)}
																	startIcon={
																		<FuseSvgIcon size={13}>
																			lucide:printer
																		</FuseSvgIcon>
																	}
																	sx={{ textTransform: 'none', fontSize: 12 }}
																>
																	Quick Print Division
																</Button>
															</Stack>
														</Stack>
														<TableContainer
															component={Paper}
															variant="outlined"
															sx={{ borderRadius: 1.5 }}
														>
															<Table size="small">
																<TableHead>
																	<TableRow>
																		<TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
																		<TableCell sx={{ fontWeight: 700 }}>Ref #</TableCell>
																		<TableCell sx={{ fontWeight: 700 }}>Worker</TableCell>
																		<TableCell sx={{ fontWeight: 700 }}>
																			Particulars / Payment Term
																		</TableCell>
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
																			Order Balance
																		</TableCell>
																		<TableCell
																			align="right"
																			sx={{ fontWeight: 700 }}
																		>
																			Voucher
																		</TableCell>
																	</TableRow>
																</TableHead>
																<TableBody>
																	{g.entries.map((e) => (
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
																				{e.credit > 0
																					? fmtCurrency(e.credit)
																					: '—'}
																			</TableCell>
																			<TableCell
																				align="right"
																				sx={{
																					color: 'success.main',
																					fontWeight: 700
																				}}
																			>
																				{e.debit > 0
																					? fmtCurrency(e.debit)
																					: '—'}
																			</TableCell>
																			<TableCell
																				align="right"
																				sx={{ fontWeight: 800 }}
																			>
																				{fmtCurrency(
																					e.order_running_balance ??
																						e.running_balance
																				)}
																			</TableCell>
																			<TableCell align="right">
																				{e.entry_type === 'bill' && (
																					<Button
																						size="small"
																						variant="outlined"
																						component={Link}
																						to={`/apps/jobwork/print/bill/${e.record_id}`}
																						sx={{
																							textTransform: 'none',
																							py: 0,
																							px: 0.75,
																							fontSize: 11,
																							minWidth: 0
																						}}
																					>
																						Print
																					</Button>
																				)}
																			</TableCell>
																		</TableRow>
																	))}
																	{/* Subtotal footer for this Work Order */}
																	<TableRow sx={{ bgcolor: 'action.hover' }}>
																		<TableCell
																			colSpan={4}
																			sx={{ fontWeight: 800 }}
																		>
																			Work Order Subtotal ({g.order_number})
																		</TableCell>
																		<TableCell
																			align="right"
																			sx={{ fontWeight: 800 }}
																		>
																			{fmtCurrency(g.total_billed)}
																		</TableCell>
																		<TableCell
																			align="right"
																			sx={{
																				fontWeight: 800,
																				color: 'success.main'
																			}}
																		>
																			{fmtCurrency(g.total_paid)}
																		</TableCell>
																		<TableCell
																			align="right"
																			sx={{
																				fontWeight: 800,
																				color:
																					g.balance_payable > 0
																						? 'warning.main'
																						: 'success.main'
																			}}
																		>
																			{fmtCurrency(g.balance_payable)}
																		</TableCell>
																		<TableCell />
																	</TableRow>
																</TableBody>
															</Table>
														</TableContainer>
													</Box>
												</Collapse>
											</TableCell>
										</TableRow>
									</Fragment>
								);
							})}
							{groups.length === 0 && (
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
			)}

			{/* VIEW 2: FLAT CHRONOLOGICAL */}
			{viewMode === 'flat' && (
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
									<TableCell sx={{ whiteSpace: 'nowrap' }}>{fmtDate(e.date)}</TableCell>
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
												{e.payment_reference ? ` · Ref: ${e.payment_reference}` : ''}
											</Typography>
										)}
									</TableCell>
									<TableCell align="right">{e.credit > 0 ? fmtCurrency(e.credit) : '—'}</TableCell>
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
			)}

			{/* HIDDEN PRINTABLE A4 TEMPLATES (used by useReactToPrint) */}
			<div style={{ display: 'none' }}>
				{/* A. Full Work-Order-Wise Account Statement Bill */}
				<div
					ref={fullPrintRef}
					style={{
						padding: '28px 32px',
						background: '#fff',
						color: '#111827',
						fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
						fontSize: 12
					}}
				>
					<div
						style={{
							display: 'flex',
							justifyContent: 'space-between',
							borderBottom: '2px solid #0F172A',
							paddingBottom: 12,
							marginBottom: 18
						}}
					>
						<div>
							<div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '0.02em' }}>DYNAMIC DOST</div>
							{addr && (
								<div style={{ fontSize: 11, color: '#4B5563', marginTop: 2 }}>
									{[addr.address_line1, addr.city, addr.state, addr.postal_code]
										.filter(Boolean)
										.join(', ')}
								</div>
							)}
							{company?.gst_no && (
								<div style={{ fontSize: 11, fontWeight: 600, marginTop: 2 }}>
									GSTIN: {company.gst_no}
								</div>
							)}
						</div>
						<div style={{ textAlign: 'right' }}>
							<div
								style={{
									fontSize: 11,
									fontWeight: 700,
									textTransform: 'uppercase',
									color: '#D97706'
								}}
							>
								Job Work Account Statement Bill
							</div>
							<div style={{ fontSize: 14, fontWeight: 800, marginTop: 3 }}>
								{workerLabel || 'All Job Workers'}
							</div>
							<div style={{ fontSize: 11, color: '#4B5563' }}>
								{dateFrom || dateTo
									? `Period: ${dateFrom || 'Start'} to ${dateTo || 'Today'}`
									: `Generated: ${fmtDate(new Date().toISOString().slice(0, 10))}`}
							</div>
						</div>
					</div>

					<div
						style={{
							display: 'grid',
							gridTemplateColumns: 'repeat(4, 1fr)',
							gap: 10,
							marginBottom: 18
						}}
					>
						<PrintStat
							label="Total Billed (Cr)"
							value={fmtCurrency(ledger.totals.total_billed)}
						/>
						<PrintStat
							label="Total Paid (Dr)"
							value={fmtCurrency(ledger.totals.total_paid)}
							color="#059669"
						/>
						<PrintStat
							label="Advances Paid"
							value={fmtCurrency(ledger.totals.advance_paid)}
						/>
						<PrintStat
							label="Net Balance Payable"
							value={fmtCurrency(ledger.totals.outstanding_balance)}
							color="#D97706"
						/>
					</div>

					{groups.map((g, idx) => (
						<div
							key={groupKey(g, idx)}
							style={{
								marginBottom: 16,
								border: '1px solid #CBD5E1',
								borderRadius: 6,
								overflow: 'hidden',
								pageBreakInside: 'avoid'
							}}
						>
							<div
								style={{
									background: '#F1F5F9',
									padding: '8px 12px',
									display: 'flex',
									justifyContent: 'space-between',
									fontWeight: 700,
									borderBottom: '1px solid #CBD5E1'
								}}
							>
								<div>
									{g.order_number}
									{g.product_name ? ` · ${g.product_name}` : ''}
									{g.workers.length ? ` (${g.workers.join(', ')})` : ''}
								</div>
								<div>
									Billed: {fmtCurrency(g.total_billed)} | Paid: {fmtCurrency(g.total_paid)} | Balance:{' '}
									{fmtCurrency(g.balance_payable)}
								</div>
							</div>
							<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
								<thead>
									<tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
										<th style={{ textAlign: 'left', padding: '5px 8px' }}>Date</th>
										<th style={{ textAlign: 'left', padding: '5px 8px' }}>Ref #</th>
										<th style={{ textAlign: 'left', padding: '5px 8px' }}>Worker</th>
										<th style={{ textAlign: 'left', padding: '5px 8px' }}>Particulars / Term</th>
										<th style={{ textAlign: 'right', padding: '5px 8px' }}>Billed (Cr)</th>
										<th style={{ textAlign: 'right', padding: '5px 8px' }}>Paid (Dr)</th>
										<th style={{ textAlign: 'right', padding: '5px 8px' }}>Balance</th>
									</tr>
								</thead>
								<tbody>
									{g.entries.map((e) => (
										<tr
											key={e.id}
											style={{ borderBottom: '1px solid #F1F5F9' }}
										>
											<td style={{ padding: '5px 8px' }}>{fmtDate(e.date)}</td>
											<td style={{ padding: '5px 8px', fontWeight: 700 }}>{e.ref_number}</td>
											<td style={{ padding: '5px 8px' }}>{e.worker_name}</td>
											<td style={{ padding: '5px 8px' }}>
												{e.description}
												{e.payment_mode ? ` (${e.payment_mode}${e.payment_reference ? ` · ${e.payment_reference}` : ''})` : ''}
											</td>
											<td style={{ textAlign: 'right', padding: '5px 8px' }}>
												{e.credit > 0 ? fmtCurrency(e.credit) : '—'}
											</td>
											<td style={{ textAlign: 'right', padding: '5px 8px', color: '#059669' }}>
												{e.debit > 0 ? fmtCurrency(e.debit) : '—'}
											</td>
											<td style={{ textAlign: 'right', padding: '5px 8px', fontWeight: 700 }}>
												{fmtCurrency(e.order_running_balance ?? e.running_balance)}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					))}

					<div style={{ marginTop: 14, fontSize: 11.5 }}>
						<b>Closing Balance in Words: </b>
						<span style={{ textTransform: 'capitalize' }}>
							{convertToRupeesWords(Math.abs(ledger.totals.outstanding_balance))}
						</span>
					</div>

					<div
						style={{
							display: 'grid',
							gridTemplateColumns: '1fr 1fr 1fr',
							gap: 24,
							marginTop: 42,
							fontSize: 11,
							color: '#4B5563',
							textAlign: 'center'
						}}
					>
						<div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6 }}>Prepared By (Accounts)</div>
						<div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6 }}>For DYNAMIC DOST (Authorized Signatory)</div>
						<div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6 }}>Job Worker Signature</div>
					</div>
				</div>

				{/* B. Single Work-Order Division Print */}
				{printGroup && (
					<div
						ref={groupPrintRef}
						style={{
							padding: '28px 32px',
							background: '#fff',
							color: '#111827',
							fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
							fontSize: 12
						}}
					>
						<div
							style={{
								display: 'flex',
								justifyContent: 'space-between',
								borderBottom: '2px solid #0F172A',
								paddingBottom: 12,
								marginBottom: 18
							}}
						>
							<div>
								<div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '0.02em' }}>DYNAMIC DOST</div>
								{addr && (
									<div style={{ fontSize: 11, color: '#4B5563', marginTop: 2 }}>
										{[addr.address_line1, addr.city, addr.state, addr.postal_code]
											.filter(Boolean)
											.join(', ')}
									</div>
								)}
								{company?.gst_no && (
									<div style={{ fontSize: 11, fontWeight: 600, marginTop: 2 }}>
										GSTIN: {company.gst_no}
									</div>
								)}
							</div>
							<div style={{ textAlign: 'right' }}>
								<div
									style={{
										fontSize: 11,
										fontWeight: 700,
										textTransform: 'uppercase',
										color: '#D97706'
									}}
								>
									Work Order Account Bill
								</div>
								<div style={{ fontSize: 16, fontWeight: 800, marginTop: 3 }}>
									{printGroup.order_number}
								</div>
								<div style={{ fontSize: 11, color: '#4B5563' }}>
									{[printGroup.product_name, printGroup.workers.join(', ')].filter(Boolean).join(' · ')}
								</div>
							</div>
						</div>

						<div
							style={{
								display: 'grid',
								gridTemplateColumns: 'repeat(4, 1fr)',
								gap: 10,
								marginBottom: 16
							}}
						>
							<PrintStat
								label="Total Billed (Cr)"
								value={fmtCurrency(printGroup.total_billed)}
							/>
							<PrintStat
								label="Total Paid (Dr)"
								value={fmtCurrency(printGroup.total_paid)}
								color="#059669"
							/>
							<PrintStat
								label="Advances Paid"
								value={fmtCurrency(printGroup.advance_paid)}
							/>
							<PrintStat
								label="Balance Payable"
								value={fmtCurrency(printGroup.balance_payable)}
								color="#D97706"
							/>
						</div>

						<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
							<thead>
								<tr style={{ background: '#F8FAFC', borderBottom: '2px solid #CBD5E1' }}>
									<th style={{ textAlign: 'left', padding: '7px 8px' }}>Date</th>
									<th style={{ textAlign: 'left', padding: '7px 8px' }}>Ref #</th>
									<th style={{ textAlign: 'left', padding: '7px 8px' }}>Worker</th>
									<th style={{ textAlign: 'left', padding: '7px 8px' }}>Particulars / Term</th>
									<th style={{ textAlign: 'right', padding: '7px 8px' }}>Billed (Cr)</th>
									<th style={{ textAlign: 'right', padding: '7px 8px' }}>Paid (Dr)</th>
									<th style={{ textAlign: 'right', padding: '7px 8px' }}>Balance</th>
								</tr>
							</thead>
							<tbody>
								{printGroup.entries.map((e) => (
									<tr
										key={e.id}
										style={{ borderBottom: '1px solid #E5E7EB' }}
									>
										<td style={{ padding: '7px 8px' }}>{fmtDate(e.date)}</td>
										<td style={{ padding: '7px 8px', fontWeight: 700 }}>{e.ref_number}</td>
										<td style={{ padding: '7px 8px' }}>{e.worker_name}</td>
										<td style={{ padding: '7px 8px' }}>
											{e.description}
											{e.payment_mode ? ` (${e.payment_mode}${e.payment_reference ? ` · ${e.payment_reference}` : ''})` : ''}
										</td>
										<td style={{ textAlign: 'right', padding: '7px 8px' }}>
											{e.credit > 0 ? fmtCurrency(e.credit) : '—'}
										</td>
										<td style={{ textAlign: 'right', padding: '7px 8px', color: '#059669' }}>
											{e.debit > 0 ? fmtCurrency(e.debit) : '—'}
										</td>
										<td style={{ textAlign: 'right', padding: '7px 8px', fontWeight: 700 }}>
											{fmtCurrency(e.order_running_balance ?? e.running_balance)}
										</td>
									</tr>
								))}
							</tbody>
						</table>

						<div style={{ marginTop: 14, fontSize: 11.5 }}>
							<b>Balance in Words: </b>
							<span style={{ textTransform: 'capitalize' }}>
								{convertToRupeesWords(Math.abs(printGroup.balance_payable))}
							</span>
						</div>

						<div
							style={{
								display: 'grid',
								gridTemplateColumns: '1fr 1fr 1fr',
								gap: 24,
								marginTop: 42,
								fontSize: 11,
								color: '#4B5563',
								textAlign: 'center'
							}}
						>
							<div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6 }}>Prepared By (Accounts)</div>
							<div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6 }}>For DYNAMIC DOST (Authorized Signatory)</div>
							<div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6 }}>Receiver Signature</div>
						</div>
					</div>
				)}
			</div>
		</Box>
	);
}

const PrintStat = ({ label, value, color }: { label: string; value: string; color?: string }) => (
	<div style={{ border: '1px solid #CBD5E1', borderRadius: 6, padding: '8px 10px' }}>
		<div style={{ fontSize: 10, color: '#6B7280', textTransform: 'uppercase', fontWeight: 700 }}>{label}</div>
		<div style={{ fontSize: 14, fontWeight: 800, marginTop: 2, color: color || '#0F172A' }}>{value}</div>
	</div>
);

export default WorkOrderStatementSection;
