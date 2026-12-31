import { useEffect, useState } from 'react';
import { Alert, Autocomplete, Chip, FormControlLabel, Switch, TextField } from '@mui/material';
import { enqueueSnackbar } from 'notistack';
import FormDialog from '../ui/FormDialog';
import { useJobWorkCategories, useSaveJobWorker } from '../../api/hooks/useJobWork';
import { getErrorMessage } from '../../api/services/jobworkApi';
import { JobWorker } from '../../api/types';

const EMPTY: JobWorker = {
	name: '',
	contact_person: '',
	phone: '',
	alternate_phone: '',
	email: '',
	address: '',
	city: '',
	state: '',
	pincode: '',
	gst_number: '',
	pan_number: '',
	bank_name: '',
	bank_account_number: '',
	bank_ifsc: '',
	categories: [],
	remarks: '',
	is_active: true
};

type Props = { open: boolean; initial?: JobWorker | null; onClose: () => void };

function WorkerForm({ open, initial, onClose }: Props) {
	const [form, setForm] = useState<JobWorker>(EMPTY);
	const {
		data: categories = [],
		isLoading: categoriesLoading,
		isError: categoriesError,
		refetch: refetchCategories
	} = useJobWorkCategories();
	const { mutateAsync, isPending } = useSaveJobWorker();

	const initialId = initial?.id ?? null;

	useEffect(() => {
		if (open) {
			setForm(initial ?? EMPTY);
			// Masters may have changed after this screen first mounted, or the
			// user may have just changed company. Always refresh on opening.
			refetchCategories();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, initialId]);

	const set = <K extends keyof JobWorker>(k: K, v: JobWorker[K]) => setForm((f) => ({ ...f, [k]: v }));
	const text = (k: keyof JobWorker) => ({
		value: (form[k] as string) ?? '',
		onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(k, e.target.value as never)
	});

	const submit = async () => {
		if (!form.name.trim() || !form.phone.trim()) {
			enqueueSnackbar('Worker name and phone are required', { variant: 'warning' });
			return;
		}

		try {
			await mutateAsync({ ...form, name: form.name.trim() });
			enqueueSnackbar('Job worker saved', { variant: 'success' });
			onClose();
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	return (
		<FormDialog
			open={open}
			title={
				form.id
					? `Edit External Warehouse (Job Worker) ${form.worker_code ?? ''}`
					: 'Add External Warehouse (Job Worker)'
			}
			saving={isPending}
			onClose={onClose}
			onSubmit={submit}
			maxWidth="sm"
		>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<TextField
					label="External Warehouse (Job Worker) Name"
					required
					{...text('name')}
				/>
				<TextField
					label="Contact Number"
					required
					{...text('phone')}
				/>
				<TextField
					label="Contact person"
					{...text('contact_person')}
				/>
				<TextField
					label="City / Location"
					{...text('city')}
				/>
				<TextField
					label="GST number (optional)"
					{...text('gst_number')}
				/>
			</div>

			<TextField
				label="Address"
				multiline
				minRows={2}
				{...text('address')}
			/>

			{categoriesError && (
				<Alert severity="error">
					Categories could not be loaded. Confirm that the selected company has Job Work setup and that your role has
					<code> jobwork.view</code> permission.
				</Alert>
			)}
			<Autocomplete
				multiple
				options={categories}
				loading={categoriesLoading}
				noOptionsText={
					categoriesError
						? 'Could not load categories — check Job Work permission'
						: 'No categories found — run Job Work setup first'
				}
				getOptionLabel={(o) => o.name}
				isOptionEqualToValue={(a, b) => a.id === b.id}
				value={categories.filter((c) => form.categories.includes(c.id!))}
				onChange={(_, v) =>
					set(
						'categories',
						v.map((c) => c.id!)
					)
				}
				renderTags={(value, getTagProps) =>
					value.map((option, index) => {
						const { key, ...tagProps } = getTagProps({ index });
						return (
							<Chip
								key={key}
								size="small"
								label={option.name}
								{...tagProps}
							/>
						);
					})
				}
				renderInput={(p) => (
					<TextField
						{...p}
						label="Work stages (optional)"
						helperText="Leave empty to allow this job worker for all stages"
					/>
				)}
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

export default WorkerForm;
