'use client';

import { useState } from 'react';
import {
	Box,
	Button,
	Chip,
	CircularProgress,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	IconButton,
	List,
	ListItemButton,
	ListItemText,
	Stack,
	Typography,
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import useUser from '@auth/useUser';
import { useFinancialYearContext } from '@/contexts/FinancialYearContext';
import {
	useActivateFinancialYear,
	useCreateFinancialYear,
	useFinancialYears,
} from '@/app/(control-panel)/accounting/api/hooks/useFinancialYears';
import { FinancialYear } from '@/app/(control-panel)/accounting/api/types';

function currentIndianFY() {
	const now = new Date();
	const startYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
	const endYear = startYear + 1;
	return {
		name: `FY ${startYear}-${String(endYear).slice(-2)}`,
		start_date: `${startYear}-04-01`,
		end_date: `${endYear}-03-31`,
	};
}

function FYSelectorDialog({ onDismiss }: { onDismiss: () => void }) {
	const { setSelectedFY } = useFinancialYearContext();
	const { data: years = [], isLoading } = useFinancialYears();
	const createFY = useCreateFinancialYear();
	const activateFY = useActivateFinancialYear();
	const [createError, setCreateError] = useState('');

	const handleSelect = (fy: FinancialYear) => {
		setSelectedFY(fy);
	};

	const handleQuickCreate = async () => {
		setCreateError('');
		try {
			const spec = currentIndianFY();
			const created = await createFY.mutateAsync(spec);
			const activated = await activateFY.mutateAsync(created.id).catch(() => created);
			setSelectedFY(activated);
		} catch {
			setCreateError('Could not create financial year. You can dismiss this popup and create it under Accounts.');
		}
	};

	const defaultFY = currentIndianFY();

	return (
		<Dialog open fullWidth maxWidth="sm" onClose={onDismiss}>
			<DialogTitle>
				<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
						<FuseSvgIcon sx={{ color: 'primary.main' }}>lucide:calendar-range</FuseSvgIcon>
						<Typography variant="h6" fontWeight={700}>
							Select Financial Year
						</Typography>
					</Box>
					<IconButton size="small" onClick={onDismiss} aria-label="Close">
						<FuseSvgIcon size={18}>lucide:x</FuseSvgIcon>
					</IconButton>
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
					<Box sx={{ py: 5, px: 3, textAlign: 'center' }}>
						<FuseSvgIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }}>
							lucide:calendar-x
						</FuseSvgIcon>
						<Typography variant="body1" color="text.secondary" fontWeight={600}>
							No financial years configured.
						</Typography>
						<Typography variant="body2" color="text.disabled" mt={0.5} mb={2.5}>
							Create {defaultFY.name} ({defaultFY.start_date} → {defaultFY.end_date}) now or close this dialog.
						</Typography>
						{createError && (
							<Typography variant="caption" color="error" display="block" mb={1.5}>
								{createError}
							</Typography>
						)}
						<Stack direction="row" spacing={1.5} justifyContent="center">
							<Button
								variant="contained"
								onClick={handleQuickCreate}
								disabled={createFY.isPending || activateFY.isPending}
								startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
							>
								{createFY.isPending ? 'Creating…' : `Create & Activate ${defaultFY.name}`}
							</Button>
							<Button variant="outlined" color="inherit" onClick={onDismiss}>
								Close for now
							</Button>
						</Stack>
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
			<DialogActions>
				<Button onClick={onDismiss} color="inherit">
					Close
				</Button>
			</DialogActions>
		</Dialog>
	);
}

function FinancialYearGate({ children }: { children: React.ReactNode }) {
	const { isGuest } = useUser();
	const { selectedFY } = useFinancialYearContext();
	const [dismissed, setDismissed] = useState(false);

	const needsSelection = !isGuest && !selectedFY && !dismissed;

	return (
		<>
			{children}
			{needsSelection && <FYSelectorDialog onDismiss={() => setDismissed(true)} />}
		</>
	);
}

export default FinancialYearGate;
