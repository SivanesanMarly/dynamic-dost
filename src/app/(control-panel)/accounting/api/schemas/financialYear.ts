import { z } from 'zod';

export const financialYearSchema = z
	.object({
		name: z.string().min(1, 'Name is required').max(20, 'Max 20 characters'),
		start_date: z
			.string()
			.min(1, 'Start date is required')
			.regex(/^\d{4}-04-01$/, 'Must start on April 1 (YYYY-04-01)'),
		end_date: z
			.string()
			.min(1, 'End date is required')
			.regex(/^\d{4}-03-31$/, 'Must end on March 31 (YYYY-03-31)'),
	})
	.refine(
		(d) => {
			const startYear = parseInt(d.start_date.slice(0, 4), 10);
			const endYear = parseInt(d.end_date.slice(0, 4), 10);
			return endYear === startYear + 1;
		},
		{ message: 'End year must be start year + 1', path: ['end_date'] }
	);

export type FinancialYearFormData = {
	name: string;
	start_date: string;
	end_date: string;
};

export function buildFYFromYear(year: number): FinancialYearFormData {
	const endYear = year + 1;
	const shortEnd = String(endYear).slice(2);
	return {
		name: `FY ${year}-${shortEnd}`,
		start_date: `${year}-04-01`,
		end_date: `${endYear}-03-31`,
	};
}
