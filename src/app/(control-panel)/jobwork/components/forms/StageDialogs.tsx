import { useEffect, useState } from 'react';
import { Autocomplete, MenuItem, TextField, Typography } from '@mui/material';
import { enqueueSnackbar } from 'notistack';
import FormDialog from '../ui/FormDialog';
import { useUoms } from '@/app/(control-panel)/products/api/hooks/useUoms';
import { useConfirmStage, useReopenStage, useSkipStage, useUpdateStage } from '../../api/hooks/useJobWorkOrders';
import { getErrorMessage } from '../../api/services/jobworkApi';
import { JobWorkStage, SkipReasonType } from '../../api/types';

type Base = { open: boolean; stage: JobWorkStage | null; onClose: () => void };

const fail = async (e: unknown) => enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });

/* ───────────── Confirm stage finished ───────────── */
export function ConfirmStageDialog({ open, stage, onClose }: Base) {
	const [qty, setQty] = useState('');
	const [remarks, setRemarks] = useState('');
	const { mutateAsync, isPending } = useConfirmStage();

	useEffect(() => {
		if (open) {
			setQty('');
			setRemarks('');
		}
	}, [open]);

	if (!stage) return null;

	const submit = async () => {
		try {
			await mutateAsync({
				stageId: stage.id,
				data: { completed_qty: qty === '' ? null : qty, remarks }
			});
			enqueueSnackbar(`${stage.category_name} confirmed as finished`, { variant: 'success' });
			onClose();
		} catch (e) {
			await fail(e);
		}
	};

	return (
		<FormDialog
			open={open}
			title={`Confirm ${stage.category_name} finished`}
			submitLabel="Confirm finished"
			saving={isPending}
			onClose={onClose}
			onSubmit={submit}
			maxWidth="xs"
		>
			<Typography
				variant="body2"
				color="text.secondary"
			>
				This tells the system the work of this stage is done. The next stage will be unlocked.
			</Typography>
			<TextField
				label={`Finished quantity${stage.uom_code ? ` (${stage.uom_code})` : ''} – optional`}
				type="number"
				value={qty}
				onChange={(e) => setQty(e.target.value)}
				helperText={stage.planned_qty ? `Planned: ${Number(stage.planned_qty)}` : undefined}
				slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
			/>
			<TextField
				label="Remarks (optional)"
				value={remarks}
				onChange={(e) => setRemarks(e.target.value)}
			/>
		</FormDialog>
	);
}

/* ───────────── Skip stage ───────────── */
export function SkipStageDialog({ open, stage, onClose }: Base) {
	const [type, setType] = useState<SkipReasonType>('not_required');
	const [reason, setReason] = useState('');
	const { mutateAsync, isPending } = useSkipStage();

	useEffect(() => {
		if (open) {
			setType('not_required');
			setReason('');
		}
	}, [open]);

	if (!stage) return null;

	const submit = async () => {
		if (type === 'other' && !reason.trim()) {
			enqueueSnackbar('Please write the reason', { variant: 'warning' });
			return;
		}

		try {
			await mutateAsync({ stageId: stage.id, type, reason });
			enqueueSnackbar(`${stage.category_name} skipped`, { variant: 'success' });
			onClose();
		} catch (e) {
			await fail(e);
		}
	};

	return (
		<FormDialog
			open={open}
			title={`Skip ${stage.category_name}`}
			submitLabel="Skip stage"
			saving={isPending}
			onClose={onClose}
			onSubmit={submit}
			maxWidth="xs"
		>
			<TextField
				select
				label="Why is it skipped?"
				value={type}
				onChange={(e) => setType(e.target.value as SkipReasonType)}
			>
				<MenuItem value="not_required">Not needed for this item</MenuItem>
				<MenuItem value="already_finished">Already finished</MenuItem>
				<MenuItem value="other">Other</MenuItem>
			</TextField>
			<TextField
				label={type === 'other' ? 'Reason *' : 'Note (optional)'}
				value={reason}
				onChange={(e) => setReason(e.target.value)}
			/>
		</FormDialog>
	);
}

/* ───────────── Edit stage (quantity + unit + dates) ───────────── */
export function EditStageDialog({ open, stage, onClose }: Base) {
	const { data: uoms = [], isLoading: uomsLoading } = useUoms();
	const [qty, setQty] = useState('');
	const [uom, setUom] = useState<number | null>(null);
	const [startDate, setStartDate] = useState('');
	const [dueDate, setDueDate] = useState('');
	const [notes, setNotes] = useState('');
	const { mutateAsync, isPending } = useUpdateStage();

	const stageId = stage?.id ?? null;

	useEffect(() => {
		if (open && stage) {
			setQty(stage.planned_qty === null ? '' : String(Number(stage.planned_qty)));
			setUom(stage.uom);
			setStartDate(stage.start_date ?? '');
			setDueDate(stage.due_date ?? '');
			setNotes(stage.notes ?? '');
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, stageId]);

	if (!stage) return null;

	const submit = async () => {
		try {
			await mutateAsync({
				stageId: stage.id,
				data: {
					planned_qty: qty === '' ? null : qty,
					uom,
					start_date: startDate || null,
					due_date: dueDate || null,
					notes
				}
			});
			enqueueSnackbar('Stage updated', { variant: 'success' });
			onClose();
		} catch (e) {
			await fail(e);
		}
	};

	return (
		<FormDialog
			open={open}
			title={`Edit ${stage.category_name}`}
			saving={isPending}
			onClose={onClose}
			onSubmit={submit}
			maxWidth="xs"
		>
			<TextField
				label="Quantity for this stage"
				type="number"
				value={qty}
				onChange={(e) => setQty(e.target.value)}
				helperText="Each stage can have its own quantity and unit (e.g. rolls for weaving, pieces for cutting)"
				slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
			/>
			<Autocomplete
				options={uoms}
				loading={uomsLoading}
				noOptionsText="No units of measure found"
				getOptionLabel={(o) => `${o.name} (${o.code})`}
				isOptionEqualToValue={(a, b) => a.id === b.id}
				value={uoms.find((u) => u.id === uom) ?? null}
				onChange={(_, v) => setUom(v?.id ?? null)}
				renderInput={(p) => (
					<TextField
						{...p}
						label="Unit"
					/>
				)}
			/>
			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
				<TextField
					label="Start date"
					type="date"
					value={startDate}
					onChange={(e) => setStartDate(e.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
				<TextField
					label="Due date"
					type="date"
					value={dueDate}
					onChange={(e) => setDueDate(e.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
			</div>
			<TextField
				label="Notes"
				value={notes}
				onChange={(e) => setNotes(e.target.value)}
			/>
		</FormDialog>
	);
}

/* ───────────── Reopen a confirmed stage ───────────── */
export function ReopenStageDialog({ open, stage, onClose }: Base) {
	const [reason, setReason] = useState('');
	const { mutateAsync, isPending } = useReopenStage();

	useEffect(() => {
		if (open) setReason('');
	}, [open]);

	if (!stage) return null;

	const submit = async () => {
		try {
			await mutateAsync({ stageId: stage.id, reason });
			enqueueSnackbar(`${stage.category_name} reopened`, { variant: 'success' });
			onClose();
		} catch (e) {
			await fail(e);
		}
	};

	return (
		<FormDialog
			open={open}
			title={`Reopen ${stage.category_name}`}
			submitLabel="Reopen"
			saving={isPending}
			onClose={onClose}
			onSubmit={submit}
			maxWidth="xs"
		>
			<Typography
				variant="body2"
				color="text.secondary"
			>
				Use this only if the stage was confirmed by mistake. It becomes Ready again and later stages are locked.
			</Typography>
			<TextField
				label="Reason"
				value={reason}
				onChange={(e) => setReason(e.target.value)}
			/>
		</FormDialog>
	);
}
