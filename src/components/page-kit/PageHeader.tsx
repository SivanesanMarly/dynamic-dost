import { ReactNode } from 'react';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import PageBreadcrumb from 'src/components/PageBreadcrumb';

type Accent = {
	solid: string;
	gradient: string;
	tint: string;
	border: string;
};

const defaultAccent: Accent = {
	solid: '#2563eb',
	gradient: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
	tint: 'rgba(37, 99, 235, 0.11)',
	border: 'rgba(37, 99, 235, 0.34)'
};

type PageHeaderProps = {
	title: string;
	subtitle?: string;
	icon: string; // e.g. 'lucide:package'
	count?: number;
	actions?: ReactNode;
	accent?: Partial<Accent>;
};

/** Header for list pages: breadcrumb, icon tile, title + subtitle, primary actions on the right. */
function PageHeader({ title, subtitle, icon, count, actions, accent }: PageHeaderProps) {
	const colors = { ...defaultAccent, ...accent };
	return (
		<div className="flex w-full flex-col px-4 pt-4 pb-3 sm:px-6">
			<PageBreadcrumb className="mb-3 max-w-full" />
			<div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
				<div className="flex min-w-0 items-center gap-3.5">
					<div
						className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
						style={{
							backgroundColor: colors.tint,
							border: `1px solid ${colors.border}`,
							color: colors.solid
						}}
					>
						<FuseSvgIcon size={22}>{icon}</FuseSvgIcon>
					</div>
					<div className="min-w-0">
						<div className="flex items-center gap-2">
							<Typography className="truncate text-2xl leading-tight font-bold tracking-tight md:text-3xl">
								{title}
							</Typography>
							{typeof count === 'number' && (
								<Chip
									label={count.toLocaleString('en-IN')}
									size="small"
									variant="outlined"
									sx={{
										fontWeight: 700,
										color: colors.solid,
										borderColor: colors.border,
										bgcolor: colors.tint
									}}
								/>
							)}
						</div>
						{subtitle && (
							<Typography
								className="truncate text-sm"
								color="text.secondary"
							>
								{subtitle}
							</Typography>
						)}
					</div>
				</div>
				{actions && (
					<div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto sm:justify-end [&>*]:flex-1 sm:[&>*]:flex-none">
						{actions}
					</div>
				)}
			</div>
		</div>
	);
}

export default PageHeader;
