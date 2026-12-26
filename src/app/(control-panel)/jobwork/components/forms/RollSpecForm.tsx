import { useEffect, useState } from 'react';
import { Alert, Autocomplete, FormControlLabel, Switch, TextField } from '@mui/material';
import { enqueueSnackbar } from 'notistack';
import FormDialog from '../ui/FormDialog';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';
import { useSaveItemRollSpec } from '../../api/hooks/useJobWork';
import { getErrorMessage } from '../../api/services/jobworkApi';
import { ItemRollSpec } from '../../api/types';

const EMPTY: ItemRollSpec = {
	product: 0,
	inches_per_roll: '',
	open_end_margin_inches: 1,
	close_end_margin_inches: 1.5,
	extra_percent: 2,
	remarks: '',
	is_active: true
};

type Props = { open: boolean; initial?: ItemRollSpec | null; onClose: () => void };

function RollSpecForm({ open, initial, onClose }: Props) {
	const [form, setForm] = useState<ItemRollSpec>(EMPTY);
	const {
		data: products = [],
		isLoading: productsLoading,
		isError: productsError,
		refetch: refetchProducts
	} = useProducts();
	const { mutateAsync, isPending } = useSaveItemRollSpec();

	const initialId = initial?.id ?? null;

	useEffect(() => {
		if (open) {
			setForm(initial ?? EMPTY);
			// Reload product master data when the dialog opens so newly-created
			// items and the selected company's items are immediately available.
			refetchProducts();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, initialId]);

	const set = <K extends keyof ItemRollSpec>(k: K, v: ItemRollSpec[K]) => setForm((f) => ({ ...f, [k]: v }));

	const submit = async () => {
		if (!form.product || !form.inches_per_roll || Number(form.inches_per_roll) <= 0) {
			enqueueSnackbar('Select an item and enter inches per roll', { variant: 'warning' });
			return;
		}

		try {
			await mutateAsync(form);
			enqueueSnackbar('Roll spec saved', { variant: 'success' });
			onClose();
		} catch (e) {
			enqueueSnackbar(await getErrorMessage(e), { variant: 'error' });
		}
	};

	const num = (k: keyof ItemRollSpec, label: string, helper?: string) => (
		<TextField
			label={label}
			type="number"
			value={form[k] as string | number}
			onChange={(e) => set(k, e.target.value as never)}
			helperText={helper}
			slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
		/>
	);

	return (
		<FormDialog
			open={open}
			title={form.id ? 'Edit item roll spec' : 'Add item roll spec'}
			saving={isPending}
			onClose={onClose}
			onSubmit={submit}
		>
			{productsError && (
				<Alert severity="error">
					Items could not be loaded. Verify that your role has access to Product Masters.
				</Alert>
			)}
			<Autocomplete
				options={products}
				loading={productsLoading}
				noOptionsText={productsError ? 'Could not load items — check Products permission' : 'No items found'}
				getOptionLabel={(o) => `${o.product_code} · ${o.name}`}
				isOptionEqualToValue={(a, b) => a.id === b.id}
				value={products.find((p) => p.id === form.product) ?? null}
				onChange={(_, v) => set('product', v?.id ?? 0)}
				disabled={!!form.id}
				renderInput={(p) => (
					<TextField
						{...p}
						label="Item (roll)"
						required
					/>
				)}
			/>
			{num('inches_per_roll', 'Inches per roll *', 'Total inches in one roll of this item')}
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
				{num('open_end_margin_inches', 'Open-end margin (inches)')}
				{num('close_end_margin_inches', 'Close-end margin (inches)')}
			</div>
			{num('extra_percent', 'Extra rolls (%)', 'Safety extra added to rolls required')}
			<TextField
				label="Remarks"
				value={form.remarks ?? ''}
				onChange={(e) => set('remarks', e.target.value)}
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

export default RollSpecForm;
