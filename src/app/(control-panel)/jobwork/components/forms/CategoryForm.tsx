import { useEffect, useState } from 'react';
import { FormControlLabel, Switch, TextField } from '@mui/material';
import { enqueueSnackbar } from 'notistack';
import FormDialog from '../ui/FormDialog';
import { useSaveJobWorkCategory } from '../../api/hooks/useJobWork';
import { getErrorMessage } from '../../api/services/jobworkApi';
import { JobWorkCategory } from '../../api/types';

const EMPTY: JobWorkCategory = { name: '', code: '', sequence: 1, description: '', is_active: true };

type Props = { open: boolean; initial?: JobWorkCategory | null; onClose: () => void };

function CategoryForm({ open, initial, onClose }: Props) {
	const [form, setForm] = useState<JobWorkCategory>(EMPTY);
	const { mutateAsync, isPending } = useSaveJobWorkCategory();

	useEffect(() => {
		if (open) setForm(initial ?? EMPTY);
	}, [open, initial]);

	const set = <K extends keyof JobWorkCategory>(k: K, v: JobWorkCategory[K]) => setForm((f) => ({ ...f, [k]: v }));

	const submit = async () => {
		if (!form.name.trim() || !form.code.trim()) {
			enqueueSnackbar('Name and code are required', { variant: 'warning' });
			return;
		}

		try {
			await mutateAsync({ ...form, name: form.name.trim(), code: form.code.trim().toUpperCase() });
			enqueueSnackbar('Category saved', { variant: 'success' });
			onClose();
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	return (
		<FormDialog
			open={open}
			title={form.id ? 'Edit category' : 'Add category'}
			saving={isPending}
			onClose={onClose}
			onSubmit={submit}
			maxWidth="xs"
		>
			<TextField
				label="Name"
				required
				value={form.name}
				onChange={(e) => set('name', e.target.value)}
			/>
			<TextField
				label="Code"
				required
				value={form.code}
				onChange={(e) => set('code', e.target.value)}
				helperText="Short unique code, e.g. WEAVING"
			/>
			<TextField
				label="Process order"
				type="number"
				required
				value={form.sequence}
				onChange={(e) => set('sequence', Number(e.target.value))}
				helperText="1 = first stage. Stages run in this order."
				slotProps={{ htmlInput: { min: 1 } }}
			/>
			<TextField
				label="Description"
				value={form.description ?? ''}
				onChange={(e) => set('description', e.target.value)}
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

export default CategoryForm;
