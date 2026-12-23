import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { StageStatusChip } from './StatusChips';
import { fmtDate, fmtDateTime, fmtQty } from './format';
import { JobWorkStage } from '../../api/types';

type Props = {
	stage: JobWorkStage;
	orderClosed: boolean;
	canEdit: boolean;
	canConfirm: boolean;
	onConfirm: () => void;
	onSkip: () => void;
	onUnskip: () => void;
	onEdit: () => void;
	onReopen: () => void;
};

const BORDER: Record<string, string> = {
	ready: 'warning.main',
	in_progress: 'info.main',
	completed: 'success.main',
	locked: 'divider',
	skipped: 'divider'
};

function StageCard({ stage, orderClosed, canEdit, canConfirm, onConfirm, onSkip, onUnskip, onEdit, onReopen }: Props) {
	const s = stage.status;
	const active = s === 'ready' || s === 'in_progress';
	const open = !orderClosed;

	return (
		<Paper
			variant="outlined"
			sx={{
				p: 2,
				borderRadius: 3,
				borderColor: BORDER[s],
				borderWidth: active ? 2 : 1,
				opacity: s === 'skipped' || s === 'locked' ? 0.85 : 1
			}}
		>
			<Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', flexWrap: 'wrap' }}>
				<Box
					sx={{
						width: 36,
						height: 36,
						borderRadius: '50%',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						fontWeight: 700,
						bgcolor: s === 'completed' ? 'success.main' : 'action.selected',
						color: s === 'completed' ? '#fff' : 'text.primary'
					}}
				>
					{s === 'completed' ? <FuseSvgIcon size={18}>lucide:check</FuseSvgIcon> : stage.sequence}
				</Box>

				<Box sx={{ flex: 1, minWidth: 220 }}>
					<Stack
						direction="row"
						spacing={1}
						alignItems="center"
						sx={{ mb: 0.5 }}
					>
						<Typography sx={{ fontWeight: 700, fontSize: 16 }}>{stage.category_name}</Typography>
						<StageStatusChip status={s} />
					</Stack>

					<Typography
						variant="body2"
						color="text.secondary"
					>
						Quantity:{' '}
						<b>
							{stage.planned_qty === null
								? 'not set'
								: `${fmtQty(stage.planned_qty)} ${stage.uom_code ?? ''}`}
						</b>
						{stage.due_date && <> · Due: {fmtDate(stage.due_date)}</>}
					</Typography>
					{stage.notes && (
						<Typography
							variant="body2"
							color="text.secondary"
						>
							Note: {stage.notes}
						</Typography>
					)}
					{s === 'locked' && (
						<Typography
							variant="caption"
							color="text.secondary"
						>
							Waiting for the earlier stage to be finished or skipped.
						</Typography>
					)}
					{s === 'completed' && (
						<Typography
							variant="body2"
							color="success.main"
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
						{active && canConfirm && (
							<Button
								size="small"
								variant="contained"
								color="success"
								onClick={onConfirm}
								sx={{ textTransform: 'none' }}
							>
								Confirm finished
							</Button>
						)}
						{(s === 'locked' || active) && canEdit && (
							<>
								<Button
									size="small"
									variant="outlined"
									onClick={onEdit}
									sx={{ textTransform: 'none' }}
								>
									Edit qty / unit
								</Button>
								<Button
									size="small"
									variant="outlined"
									color="inherit"
									onClick={onSkip}
									sx={{ textTransform: 'none' }}
								>
									Skip
								</Button>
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
		</Paper>
	);
}

export default StageCard;
