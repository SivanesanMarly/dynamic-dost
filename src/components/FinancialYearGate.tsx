'use client';

import {
	Box,
	Chip,
	CircularProgress,
	Dialog,
	DialogContent,
	DialogTitle,
	List,
	ListItemButton,
	ListItemText,
	Typography,
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import useUser from '@auth/useUser';
import { useFinancialYearContext } from '@/contexts/FinancialYearContext';
import { useFinancialYears } from '@/app/(control-panel)/accounting/api/hooks/useFinancialYears';
import { FinancialYear } from '@/app/(control-panel)/accounting/api/types';

function FYSelectorDialog() {
	const { setSelectedFY } = useFinancialYearContext();
	const { data: years = [], isLoading } = useFinancialYears();

	const handleSelect = (fy: FinancialYear) => {
		setSelectedFY(fy);
	};

	return (
		<Dialog open fullWidth maxWidth="sm" disableEscapeKeyDown>
			<DialogTitle>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
					<FuseSvgIcon sx={{ color: 'primary.main' }}>lucide:calendar-range</FuseSvgIcon>
					<Typography variant="h6" fontWeight={700}>
						Select Financial Year
					</Typography>
				</Box>
				<Typography variant="body2" color="text.secondary" mt={0.5}>
					Choose the financial year you want to work in.
				</Typography>
			</DialogTitle>

			<DialogContent dividers sx={{ p: 0 }}>
				{isLoading && (
					<Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
						<CircularProgress />
					</Box>
				)}

				{!isLoading && years.length === 0 && (
					<Box sx={{ py: 6, textAlign: 'center' }}>
						<FuseSvgIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }}>
							lucide:calendar-x
						</FuseSvgIcon>
						<Typography variant="body1" color="text.secondary">
							No financial years configured.
						</Typography>
						<Typography variant="body2" color="text.disabled" mt={0.5}>
							Ask your administrator to create a financial year first.
						</Typography>
					</Box>
				)}

				{!isLoading && years.length > 0 && (
					<List disablePadding>
						{years.map((fy) => (
							<ListItemButton
								key={fy.id}
								onClick={() => handleSelect(fy)}
								sx={{
									px: 3,
									py: 1.5,
									borderBottom: '1px solid',
									borderColor: 'divider',
									'&:last-child': { borderBottom: 0 },
									'&:hover': { bgcolor: 'action.hover' },
								}}
							>
								<ListItemText
									primary={
										<Typography variant="body1" fontWeight={600}>
											{fy.name}
										</Typography>
									}
									secondary={`${fy.start_date}  →  ${fy.end_date}`}
								/>
								<Box sx={{ ml: 2, flexShrink: 0 }}>
									{fy.is_current && (
										<Chip label="Active" size="small" color="success" />
									)}
									{fy.is_closed && (
										<Chip label="Closed" size="small" color="error" />
									)}
									{!fy.is_current && !fy.is_closed && (
										<Chip label="Open" size="small" color="default" />
									)}
								</Box>
							</ListItemButton>
						))}
					</List>
				)}
			</DialogContent>
		</Dialog>
	);
}

function FinancialYearGate({ children }: { children: React.ReactNode }) {
	const { isGuest } = useUser();
	const { selectedFY } = useFinancialYearContext();

	const needsSelection = !isGuest && !selectedFY;

	return (
		<>
			{children}
			{needsSelection && <FYSelectorDialog />}
		</>
	);
}

export default FinancialYearGate;
