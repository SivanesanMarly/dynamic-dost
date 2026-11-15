import { Autocomplete, TextField } from '@mui/material';
import { useSuppliers } from '@/app/(control-panel)/suppliers/api/hooks/useSuppliers';

interface SupplierSelectProps {
	value: number | null | undefined;
	onChange: (id: number | undefined) => void;
	label?: string;
	placeholder?: string;
	error?: boolean;
	helperText?: string;
	size?: 'small' | 'medium';
	fullWidth?: boolean;
	disabled?: boolean;
}

export default function SupplierSelect({
	value,
	onChange,
	label = 'Supplier',
	placeholder = 'Select supplier',
	error,
	helperText,
	size = 'medium',
	fullWidth = true,
	disabled
}: SupplierSelectProps) {
	const { data: suppliers = [], isLoading } = useSuppliers();

	return (
		<Autocomplete
			fullWidth={fullWidth}
			disabled={disabled}
			loading={isLoading}
			options={suppliers}
			value={suppliers.find((s) => s.id === value) ?? null}
			onChange={(_, val) => onChange(val?.id)}
			getOptionLabel={(o) => o.name}
			isOptionEqualToValue={(o, v) => o.id === v.id}
			size={size}
			renderInput={(params) => (
				<TextField
					{...params}
					label={label}
					placeholder={placeholder}
					error={error}
					helperText={helperText}
				/>
			)}
		/>
	);
}
