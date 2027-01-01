import {
	Box,
	Button,
	Chip,
	Divider,
	LinearProgress,
	Paper,
	Stack,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	Tooltip,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import { AssignmentStatusChip, StageStatusChip } from './StatusChips';
import { fmtCurrency, fmtDate, fmtDateTime, fmtQty, isDateOverdue } from './format';
import { JobWorkAssignment, JobWorkStage } from '../../api/types';

type Props = {
	stage: JobWorkStage;
	isExternal?: boolean;
	orderClosed: boolean;
	canEdit: boolean;
	canConfirm: boolean;
	onConfirm: () => void;
	onSkip: () => void;
	onUnskip: () => void;
	onEdit: () => void;
	onReopen: () => void;
	onAssignWorker: () => void;
	onDirectIssue?: (qty?: number) => void;
	onOpenJobSheet: () => void;
	onIssueMaterial: (assignment: JobWorkAssignment) => void;
	onReceiveMaterial: (assignment: JobWorkAssignment) => void;
	onCancelAssignment: (assignment: JobWorkAssignment) => void;
};

const BORDER: Record<string, string> = {
	ready: 'warning.main',
	in_progress: 'info.main',
	completed: 'success.main',
	locked: 'divider',
	skipped: 'divider'
};

function StageCard({
	stage,
	isExternal = false,
	orderClosed,
	canEdit,
	canConfirm,
	onConfirm,
	onSkip,
	onUnskip,
	onEdit,
	onReopen,
	onAssignWorker,
	onDirectIssue,
	onOpenJobSheet,
	onIssueMaterial,
	onReceiveMaterial,
	onCancelAssignment
}: Props) {
	const s = stage.status;
	const active = s === 'ready' || s === 'in_progress';
	const open = !orderClosed;
	const assignments = stage.assignments ?? [];
	const activeAssignments = assignments.filter((a) => a.status !== 'cancelled');
	const planned = Number(stage.planned_qty ?? 0);
	const assignedTotal = Number(stage.assigned_total ?? 0);
	const receivedTotal = Number(stage.received_total ?? 0);
	const progressPct = planned > 0 ? Math.min(100, Math.round((receivedTotal / planned) * 100)) : 0;
	const hasPendingAssignments = activeAssignments.some((a) => a.status !== 'received');

	return (
		<Paper
			variant="outlined"
			sx={{
				p: 2,
				borderRadius: 3,
				borderColor: BORDER[s],
				borderWidth: active ? 2 : 1,
				opacity: s === 'skipped' || s === 'locked' ? 0.88 : 1
			}}
		>
			<Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', flexWrap: 'wrap' }}>
				<Box
					sx={{
						width: 38,
						height: 38,
						borderRadius: '50%',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						fontWeight: 700,
						bgcolor:
							s === 'completed'
								? 'success.main'
								: s === 'in_progress'
									? 'info.main'
									: s === 'ready'
										? 'warning.main'
										: 'action.selected',
						color: s === 'completed' || active ? '#fff' : 'text.primary'
					}}
				>
					{s === 'completed' ? <FuseSvgIcon size={18}>lucide:check</FuseSvgIcon> : stage.sequence}
				</Box>

				<Box sx={{ flex: 1, minWidth: 240 }}>
					<Stack
						direction="row"
						spacing={1}
						alignItems="center"
						flexWrap="wrap"
						useFlexGap
						sx={{ mb: 0.5 }}
					>
						<Typography sx={{ fontWeight: 700, fontSize: 16 }}>{stage.category_name}</Typography>
						<StageStatusChip status={s} />
						{stage.job_sheet && (
							<Chip
								size="small"
								color="secondary"
								variant="outlined"
								icon={<FuseSvgIcon size={13}>lucide:scissors</FuseSvgIcon>}
								label={`Job Sheet: ${fmtQty(stage.job_sheet.rolls_with_extra, 2)} rolls`}
								component={Link}
								to={`/apps/jobwork/print/sheet/${stage.id}`}
								clickable
							/>
						)}
					</Stack>

					<Typography
						variant="body2"
						color="text.secondary"
					>
						Planned:{' '}
						<b>
							{stage.planned_qty === null
								? 'not set'
								: `${fmtQty(stage.planned_qty)} ${stage.uom_code ?? ''}`}
						</b>
						{assignedTotal > 0 && (
							<>
								{' '}
								· Assigned: <b>{fmtQty(assignedTotal)}</b> · Received: <b>{fmtQty(receivedTotal)}</b>
							</>
						)}
						{stage.start_date && <> · Start: {fmtDate(stage.start_date)}</>}
						{stage.due_date && <> · Due: {fmtDate(stage.due_date)}</>}
					</Typography>

					{activeAssignments.length > 0 && planned > 0 && (
						<Box sx={{ mt: 1, maxWidth: 360 }}>
							<Stack
								direction="row"
								justifyContent="space-between"
								sx={{ mb: 0.25 }}
							>
								<Typography
									variant="caption"
									color="text.secondary"
								>
									Stage output progress
								</Typography>
								<Typography
									variant="caption"
									sx={{ fontWeight: 700 }}
								>
									{progressPct}%
								</Typography>
							</Stack>
							<LinearProgress
								variant="determinate"
								value={progressPct}
								color={progressPct >= 100 ? 'success' : 'info'}
								sx={{ height: 6, borderRadius: 3 }}
							/>
						</Box>
					)}

					{stage.notes && (
						<Typography
							variant="body2"
							color="text.secondary"
							sx={{ mt: 0.5 }}
						>
							Note: {stage.notes}
						</Typography>
					)}
					{s === 'locked' && (
						<Typography
							variant="caption"
							color="text.secondary"
						>
							Waiting for {stage.prev_stage_name ? `"${stage.prev_stage_name}"` : 'the earlier stage'} to
							receive a split batch or finish.
						</Typography>
					)}
					{active && stage.prev_stage_name && Number(stage.ready_to_start_qty ?? 0) > 0 && (
						<Chip
							size="small"
							color="success"
							variant="outlined"
							icon={<FuseSvgIcon size={12}>lucide:arrow-right-circle</FuseSvgIcon>}
							label={`${fmtQty(stage.ready_to_start_qty)} ${stage.uom_code} ready from ${stage.prev_stage_name}`}
							sx={{ mt: 0.75, height: 22, fontSize: 11, fontWeight: 700 }}
						/>
					)}
					{s === 'completed' && (
						<Typography
							variant="body2"
							color="success.main"
							sx={{ mt: 0.5 }}
						>
							Confirmed by {stage.completed_by_name ?? '—'} on {fmtDateTime(stage.completed_at)}
							{stage.completed_qty !== null && <> · Finished qty: {fmtQty(stage.completed_qty)}</>}
							{stage.completion_remarks && <> · {stage.completion_remarks}</>}
						</Typography>
					)}
					{s === 'skipped' && (
						<Typography
							variant="body2"
							color="text.secondary"
							sx={{ mt: 0.5 }}
						>
							Skipped ({stage.skip_reason_type_display || '—'}) by {stage.skipped_by_name ?? '—'} on{' '}
							{fmtDateTime(stage.skipped_at)}
							{stage.skip_reason && <> · {stage.skip_reason}</>}
						</Typography>
					)}
				</Box>

				{open && (
					<Stack
						direction="row"
						spacing={1}
						flexWrap="wrap"
						useFlexGap
					>
						{active && canEdit && (
							<>
								{isExternal ? (
									onDirectIssue &&
									(activeAssignments.length === 0 || Number(stage.ready_to_start_qty ?? 0) > 0) && (
										<Button
											size="small"
											variant="contained"
											color={stage.prev_stage_name ? 'success' : 'primary'}
											onClick={() => {
												const readyQty = Number(stage.ready_to_start_qty ?? 0);
												onDirectIssue(readyQty > 0 ? readyQty : undefined);
											}}
											startIcon={<FuseSvgIcon size={14}>lucide:truck</FuseSvgIcon>}
											sx={{ textTransform: 'none', fontWeight: 700 }}
										>
											{stage.prev_stage_name && Number(stage.ready_to_start_qty ?? 0) > 0
												? activeAssignments.length > 0
													? `+ Start Next ${fmtQty(stage.ready_to_start_qty)} ${stage.uom_code}`
													: `Start ${fmtQty(stage.ready_to_start_qty)} ${stage.uom_code} (Issue DC)`
												: 'Issue Material DC'}
										</Button>
									)
								) : (
									<Button
										size="small"
										variant="contained"
										color="primary"
										onClick={onAssignWorker}
										startIcon={<FuseSvgIcon size={14}>lucide:user-plus</FuseSvgIcon>}
										sx={{ textTransform: 'none' }}
									>
										{stage.prev_stage_name && Number(stage.ready_to_start_qty ?? 0) > 0
											? `Assign ${fmtQty(stage.ready_to_start_qty)} ${stage.uom_code}`
											: 'Assign Worker'}
									</Button>
								)}
								<Button
									size="small"
									variant="outlined"
									color="secondary"
									onClick={onOpenJobSheet}
									startIcon={<FuseSvgIcon size={14}>lucide:scissors</FuseSvgIcon>}
									sx={{ textTransform: 'none' }}
								>
									{stage.job_sheet ? 'Job sheet' : 'Generate sheet'}
								</Button>
							</>
						)}
						{active && canConfirm && (
							<Tooltip
								title={
									hasPendingAssignments
										? 'Receive all active worker assignments before confirming this stage'
										: ''
								}
							>
								<span>
									<Button
										size="small"
										variant="contained"
										color="success"
										disabled={hasPendingAssignments}
										onClick={onConfirm}
										sx={{ textTransform: 'none' }}
									>
										Confirm finished
									</Button>
								</span>
							</Tooltip>
						)}
						{(s === 'locked' || active) && canEdit && (
							<>
								<Button
									size="small"
									variant="outlined"
									onClick={onEdit}
									sx={{ textTransform: 'none' }}
								>
									Edit qty / dates
								</Button>
								{activeAssignments.length === 0 && (
									<Button
										size="small"
										variant="outlined"
										color="inherit"
										onClick={onSkip}
										sx={{ textTransform: 'none' }}
									>
										Skip
									</Button>
								)}
							</>
						)}
						{s === 'skipped' && canEdit && (
							<Button
								size="small"
								variant="outlined"
								onClick={onUnskip}
								sx={{ textTransform: 'none' }}
							>
								Undo skip
							</Button>
						)}
						{s === 'completed' && canConfirm && (
							<Button
								size="small"
								variant="outlined"
								color="warning"
								onClick={onReopen}
								sx={{ textTransform: 'none' }}
							>
								Reopen
							</Button>
						)}
					</Stack>
				)}
			</Box>

			{/* Helpful empty-state cue on active stage when no worker is assigned yet */}
			{active && open && assignments.length === 0 && (
				<Box
					sx={{
						mt: 1.5,
						p: 1.25,
						borderRadius: 2,
						border: '1px dashed',
						borderColor: 'divider',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						flexWrap: 'wrap',
						gap: 1
					}}
				>
					<Typography
						variant="caption"
						color="text.secondary"
					>
						{isExternal ? (
							<>
								Ready to dispatch raw materials for <b>{stage.category_name}</b>. Click{' '}
								<b>Issue Material DC</b> to send materials from your in-house warehouse to the external
								workshop.
							</>
						) : (
							<>
								No internal operator assigned to <b>{stage.category_name}</b> yet. Click{' '}
								<b>Assign Worker</b> to allocate this stage and begin issuing raw materials.
							</>
						)}
					</Typography>
				</Box>
			)}

			{/* Inline Operational Assignments Table for this Stage */}
			{assignments.length > 0 && (
				<>
					<Divider sx={{ my: 1.5 }} />
					<Typography
						variant="caption"
						color="text.secondary"
						sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}
					>
						Worker Assignments ({activeAssignments.length} active / {assignments.length} total)
					</Typography>
					<TableContainer sx={{ mt: 1 }}>
						<Table size="small">
							<TableHead>
								<TableRow>
									<TableCell sx={{ fontWeight: 700 }}>Worker</TableCell>
									<TableCell sx={{ fontWeight: 700 }}>Work Type</TableCell>
									<TableCell sx={{ fontWeight: 700 }}>Assigned Date</TableCell>
									<TableCell
										align="right"
										sx={{ fontWeight: 700 }}
									>
										Assigned / Recv
									</TableCell>
									<TableCell
										align="right"
										sx={{ fontWeight: 700 }}
									>
										Rate
									</TableCell>
									<TableCell sx={{ fontWeight: 700 }}>Due</TableCell>
									<TableCell sx={{ fontWeight: 700 }}>DCs</TableCell>
									<TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
									{open && canEdit && (
										<TableCell
											align="right"
											sx={{ fontWeight: 700 }}
										>
											Actions
										</TableCell>
									)}
								</TableRow>
							</TableHead>
							<TableBody>
								{assignments.map((a) => {
									const overdue =
										(a.status === 'open' || a.status === 'partial') && isDateOverdue(a.due_date);
									const canAct = a.status === 'open' || a.status === 'partial';
									const issuedYet = a.issues_count > 0;
									return (
										<TableRow
											key={a.id}
											hover
											sx={{ opacity: a.status === 'cancelled' ? 0.55 : 1 }}
										>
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
											<TableCell sx={{ whiteSpace: 'nowrap' }}>
												{fmtDate(a.assigned_date)}
											</TableCell>
											<TableCell align="right">
												<b>{fmtQty(a.received_qty)}</b> / {fmtQty(a.assigned_qty)}{' '}
												{a.uom_code}
												{(Number(a.damaged_qty || 0) > 0 || Number(a.missing_qty || 0) > 0) && (
													<Stack
														direction="row"
														spacing={0.5}
														justifyContent="flex-end"
														sx={{ mt: 0.25 }}
													>
														{Number(a.damaged_qty || 0) > 0 && (
															<Chip
																size="small"
																color="warning"
																variant="outlined"
																label={`Dmg ${fmtQty(a.damaged_qty)}`}
																sx={{ height: 18, fontSize: 10, fontWeight: 700 }}
															/>
														)}
														{Number(a.missing_qty || 0) > 0 && (
															<Chip
																size="small"
																color="error"
																variant="outlined"
																label={`Miss ${fmtQty(a.missing_qty)}`}
																sx={{ height: 18, fontSize: 10, fontWeight: 700 }}
															/>
														)}
													</Stack>
												)}
											</TableCell>
											<TableCell align="right">{fmtCurrency(a.rate)}</TableCell>
											<TableCell>
												<Typography
													variant="body2"
													color={overdue ? 'error.main' : 'text.primary'}
													sx={{ fontWeight: overdue ? 700 : 400, whiteSpace: 'nowrap' }}
												>
													{fmtDate(a.due_date)}
													{overdue ? ' (Overdue)' : ''}
												</Typography>
											</TableCell>
											<TableCell>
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
													>
														{a.issues_count} Out · {a.receipts_count} In
													</Typography>
													{(a.issue_dcs ?? []).slice(0, 2).map((dc) => (
														<Chip
															key={dc.id}
															size="small"
															variant="outlined"
															color="primary"
															clickable
															component={Link}
															to={`/apps/jobwork/print/issue/${dc.id}`}
															icon={<FuseSvgIcon size={11}>lucide:printer</FuseSvgIcon>}
															label={dc.issue_number}
															sx={{ height: 20, fontSize: 10.5, fontWeight: 700 }}
														/>
													))}
												</Stack>
											</TableCell>
											<TableCell>
												<AssignmentStatusChip status={a.status} />
											</TableCell>
											{open && canEdit && (
												<TableCell align="right">
													<Stack
														direction="row"
														spacing={0.5}
														justifyContent="flex-end"
													>
														{canAct && (
															<>
																<Button
																	size="small"
																	variant={issuedYet ? 'outlined' : 'contained'}
																	color="primary"
																	onClick={() => onIssueMaterial(a)}
																	sx={{ textTransform: 'none', minWidth: 0, px: 1, whiteSpace: 'nowrap' }}
																>
																	{issuedYet ? 'Issue BOM DC' : '1. Issue BOM & DC'}
																</Button>
																{a.can_receive_output !== false && (
																	<Button
																		size="small"
																		variant={issuedYet ? 'contained' : 'outlined'}
																		color="info"
																		onClick={() => onReceiveMaterial(a)}
																		sx={{ textTransform: 'none', minWidth: 0, px: 1, whiteSpace: 'nowrap' }}
																	>
																		{issuedYet ? 'Receive / QC' : '2. Receive'}
																	</Button>
																)}
															</>
														)}
														{a.status === 'open' &&
															a.issues_count === 0 &&
															a.receipts_count === 0 && (
																<Button
																	size="small"
																	color="error"
																	onClick={() => onCancelAssignment(a)}
																	sx={{ textTransform: 'none', minWidth: 0, px: 1 }}
																>
																	Cancel
																</Button>
															)}
													</Stack>
												</TableCell>
											)}
										</TableRow>
									);
								})}
							</TableBody>
						</Table>
					</TableContainer>
				</>
			)}
		</Paper>
	);
}

export default StageCard;
