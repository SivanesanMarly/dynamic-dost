import { useEffect, useState } from 'react';
import { Alert, Autocomplete, FormControlLabel, Switch, TextField } from '@mui/material';
import { enqueueSnackbar } from 'notistack';
import FormDialog from '../ui/FormDialog';
import { useUoms } from '@/app/(control-panel)/products/api/hooks/useUoms';
import { useJobWorkCategories, useSaveJobWorkType } from '../../api/hooks/useJobWork';
import { getErrorMessage } from '../../api/services/jobworkApi';
import { JobWorkType } from '../../api/types';

const EMPTY: JobWorkType = {
	category: 0,
	name: '',
	code: '',
	uom: 0,
	default_rate: '',
	description: '',
	is_active: true
};

type Props = { open: boolean; initial?: JobWorkType | null; onClose: () => void };

function TypeForm({ open, initial, onClose }: Props) {
	const [form, setForm] = useState<JobWorkType>(EMPTY);
	const {
		data: categories = [],
		isLoading: categoriesLoading,
		isError: categoriesError,
		refetch: refetchCategories
	} = useJobWorkCategories();
	const {
		data: uoms = [],
		isLoading: uomsLoading,
		isError: uomsError,
		refetch: refetchUoms
	} = useUoms();
	const { mutateAsync, isPending } = useSaveJobWorkType();

	const initialId = initial?.id ?? null;

	useEffect(() => {
		if (open) {
			setForm(initial ?? EMPTY);
			// Do not rely on a cached list: master data and active company can
			// change while this page remains open.
			refetchCategories();
			refetchUoms();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, initialId]);

	const set = <K extends keyof JobWorkType>(k: K, v: JobWorkType[K]) => setForm((f) => ({ ...f, [k]: v }));

	const submit = async () => {
		if (!form.category || !form.uom || !form.name.trim() || !form.code.trim()) {
			enqueueSnackbar('Category, name, code and unit are required', { variant: 'warning' });
			return;
		}

		try {
			await mutateAsync({
				...form,
				name: form.name.trim(),
				code: form.code.trim().toUpperCase(),
				default_rate: form.default_rate === '' ? 0 : form.default_rate
			});
			enqueueSnackbar('Job work type saved', { variant: 'success' });
			onClose();
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	return (
		<FormDialog
			open={open}
			title={form.id ? 'Edit job work type' : 'Add job work type'}
			saving={isPending}
			onClose={onClose}
			onSubmit={submit}
		>
			{categoriesError && (
				<Alert severity="error">
					Categories could not be loaded. Verify Job Work setup and the <code>jobwork.view</code> permission.
				</Alert>
			)}
			<Autocomplete
				options={categories.filter((c) => c.is_active || c.id === form.category)}
				loading={categoriesLoading}
				noOptionsText={categoriesError ? 'Could not load categories — check Job Work permission' : 'No categories found — run Job Work setup first'}
				getOptionLabel={(o) => `${o.sequence}. ${o.name}`}
				isOptionEqualToValue={(a, b) => a.id === b.id}
				value={categories.find((c) => c.id === form.category) ?? null}
				onChange={(_, v) => set('category', v?.id ?? 0)}
				renderInput={(p) => (
					<TextField
						{...p}
						label="Category"
						required
					/>
				)}
			/>
			<TextField
				label="Type name"
				required
				value={form.name}
				onChange={(e) => set('name', e.target.value)}
				helperText="e.g. Reactive Dyeing, Cut & Mount, Soldering"
			/>
			<TextField
				label="Code"
				required
				value={form.code}
				onChange={(e) => set('code', e.target.value)}
			/>
			{uomsError && (
				<Alert severity="error">
					Units could not be loaded. Verify that your role can view Product Masters.
				</Alert>
			)}
			<Autocomplete
				options={uoms}
				loading={uomsLoading}
				noOptionsText={uomsError ? 'Could not load units — check Products permission' : 'No units of measure found'}
				getOptionLabel={(o) => `${o.name} (${o.code})`}
				isOptionEqualToValue={(a, b) => a.id === b.id}
				value={uoms.find((u) => u.id === form.uom) ?? null}
				onChange={(_, v) => set('uom', v?.id ?? 0)}
				renderInput={(p) => (
					<TextField
						{...p}
						label="Charged in (unit)"
						required
					/>
				)}
			/>
			<TextField
				label="Default rate"
				type="number"
				value={form.default_rate}
				onChange={(e) => set('default_rate', e.target.value)}
				helperText="Used when a worker has no special rate"
				slotProps={{ htmlInput: { min: 0, step: '0.0001' } }}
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

export default TypeForm;
