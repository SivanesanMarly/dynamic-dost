import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import Link from '@fuse/core/Link';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import clsx from 'clsx';
import Popover, { PopoverProps } from '@mui/material/Popover';
import useUser from '@auth/useUser';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';

type UserMenuProps = {
	className?: string;
	popoverProps?: Partial<PopoverProps>;
	arrowIcon?: string;
	dense?: boolean;
	onlyAvatar?: boolean;
};

function UserMenu(props: UserMenuProps) {
	const {
		className,
		popoverProps,
		arrowIcon = 'lucide:chevron-up',
		dense = false,
		onlyAvatar = false
	} = props;
	const { data: user, signOut, isGuest } = useUser();
	const [userMenu, setUserMenu] = useState<HTMLElement | null>(null);

	const userMenuClick = (event: React.MouseEvent<HTMLElement>) =>
		setUserMenu(event.currentTarget);
	const userMenuClose = () => setUserMenu(null);

	if (!user) return null;

	const initial = user?.displayName?.[0]?.toUpperCase() ?? 'U';

	return (
		<>
			<Button
				className={clsx(
					'user-menu flex w-full shrink-0 justify-start rounded-xl',
					onlyAvatar
						? 'min-w-0 p-0'
						: dense
						? 'h-11 min-h-11 gap-2.5 px-2'
						: 'h-14 min-h-14 gap-3',
					className
				)}
				onClick={userMenuClick}
				color="inherit"
				sx={{ textTransform: 'none' }}
			>
				{user?.photoURL ? (
					<Avatar
						className={clsx('rounded-lg', dense ? 'h-8 w-8' : 'h-10 w-10')}
						alt={user?.displayName}
						src={user.photoURL}
						variant="rounded"
					/>
				) : (
					<Avatar
						className={clsx('rounded-lg text-white', dense ? 'h-8 w-8' : 'h-10 w-10')}
						sx={{
							background:
								'linear-gradient(135deg, #6366f1 0%, #0ea5e9 50%, #14b8a6 100%)',
							fontWeight: 700,
							fontSize: dense ? 13 : 15,
							boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.25)'
						}}
					>
						{initial}
					</Avatar>
				)}

				{!onlyAvatar && (
					<>
						<Box className="flex min-w-0 flex-auto flex-col text-left">
							<Typography
								className={clsx(
									'truncate leading-tight font-semibold tracking-tight',
									dense ? 'text-sm' : 'text-[15px]'
								)}
							>
								{user?.displayName}
							</Typography>
							<Typography className="truncate text-xs leading-tight text-slate-500 dark:text-slate-400">
								{user?.email}
							</Typography>
						</Box>
						<FuseSvgIcon size={14} className="shrink-0 text-slate-400">
							{arrowIcon}
						</FuseSvgIcon>
					</>
				)}
			</Button>

			<Popover
				open={Boolean(userMenu)}
				anchorEl={userMenu}
				onClose={userMenuClose}
				anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
				transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}
				classes={{ paper: 'mt-2 min-w-64 rounded-2xl shadow-xl overflow-hidden' }}
				{...popoverProps}
			>
				{/* Header */}
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						gap: 1.5,
						px: 2,
						py: 2,
						background: (theme) =>
							theme.palette.mode === 'dark'
								? 'linear-gradient(135deg, rgba(79,70,229,0.18), rgba(20,184,166,0.08))'
								: 'linear-gradient(135deg, rgba(79,70,229,0.08), rgba(20,184,166,0.04))',
						borderBottom: 1,
						borderColor: 'divider'
					}}
				>
					<Avatar
						className="h-11 w-11 rounded-xl text-white"
						sx={{
							background:
								'linear-gradient(135deg, #6366f1 0%, #0ea5e9 50%, #14b8a6 100%)',
							fontWeight: 700,
							fontSize: 16,
							boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.25)'
						}}
					>
						{initial}
					</Avatar>
					<Box className="min-w-0">
						<Typography className="truncate text-sm font-semibold">
							{user?.displayName}
						</Typography>
						<Typography className="truncate text-xs text-slate-500 dark:text-slate-400">
							{user?.email}
						</Typography>
					</Box>
				</Box>

				{isGuest ? (
					<>
						<MenuItem component={Link} to="/sign-in" role="button" sx={{ py: 1.25 }}>
							<ListItemIcon>
								<FuseSvgIcon size={18}>lucide:log-in</FuseSvgIcon>
							</ListItemIcon>
							<ListItemText primary="Sign In" />
						</MenuItem>
						<MenuItem component={Link} to="/sign-up" role="button" sx={{ py: 1.25 }}>
							<ListItemIcon>
								<FuseSvgIcon size={18}>lucide:user-plus</FuseSvgIcon>
							</ListItemIcon>
							<ListItemText primary="Sign up" />
						</MenuItem>
					</>
				) : (
					<>
						<Divider />
						<MenuItem
							onClick={() => signOut()}
							sx={{
								color: 'error.main',
								py: 1.5,
								'&:hover': { bgcolor: 'rgba(239,68,68,0.08)' }
							}}
						>
							<ListItemIcon sx={{ color: 'inherit' }}>
								<FuseSvgIcon size={18}>lucide:log-out</FuseSvgIcon>
							</ListItemIcon>
							<ListItemText primary="Sign out" />
						</MenuItem>
					</>
				)}
			</Popover>
		</>
	);
}

export default UserMenu;