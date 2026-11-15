import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import { useEffect } from 'react';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useFinancialYears } from '@/app/(control-panel)/accounting/api/hooks/useFinancialYears';
import { useFinancialYearContext } from '@/contexts/FinancialYearContext';
import { FinancialYear } from '@/app/(control-panel)/accounting/api/types';

function getFYStatus(fy: FinancialYear) {
	if (fy.is_closed) return 'closed';
	if (fy.is_current) return 'active';
	return 'open';
}

function FinancialYearSwitcher() {
	const { data: years = [], isLoading } = useFinancialYears();
	const { selectedFY, setSelectedFY } = useFinancialYearContext();

	useEffect(() => {
		if (!selectedFY && years.length > 0) {
			const current = years.find((y) => y.is_current) ?? years[0];
			setSelectedFY(current);
		}
	}, [years, selectedFY, setSelectedFY]);

	if (isLoading || years.length === 0) return null;

	const effectiveFY =
		selectedFY ?? years.find((y) => y.is_current) ?? years[0];
	const status = getFYStatus(effectiveFY);
	const badgeColor =
		status === 'closed' ? 'error' : status === 'active' ? 'success' : 'default';

	const handleChange = (id: number) => {
		const fy = years.find((y) => y.id === id);
		if (fy) setSelectedFY(fy);
	};

	return (
		<Select
			value={effectiveFY?.id ?? ''}
			onChange={(e) => handleChange(Number(e.target.value))}
			displayEmpty
			size="small"
			renderValue={() => (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
					<FuseSvgIcon
						size={14}
						className="text-slate-500 dark:text-slate-400"
					>
						lucide:calendar
					</FuseSvgIcon>
					<Typography className="text-sm font-semibold">
						{effectiveFY?.name}
					</Typography>
					<Box
						sx={{
							width: 6,
							height: 6,
							borderRadius: '50%',
							bgcolor: `${badgeColor}.main`,
							boxShadow: `0 0 6px currentColor`
						}}
					/>
				</Box>
			)}
			sx={{
				bgcolor: 'transparent',
				borderRadius: 2,
				'& .MuiOutlinedInput-notchedOutline': { border: 'none' },
				'& .MuiInputBase-input': { padding: '6px 26px 6px 8px!important' },
				'& .MuiSelect-icon': { width: 18, right: 4, color: 'text.secondary' },
				'&:hover': { bgcolor: 'action.hover' }
			}}
		>
			{years.map((fy) => {
				const s = getFYStatus(fy);
				return (
					<MenuItem key={fy.id} value={fy.id}>
						<ListItemText
							primary={fy.name}
							secondary={`${fy.start_date} → ${fy.end_date}`}
						/>
						{s === 'active' && (
							<Chip label="Active" size="small" color="success" sx={{ ml: 1 }} />
						)}
						{s === 'closed' && (
							<Chip label="Closed" size="small" color="error" sx={{ ml: 1 }} />
						)}
					</MenuItem>
				);
			})}
		</Select>
	);
}

export default FinancialYearSwitcher;