import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import { useEffect, useState } from 'react';
import { useTheme } from '@mui/material/styles';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';

type Company = { id: number; name: string; logo?: string; darkLogo?: string };

type Props = {
	companies: Company[];
	defaultCompany: Company;
	onChange: (company: Company) => void;
};

function CompanySwitcher({ companies, defaultCompany, onChange }: Props) {
	const theme = useTheme();
	const [selectedCompanyId, setSelectedCompanyId] = useState<number>(
		defaultCompany?.id
	);

	useEffect(() => {
		const saved = localStorage.getItem('company_id');
		if (saved) setSelectedCompanyId(Number(saved));
	}, []);

	const selectedCompany =
		companies.find((c) => c.id === selectedCompanyId) || defaultCompany;

	const handleChange = (value: number) => {
		setSelectedCompanyId(value);
		const company = companies.find((c) => c.id === value);
		if (!company) return;
		localStorage.setItem('company_id', String(company.id));
		onChange(company);
	};

	return (
		<Select
			value={selectedCompanyId}
			onChange={(e) => handleChange(Number(e.target.value))}
			displayEmpty
			renderValue={() => (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
					<Box
						sx={{
							width: 22,
							height: 22,
							borderRadius: 1,
							background: 'linear-gradient(135deg, #4f46e5, #14b8a6)',
							color: '#fff',
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							fontSize: 11,
							fontWeight: 800,
							flexShrink: 0,
							boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.25)'
						}}
					>
						{selectedCompany?.name?.[0]?.toUpperCase() ?? 'C'}
					</Box>
					<Typography className="max-w-[140px] truncate text-sm font-semibold">
						{selectedCompany?.name}
					</Typography>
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
			size="small"
		>
			{companies.map((company) => (
				<MenuItem key={company.id} value={company.id}>
					{company.logo && (
						<ListItemIcon>
							<img
								src={
									theme.palette.mode === 'dark'
										? company.darkLogo || company.logo
										: company.logo
								}
								alt={company.name}
								width={16}
								height={16}
							/>
						</ListItemIcon>
					)}
					<ListItemText
						primary={company.name}
						classes={{ primary: 'text-sm font-semibold' }}
					/>
				</MenuItem>
			))}
		</Select>
	);
}

export default CompanySwitcher;