import { toWords } from 'number-to-words';

export const convertToRupeesWords = (amount: number) => {
	if (!amount) return '₹0 Only';

	const rupees = Math.floor(amount);
	const paise = Math.round((amount - rupees) * 100);

	let words = `₹ ${toWords(rupees)} Rupees`;

	if (paise > 0) {
		words += ` and ${toWords(paise)} Paise`;
	}

	return words + ' Only';
};

export const formatRupees = (value: number) => {
	if (!value) return '₹0.00';

	return new Intl.NumberFormat('en-IN', {
		style: 'currency',
		currency: 'INR',
		maximumFractionDigits: 2
	}).format(value);
};
