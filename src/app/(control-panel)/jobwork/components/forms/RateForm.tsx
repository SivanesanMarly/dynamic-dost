import { useEffect, useState } from 'react';
import { Alert, Autocomplete, FormControlLabel, Switch, TextField } from '@mui/material';
import { enqueueSnackbar } from 'notistack';
import FormDialog from '../ui/FormDialog';
import { useJobWorkers, useJobWorkTypes, useSaveJobWorkerRate } from '../../api/hooks/useJobWork';
import { getErrorMessage } from '../../api/services/jobworkApi';
import { JobWorkerRate } from '../../api/types';

const today = () => new Date().toISOString().slice(0, 10);

const makeEmpty = (): JobWorkerRate => ({
	worker: 0,
	job_type: 0,
	rate: '',
	effective_date: today(),
	expiry_date: null,
	notes: '',
	is_active: true
});

type Props = { open: boolean; initial?: JobWorkerRate | null; onClose: () => void };

function RateForm({ open, initial, onClose }: Props) {
	const [form, setForm] = useState<JobWorkerRate>(makeEmpty());
	const {
		data: workers = [],
		isLoading: workersLoading,
		isError: workersError,
		refetch: refetchWorkers
	} = useJobWorkers();
	const {
		data: types = [],
		isLoading: typesLoading,
		isError: typesError,
		refetch: refetchTypes
	} = useJobWorkTypes();
	const { mutateAsync, isPending } = useSaveJobWorkerRate();

	const initialId = initial?.id ?? null;

	useEffect(() => {
		if (open) {
			setForm(initial ?? makeEmpty());
			// Ensure newly-added masters and the current company's data are used.
			refetchWorkers();
			refetchTypes();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, initialId]);

	const set = <K extends keyof JobWorkerRate>(k: K, v: JobWorkerRate[K]) => setForm((f) => ({ ...f, [k]: v }));
	const selectedType = types.find((t) => t.id === form.job_type);

	const submit = async () => {
		if (!form.worker || !form.job_type || form.rate === '' || !form.effective_date) {
			enqueueSnackbar('Worker, job type, rate and effective date are required', { variant: 'warning' });
			return;
		}

		try {
			await mutateAsync({ ...form, expiry_date: form.expiry_date || null });
			enqueueSnackbar('Rate saved', { variant: 'success' });
			onClose();
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	return (
		<FormDialog
			open={open}
			title={form.id ? 'Edit worker rate' : 'Add worker rate'}
			saving={isPending}
			onClose={onClose}
			onSubmit={submit}
		>
			{workersError && (
				<Alert severity="error">
					Job workers could not be loaded. Verify Job Work setup and the <code>jobwork.view</code> permission.
				</Alert>
			)}
			<Autocomplete
				options={workers.filter((w) => w.is_active || w.id === form.worker)}
				loading={workersLoading}
				noOptionsText={workersError ? 'Could not load workers — check Job Work permission' : 'No job workers found — add one in Job Workers'}
				getOptionLabel={(o) => `${o.worker_code ?? ''} · ${o.name}`}
				isOptionEqualToValue={(a, b) => a.id === b.id}
				value={workers.find((w) => w.id === form.worker) ?? null}
				onChange={(_, v) => set('worker', v?.id ?? 0)}
				renderInput={(p) => (
					<TextField
						{...p}
						label="Job worker"
						required
					/>
				)}
			/>
			{typesError && (
				<Alert severity="error">
					Job work types could not be loaded. Verify Job Work setup and the <code>jobwork.view</code> permission.
				</Alert>
			)}
			<Autocomplete
				options={types.filter((t) => t.is_active || t.id === form.job_type)}
				loading={typesLoading}
				noOptionsText={typesError ? 'Could not load work types — check Job Work permission' : 'No job work types found — add one in Job Work Types'}
				groupBy={(o) => o.category_name ?? ''}
				getOptionLabel={(o) => o.name}
				isOptionEqualToValue={(a, b) => a.id === b.id}
				value={selectedType ?? null}
				onChange={(_, v) => set('job_type', v?.id ?? 0)}
				renderInput={(p) => (
					<TextField
						{...p}
						label="Job work type"
						required
					/>
				)}
			/>
			<TextField
				label={`Rate${selectedType?.uom_code ? ` per ${selectedType.uom_code}` : ''}`}
				type="number"
				required
				value={form.rate}
				onChange={(e) => set('rate', e.target.value)}
				helperText={selectedType ? `Default rate for this type: ${selectedType.default_rate}` : undefined}
				slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
			/>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<TextField
					label="Effective from"
					type="date"
					required
					value={form.effective_date}
					onChange={(e) => set('effective_date', e.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
				<TextField
					label="Expiry date (optional)"
					type="date"
					value={form.expiry_date ?? ''}
					onChange={(e) => set('expiry_date', e.target.value)}
					slotProps={{ inputLabel: { shrink: true } }}
				/>
			</div>
			<TextField
				label="Notes"
				value={form.notes ?? ''}
				onChange={(e) => set('notes', e.target.value)}
			/>
			<FormControlLabel
				control={
					<Switch
						checked={form.is_active}
						onChange={(e) => set('is_active', e.target.checked)}
					/>
				}
				label="Active"
			/>
		</FormDialog>
	);
}

export default RateForm;
