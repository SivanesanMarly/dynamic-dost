import { DatePicker } from '@mui/x-date-pickers/DatePicker';

interface DateRangeFilterProps {
	fromDate: Date | null;
	toDate: Date | null;
	onFromChange: (date: Date | null) => void;
	onToChange: (date: Date | null) => void;
}

/**
 * Reusable From/To date range picker for table filter bars.
 * Renders two DatePicker fields sized to fit a CSS grid column each.
 */
export default function DateRangeFilter({ fromDate, toDate, onFromChange, onToChange }: DateRangeFilterProps) {
	return (
		<div style={{ display: 'flex', gap: 8 }}>
			<DatePicker
				label="From Date"
				value={fromDate}
				onChange={onFromChange}
				slotProps={{ textField: { size: 'small', sx: { width: 160 } } }}
			/>
			<DatePicker
				label="To Date"
				value={toDate}
				onChange={onToChange}
				slotProps={{ textField: { size: 'small', sx: { width: 160 } } }}
			/>
		</div>
	);
}
