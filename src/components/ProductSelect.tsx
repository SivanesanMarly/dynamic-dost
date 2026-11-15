import { Autocomplete, TextField } from '@mui/material';
import { useProducts } from '@/app/(control-panel)/products/api/hooks/useProducts';

interface ProductSelectProps {
	value: number | string | null | undefined;
	onChange: (id: number | undefined) => void;
	label?: string;
	placeholder?: string;
	error?: boolean;
	helperText?: string;
	size?: 'small' | 'medium';
	fullWidth?: boolean;
	disabled?: boolean;
}

export default function ProductSelect({
	value,
	onChange,
	label = 'Product',
	placeholder = 'Select product',
	error,
	helperText,
	size = 'medium',
	fullWidth = true,
	disabled
}: ProductSelectProps) {
	const { data: products = [], isLoading } = useProducts();

	return (
		<Autocomplete
			fullWidth={fullWidth}
			disabled={disabled}
			loading={isLoading}
			options={products}
			value={products.find((p) => p.id === value) ?? null}
			onChange={(_, val) => onChange(val?.id)}
			getOptionLabel={(o) => `[${o.id}] ${o.product_code} – ${o.name}`}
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
