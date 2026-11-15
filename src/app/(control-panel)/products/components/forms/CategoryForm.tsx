// src/app/(control-panel)/products/components/forms/CategoryForm.tsx
import { Autocomplete, FormControl, FormLabel, TextField } from '@mui/material';
import { Controller, useFormContext } from 'react-hook-form';
import { useParams } from 'react-router';
import { useCategories } from '../../api/hooks/useCategories';
import { ADMIN_ACCENTS, FormSectionCard, inputSx } from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.categories;

function CategoryForm() {
	const { categoryId } = useParams() as { categoryId: string };
	const { control } = useFormContext();
	const { data: categories, isLoading } = useCategories();

	return (
		<div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
			<div className="flex min-w-0 flex-col gap-5">
				<FormSectionCard accent={accent} icon="lucide:info" title="Category details" subtitle="Name and prefix">
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<Controller
							name="name"
							control={control}
							rules={{ required: 'Category name is required' }}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									label="Name"
									required autoFocus fullWidth
									error={!!fieldState.error}
									helperText={fieldState.error?.message}
									sx={inputSx}
								/>
							)}
						/>
						<Controller
							name="prefix"
							control={control}
							render={({ field, fieldState }) => (
								<TextField
									{...field}
									label="Prefix"
									fullWidth
									error={!!fieldState.error}
									helperText={fieldState.error?.message ?? 'Short code used in packing box numbers'}
									slotProps={{ htmlInput: { maxLength: 10 } }}
									sx={inputSx}
								/>
							)}
						/>
					</div>
				</FormSectionCard>
			</div>
			<div className="flex min-w-0 flex-col gap-5 xl:sticky xl:top-4">
				<FormSectionCard accent={accent} icon="lucide:corner-down-right" title="Hierarchy" subtitle="Optional parent category">
					<Controller
						name="parent"
						control={control}
						render={({ field, fieldState }) => {
							const selected = categories?.find((c) => c.id === field.value && c.id !== Number(categoryId)) || null;
							return (
								<FormControl fullWidth error={!!fieldState.error}>
									<FormLabel>Parent category</FormLabel>
									<Autocomplete
										options={(categories || []).filter((c) => c.id !== Number(categoryId))}
										value={selected}
										loading={isLoading}
										onChange={(_, v) => field.onChange(v?.id ?? null)}
										getOptionLabel={(o) => o.name}
										isOptionEqualToValue={(o, v) => o.id === v.id}
										renderInput={(params) => (
											<TextField
												{...params}
												placeholder="Select parent category"
												error={!!fieldState.error}
												helperText={fieldState.error?.message}
												sx={inputSx}
											/>
										)}
									/>
								</FormControl>
							);
						}}
					/>
				</FormSectionCard>
			</div>
		</div>
	);
}

export default CategoryForm;