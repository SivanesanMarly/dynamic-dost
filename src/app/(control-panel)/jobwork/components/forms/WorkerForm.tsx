import { useEffect, useState } from 'react';
import { Alert, Autocomplete, Chip, FormControlLabel, Switch, TextField, Typography } from '@mui/material';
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
			title={form.id ? `Edit job worker ${form.worker_code ?? ''}` : 'Add job worker'}
			saving={isPending}
			onClose={onClose}
			onSubmit={submit}
			maxWidth="md"
		>
			<Typography
				variant="subtitle2"
				color="text.secondary"
			>
				Basic details
			</Typography>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<TextField
					label="Worker / firm name"
					required
					{...text('name')}
				/>
				<TextField
					label="Contact person"
					{...text('contact_person')}
				/>
				<TextField
					label="Phone"
					required
					{...text('phone')}
				/>
				<TextField
					label="Alternate phone"
					{...text('alternate_phone')}
				/>
				<TextField
					label="Email"
					type="email"
					{...text('email')}
				/>
			</div>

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
				noOptionsText={categoriesError ? 'Could not load categories — check Job Work permission' : 'No categories found — run Job Work setup first'}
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
						label="Can do (categories)"
						helperText="Which stages this worker is able to do"
					/>
				)}
			/>

			<Typography
				variant="subtitle2"
				color="text.secondary"
			>
				Address
			</Typography>
			<TextField
				label="Address"
				multiline
				minRows={2}
				{...text('address')}
			/>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
				<TextField
					label="City"
					{...text('city')}
				/>
				<TextField
					label="State"
					{...text('state')}
				/>
				<TextField
					label="Pincode"
					{...text('pincode')}
				/>
			</div>

			<Typography
				variant="subtitle2"
				color="text.secondary"
			>
				Tax & bank
			</Typography>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<TextField
					label="GST number"
					{...text('gst_number')}
				/>
				<TextField
					label="PAN number"
					{...text('pan_number')}
				/>
				<TextField
					label="Bank name"
					{...text('bank_name')}
				/>
				<TextField
					label="Account number"
					{...text('bank_account_number')}
				/>
				<TextField
					label="IFSC"
					{...text('bank_ifsc')}
				/>
			</div>

			<TextField
				label="Remarks"
				multiline
				minRows={2}
				{...text('remarks')}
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
