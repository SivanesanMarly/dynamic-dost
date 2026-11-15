import Toolbar from '@mui/material/Toolbar';
import clsx from 'clsx';
import { memo } from 'react';
import themeOptions from 'src/configs/themeOptions';
import _ from 'lodash';
import LightDarkModeToggle from 'src/components/LightDarkModeToggle';
import useFuseLayoutSettings from '@fuse/core/FuseLayout/useFuseLayoutSettings';
import FullScreenToggle from '../../components/FullScreenToggle';
import NavigationShortcuts from '../../components/navigation/NavigationShortcuts';
import NavigationSearch from '../../components/navigation/NavigationSearch';
import { Layout1ConfigDefaultsType } from '@/components/theme-layouts/layout1/Layout1Config';
import useThemeMediaQuery from '../../../../@fuse/hooks/useThemeMediaQuery';
import { AppBar, Box, Divider } from '@mui/material';
import ToolbarTheme from 'src/contexts/ToolbarTheme';
import AdjustFontSize from '../../components/AdjustFontSize';
import CompanySwitcher from '../../components/CompanySwitcher';
import FinancialYearSwitcher from '../../components/FinancialYearSwitcher';
import NavbarToggleButton from '../../components/navbar/NavbarToggleButton';
import UserMenu from '../../components/UserMenu';
import useUser from '@auth/useUser';
import { setGlobalHeaders } from '@/utils/api';

type ToolbarLayout1Props = { className?: string };

const pillSx = {
	display: 'flex',
	alignItems: 'center',
	gap: 0.75,
	borderRadius: 999,
	border: '1px solid',
	borderColor: (theme: any) =>
		theme.palette.mode === 'dark' ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.08)',
	bgcolor: (theme: any) =>
		theme.palette.mode === 'dark' ? 'rgba(15,23,42,0.5)' : 'rgba(248,250,252,0.85)',
	px: 1,
	py: 0.5,
	backdropFilter: 'blur(8px)',
	boxShadow: (theme: any) =>
		theme.palette.mode === 'dark'
			? 'inset 0 1px 0 rgba(255,255,255,0.04)'
			: '0 1px 3px rgba(15,23,42,0.04)',
	transition: 'all 180ms ease',
	'&:hover': {
		borderColor: (theme: any) =>
			theme.palette.mode === 'dark' ? 'rgba(99,102,241,0.35)' : 'rgba(79,70,229,0.25)',
		boxShadow: (theme: any) =>
			theme.palette.mode === 'dark'
				? '0 0 0 3px rgba(99,102,241,0.08)'
				: '0 2px 8px rgba(79,70,229,0.08)'
	}
};

function ToolbarLayout1(props: ToolbarLayout1Props) {
	const { className } = props;
	const { data: user } = useUser();
	const settings = useFuseLayoutSettings();
	const config = settings.config as Layout1ConfigDefaultsType;
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const companies = user?.companies ?? [];
	const savedCompanyId = localStorage.getItem('company_id');
	const initialCompany =
		companies.find((c) => String(c.id) === savedCompanyId) || companies[0];

	return (
		<ToolbarTheme>
			<AppBar
				id="fuse-toolbar"
				position="static"
				elevation={0}
				className={clsx('relative z-20 flex', className)}
				sx={{
					/* Linen-glass surface */
					backgroundColor: (theme) =>
						theme.palette.mode === 'dark'
							? 'rgba(11, 18, 32, 0.88)'
							: 'rgba(255, 255, 255, 0.82)',
					backdropFilter: 'saturate(180%) blur(16px)',
					WebkitBackdropFilter: 'saturate(180%) blur(16px)',
					borderBottom: '1px solid',
					borderColor: (theme) =>
						theme.palette.mode === 'dark'
							? 'rgba(148,163,184,0.12)'
							: 'rgba(15,23,42,0.06)',
					color: 'text.primary',
					/* Textile thread accent line — indigo → teal → amber stitch */
					'&::before': {
						content: '""',
						position: 'absolute',
						top: 0,
						left: 0,
						right: 0,
						height: 2,
						background:
							'linear-gradient(90deg, #4f46e5 0%, #0ea5e9 35%, #14b8a6 65%, #f59e0b 100%)'
					}
				}}
			>
				<Toolbar
					className="min-h-14 gap-2 px-2 md:min-h-[60px] md:px-5"
					sx={{ display: 'flex', alignItems: 'center' }}
				>
					{/* LEFT: mobile menu + search + shortcuts */}
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: 1.5,
							flex: { xs: '1 1 auto', md: '0 1 auto' },
							minWidth: 0
						}}
					>
						{isMobile && config.navbar.display && (
							<NavbarToggleButton variant="inline" />
						)}

						<Box
							sx={{
								width: { xs: '100%', sm: 300, md: 380 },
								maxWidth: '100%'
							}}
						>
							<NavigationSearch variant="full" />
						</Box>

						{!isMobile && (
							<>
								<Divider
									orientation="vertical"
									flexItem
									sx={{ my: 1.5, borderColor: 'divider' }}
								/>
								<NavigationShortcuts />
							</>
						)}
					</Box>

					<Box sx={{ flex: '1 1 auto' }} />

					{/* RIGHT: company / FY / utilities / theme / user */}
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: { xs: 0.5, sm: 1 },
							flexShrink: 0
						}}
					>
						<Box className="hidden md:flex" sx={pillSx}>
							<CompanySwitcher
								companies={companies}
								defaultCompany={initialCompany}
								onChange={(company) => {
									setGlobalHeaders({ 'X-Company-ID': String(company.id) });
									window.location.reload();
								}}
							/>
							<Divider
								orientation="vertical"
								flexItem
								sx={{
									my: 0.75,
									borderColor: (theme) =>
										theme.palette.mode === 'dark'
											? 'rgba(148,163,184,0.16)'
											: 'rgba(15,23,42,0.08)'
								}}
							/>
							<FinancialYearSwitcher />
						</Box>

						<Box
							className="hidden lg:flex"
							sx={{ ...pillSx, gap: 0.25, px: 0.5 }}
						>
							<FullScreenToggle />
							<AdjustFontSize />
						</Box>

						<LightDarkModeToggle
							lightTheme={_.find(themeOptions, { id: 'Default' })}
							darkTheme={_.find(themeOptions, { id: 'Default Dark' })}
						/>

						<Divider
							orientation="vertical"
							flexItem
							sx={{
								my: 1.25,
								display: { xs: 'none', md: 'block' },
								borderColor: (theme) =>
									theme.palette.mode === 'dark'
										? 'rgba(148,163,184,0.16)'
										: 'rgba(15,23,42,0.08)'
							}}
						/>

						<UserMenu
							onlyAvatar
							dense
							className="w-auto"
							popoverProps={{
								anchorOrigin: { vertical: 'bottom', horizontal: 'right' },
								transformOrigin: { vertical: 'top', horizontal: 'right' }
							}}
						/>
					</Box>
				</Toolbar>
			</AppBar>
		</ToolbarTheme>
	);
}

export default memo(ToolbarLayout1);