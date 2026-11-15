'use client';

import Button, { ButtonProps } from '@mui/material/Button';
import { useNavigate, useParams } from 'react-router';
import { useFormContext } from 'react-hook-form';
import { enqueueSnackbar } from 'notistack';
import { HTTPError } from 'ky';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { DRFError, flattenErrorsWithKeys, setDRFErrors } from '@/utils/drfErrors';
import { useCreateCompany } from '../../api/hooks/useCreateCompany';
import { useUpdateCompany } from '../../api/hooks/useUpdateCompany';
import { CompanyFormValues, CompanyUpdateInput } from '../../api/types';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import { motion } from 'motion/react';
import { ReactNode } from 'react';
import PageBreadcrumb from 'src/components/PageBreadcrumb';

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

type GradientButtonProps = ButtonProps & { accent: AdminAccent; to?: string };

/** Primary call-to-action, tinted with the module accent. */
function GradientButton({ accent, sx, ...rest }: GradientButtonProps) {
	return (
		<Button
			variant="contained"
			disableElevation
			{...rest}
			sx={[
				{
					borderRadius: 2.5,
					px: 2.5,
					height: 40,
					fontWeight: 600,
					textTransform: 'none',
					whiteSpace: 'nowrap',
					color: '#fff',
					background: accent.gradient,
					boxShadow: `0 8px 20px -10px ${accent.shadow}`,
					'&:hover': { background: accent.gradientHover },
					'&.Mui-disabled': { opacity: 0.55, color: '#fff', background: accent.gradient }
				},
				...(Array.isArray(sx) ? sx : [sx])
			]}
		/>
	);
}

type AdminPageHeaderProps = {
	accent: AdminAccent;
	/** lucide icon name, e.g. "lucide:users" */
	icon?: string;
	/** Shown instead of the icon (e.g. a user's initial) */
	avatarText?: string;
	title: string;
	subtitle?: string;
	actions?: ReactNode;
};

/**
 * Breadcrumb + icon tile + title on the left, actions on the right.
 * On phones the actions drop below the title and stretch to full width.
 */
function AdminPageHeader({ accent, icon, avatarText, title, subtitle, actions }: AdminPageHeaderProps) {
	return (
		<div className="flex w-full flex-col px-4 pt-4 pb-3 sm:px-6">
			<PageBreadcrumb className="mb-3 max-w-full" />

			<div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
				<motion.div
					className="flex min-w-0 items-center gap-3"
					initial={{ opacity: 0, y: 6 }}
					animate={{ opacity: 1, y: 0, transition: { duration: 0.25 } }}
				>
					<Box
						sx={{
							width: 44,
							height: 44,
							borderRadius: 2.5,
							bgcolor: accent.tint,
							color: accent.solid,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							flexShrink: 0,
							fontWeight: 800,
							fontSize: 17,
							border: '1px solid',
							borderColor: accent.tintBorder
						}}
					>
						{avatarText ? avatarText : icon ? <FuseSvgIcon size={22}>{icon}</FuseSvgIcon> : null}
					</Box>

					<div className="flex min-w-0 flex-col gap-1">
						<Typography className="truncate text-xl leading-tight font-bold tracking-tight sm:text-2xl">
							{title}
						</Typography>
						{subtitle && (
							<Typography className="truncate text-[13px] leading-snug text-slate-500 dark:text-slate-400">
								{subtitle}
							</Typography>
						)}
					</div>
				</motion.div>

				{actions && (
					<div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto sm:justify-end [&>*]:flex-1 sm:[&>*]:flex-none">
						{actions}
					</div>
				)}
			</div>
		</div>
	);
}

/* ===== Page ===== */

const accent = ADMIN_ACCENTS.companies;

function CompanyHeader() {
	const { companyId } = useParams<{ companyId: string }>();
	const isNew = companyId === 'new';
	const navigate = useNavigate();

	const { handleSubmit, setError, watch } = useFormContext<CompanyFormValues>();
	const { mutate: createCompany, isPending: creating } = useCreateCompany();
	const { mutate: updateCompany, isPending: updating } = useUpdateCompany();
	const name = watch('name');

	const onError = async (error: HTTPError) => {
		const body = (await error.response.json().catch(() => null)) as DRFError | null;
		if (!body) {
			enqueueSnackbar('Could not save the company. Please try again.', { variant: 'error' });
			return;
		}
		setDRFErrors(body, setError);
		enqueueSnackbar(flattenErrorsWithKeys(body).join(', '), { variant: 'error' });
	};

	/** Required fields are checked first; the API is only called when the form is valid. */
	const save = handleSubmit(
		(data) => {
			if (isNew) {
				createCompany(data, {
					onSuccess(created) {
						enqueueSnackbar('Company created', { variant: 'success' });
						navigate(`/apps/companies/list/${created.id}`);
					},
					onError
				});
			} else {
				const payload: CompanyUpdateInput = { id: Number(companyId), ...data };
				updateCompany(payload, {
					onSuccess: () => enqueueSnackbar('Company updated', { variant: 'success' }),
					onError
				});
			}
		},
		() => enqueueSnackbar('Please fix the highlighted fields', { variant: 'warning' })
	);

	return (
		<AdminPageHeader
			accent={accent}
			icon="lucide:building-2"
			title={isNew ? 'Add company' : name || 'Edit company'}
			subtitle={isNew ? 'Add a new organisation to the system' : 'Update details, addresses and document settings'}
			actions={
				<>
					<Button
						variant="outlined"
						color="inherit"
						onClick={() => navigate('/apps/companies/list')}
						startIcon={<FuseSvgIcon size={16}>lucide:arrow-left</FuseSvgIcon>}
						sx={{ borderRadius: 2.5, px: 2, height: 40, fontWeight: 600, textTransform: 'none', borderColor: 'divider' }}
					>
						Back
					</Button>
					<GradientButton
						accent={accent}
						onClick={() => save()}
						disabled={creating || updating}
						startIcon={<FuseSvgIcon size={16}>lucide:save</FuseSvgIcon>}
					>
						{creating || updating ? 'Saving…' : isNew ? 'Create company' : 'Save changes'}
					</GradientButton>
				</>
			}
		/>
	);
}

export default CompanyHeader;
