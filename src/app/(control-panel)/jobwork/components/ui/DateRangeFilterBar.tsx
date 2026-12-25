import { Box, Button, Chip, Stack, TextField, Typography } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';

export interface DateRangeValue {
	date_from: string;
	date_to: string;
}

function toIsoDate(d: Date): string {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}

export function getTodayIso(): string {
	return toIsoDate(new Date());
}

function presetRange(preset: 'today' | '7d' | 'month' | '30d'): DateRangeValue {
	const now = new Date();
	const today = toIsoDate(now);
	if (preset === 'today') return { date_from: today, date_to: today };
	if (preset === '7d') {
		const start = new Date(now);
		start.setDate(start.getDate() - 6);
		return { date_from: toIsoDate(start), date_to: today };
	}
	if (preset === 'month') {
		const start = new Date(now.getFullYear(), now.getMonth(), 1);
		return { date_from: toIsoDate(start), date_to: today };
	}
	const start = new Date(now);
	start.setDate(start.getDate() - 29);
	return { date_from: toIsoDate(start), date_to: today };
}

export function DateRangeFilterBar({
	value,
	onChange,
	label = 'Date Range',
	compact = false
}: {
	value: DateRangeValue;
	onChange: (next: DateRangeValue) => void;
	label?: string;
	compact?: boolean;
}) {
	const today = getTodayIso();
	const isAll = !value.date_from && !value.date_to;
	const pToday = presetRange('today');
	const p7 = presetRange('7d');
	const pMonth = presetRange('month');
	const p30 = presetRange('30d');

	const match = (r: DateRangeValue) => value.date_from === r.date_from && value.date_to === r.date_to;

	return (
		<Box
			sx={{
				display: 'flex',
				flexWrap: 'wrap',
				alignItems: 'center',
				gap: 1.25,
				px: compact ? 1.25 : 1.75,
				py: compact ? 0.9 : 1.15,
				borderRadius: 2,
				bgcolor: 'background.paper',
				border: '1px solid',
				borderColor: 'divider'
			}}
		>
			<Stack direction="row" spacing={0.75} alignItems="center" sx={{ mr: 0.5 }}>
				<FuseSvgIcon size={16} color="action">
					lucide:calendar-days
				</FuseSvgIcon>
				<Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
					{label}:
				</Typography>
			</Stack>

			<TextField
				size="small"
				type="date"
				label="From"
				value={value.date_from}
				onChange={(e) => onChange({ ...value, date_from: e.target.value })}
				InputLabelProps={{ shrink: true }}
				sx={{ width: 152, '& .MuiInputBase-input': { py: 0.65, fontSize: '0.8rem' } }}
			/>
			<TextField
				size="small"
				type="date"
				label="To"
				value={value.date_to}
				onChange={(e) => onChange({ ...value, date_to: e.target.value })}
				InputLabelProps={{ shrink: true }}
				inputProps={{ max: today > (value.date_to || '') ? undefined : undefined }}
				sx={{ width: 152, '& .MuiInputBase-input': { py: 0.65, fontSize: '0.8rem' } }}
			/>

			<Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap>
				<Chip
					size="small"
					label="All"
					clickable
					color={isAll ? 'primary' : 'default'}
					variant={isAll ? 'filled' : 'outlined'}
					onClick={() => onChange({ date_from: '', date_to: '' })}
				/>
				<Chip
					size="small"
					label="Today"
					clickable
					color={match(pToday) ? 'primary' : 'default'}
					variant={match(pToday) ? 'filled' : 'outlined'}
					onClick={() => onChange(pToday)}
				/>
				<Chip
					size="small"
					label="Last 7D"
					clickable
					color={match(p7) ? 'primary' : 'default'}
					variant={match(p7) ? 'filled' : 'outlined'}
					onClick={() => onChange(p7)}
				/>
				<Chip
					size="small"
					label="This Month"
					clickable
					color={match(pMonth) ? 'primary' : 'default'}
					variant={match(pMonth) ? 'filled' : 'outlined'}
					onClick={() => onChange(pMonth)}
				/>
				<Chip
					size="small"
					label="Last 30D"
					clickable
					color={match(p30) ? 'primary' : 'default'}
					variant={match(p30) ? 'filled' : 'outlined'}
					onClick={() => onChange(p30)}
				/>
			</Stack>

			{!isAll && (
				<Button
					size="small"
					color="inherit"
					onClick={() => onChange({ date_from: '', date_to: '' })}
					startIcon={<FuseSvgIcon size={14}>lucide:x</FuseSvgIcon>}
					sx={{ ml: 'auto', textTransform: 'none' }}
				>
					Clear
				</Button>
			)}
		</Box>
	);
}
