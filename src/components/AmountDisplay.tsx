interface AmountDisplayProps {
	value: number | string | null | undefined;
	currency?: string;
	locale?: string;
	fallback?: string;
}

export default function AmountDisplay({
	value,
	currency = 'INR',
	locale = 'en-IN',
	fallback = '₹0.00'
}: AmountDisplayProps) {
	const num = Number(value ?? 0);
	if (isNaN(num)) return <span>{fallback}</span>;
	return (
		<span>
			{num.toLocaleString(locale, { style: 'currency', currency, maximumFractionDigits: 2 })}
		</span>
	);
}
