'use client';

import { Controller, Control } from 'react-hook-form';
import {
	Box,
	CircularProgress,
	MenuItem,
	TextField,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useRolesByCompany } from '../../../api/hooks/useRolesByCompany';

/* ===== Shared admin UI (kept in this file) ===== */

/**
 * Shared look for the Administration pages (Users, Roles, Companies).
 * One accent per module, everything else (borders, surfaces, text) comes from the MUI theme
 * so light and dark mode both work.
 */
type AdminAccent = {
	/** Solid colour for icons, links and focus */
	solid: string;
	/** Gradient used only on the primary call-to-action and the avatar tile */
	gradient: string;
	gradientHover: string;
	/** Soft background for icon tiles, selected rows, chips */
	tint: string;
	/** Soft border for selected items */
	tintBorder: string;
	/** Glow under the primary button */
	shadow: string;
};

const ADMIN_ACCENTS = {
	users: {
		solid: '#6366f1',
		gradient: 'linear-gradient(135deg, #6366f1 0%, #3b82f6 100%)',
		gradientHover: 'linear-gradient(135deg, #4f46e5 0%, #2563eb 100%)',
		tint: 'rgba(99, 102, 241, 0.12)',
		tintBorder: 'rgba(99, 102, 241, 0.45)',
		shadow: 'rgba(79, 70, 229, 0.45)'
	},
	roles: {
		solid: '#8b5cf6',
		gradient: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
		gradientHover: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
		tint: 'rgba(139, 92, 246, 0.12)',
		tintBorder: 'rgba(139, 92, 246, 0.45)',
		shadow: 'rgba(139, 92, 246, 0.45)'
	},
	companies: {
		solid: '#10b981',
		gradient: 'linear-gradient(135deg, #10b981 0%, #3b82f6 100%)',
		gradientHover: 'linear-gradient(135deg, #059669 0%, #2563eb 100%)',
		tint: 'rgba(16, 185, 129, 0.12)',
		tintBorder: 'rgba(16, 185, 129, 0.45)',
		shadow: 'rgba(16, 185, 129, 0.45)'
	}
} satisfies Record<string, AdminAccent>;

const cardSx = {
	borderRadius: 3,
	border: 1,
	borderColor: 'divider',
	bgcolor: 'background.paper',
	boxShadow: 'none'
} as const;

/** Shared rounded input look used by every admin form */
const inputSx = { '& .MuiOutlinedInput-root': { borderRadius: 2 } } as const;

/* ===== Page ===== */

interface Props {
	company: { id: number; name: string };
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	control: Control<any>;
}

/** One role picker per assigned company. */
function CompanyRoleSelector({ company, control }: Props) {
	const { data: roles = [], isLoading } = useRolesByCompany(company.id);

	return (
		<Controller
			name={`company_role_map.${company.id}`}
			control={control}
			defaultValue={null}
			render={({ field }) => (
				<TextField
					select
					{...field}
					label={
						<Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
							<FuseSvgIcon size={13}>lucide:building-2</FuseSvgIcon>
							<Typography component="span" sx={{ fontSize: 'inherit' }}>
								{company.name}
							</Typography>
						</Box>
					}
					fullWidth
					value={field.value ?? ''}
					onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : null)}
					sx={inputSx}
					slotProps={{
						input: { endAdornment: isLoading ? <CircularProgress size={16} sx={{ mr: 2 }} /> : undefined }
					}}
				>
					<MenuItem value="">
						<em>No role</em>
					</MenuItem>
					{roles.map((role) => (
						<MenuItem key={role.id} value={role.id}>
							{role.display_name || role.name}
						</MenuItem>
					))}
				</TextField>
			)}
		/>
	);
}

export default CompanyRoleSelector;
