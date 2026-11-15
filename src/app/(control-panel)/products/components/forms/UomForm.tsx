// src/app/(control-panel)/products/components/forms/UomForm.tsx
import { FormControl, FormLabel, Switch, TextField } from '@mui/material';
import { Controller, useFormContext } from 'react-hook-form';
import { useParams } from 'react-router';
import { ADMIN_ACCENTS, FormSectionCard, inputSx } from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.uoms;

function UomForm() {
	const { uomId } = useParams() as { uomId: string };
	const { control } = useFormContext();
	const isNew = uomId === 'new';

	return (
		<div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
			<div className="flex min-w-0 flex-col gap-5">
				<FormSectionCard accent={accent} icon="lucide:ruler" title="Unit details" subtitle="Short code and display name">
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<Controller
							name="code"
							control={control}
							rules={{ required: 'Code is required' }}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									label="Code"
									required
									fullWidth
									disabled={!isNew}
									error={!!fieldState.error}
									helperText={fieldState.error?.message ?? 'Short code, e.g. KG, PCS'}
									sx={inputSx}
								/>
							)}
						/>
						<Controller
							name="name"
							control={control}
							rules={{ required: 'Name is required' }}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									label="Name"
									required autoFocus fullWidth
									error={!!fieldState.error}
									helperText={fieldState.error?.message ?? 'e.g. Kilogram, Pieces'}
									sx={inputSx}
								/>
							)}
						/>
					</div>
				</FormSectionCard>
			</div>
			<div className="flex min-w-0 flex-col gap-5 xl:sticky xl:top-4">
				<FormSectionCard accent={accent} icon="lucide:scale" title="Weight based" subtitle="Does this unit measure weight?">
					<Controller
						name="is_weight_based"
						control={control}
						defaultValue={true}
						render={({ field }) => (
							<div className="flex items-center justify-between gap-2">
								<div>
									<FormLabel component="div">Weight based</FormLabel>
									<div className="text-xs text-slate-500">
										{field.value ? 'Yes — stock tracked by weight' : 'No — stock tracked by count'}
									</div>
								</div>
								<Switch
									checked={!!field.value}
									onChange={(e) => field.onChange(e.target.checked)}
									inputProps={{ 'aria-label': 'Weight based' }}
								/>
							</div>
						)}
					/>
				</FormSectionCard>
			</div>
		</div>
	);
}

export default UomForm;