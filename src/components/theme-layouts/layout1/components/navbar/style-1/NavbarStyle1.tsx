import { styled, Theme } from '@mui/material/styles';
import SwipeableDrawer from '@mui/material/SwipeableDrawer';
import { useEffect } from 'react';
import useFuseLayoutSettings from '@fuse/core/FuseLayout/useFuseLayoutSettings';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import NavbarStyle1Content from './NavbarStyle1Content';
import { Layout1ConfigDefaultsType } from '@/components/theme-layouts/layout1/Layout1Config';
import { useNavbarContext } from '@/components/theme-layouts/components/navbar/contexts/NavbarContext/useNavbarContext';

/* Real-world SaaS widths: expanded 280px, collapsed 60px */
const navbarWidthExpanded = 280;
const navbarWidthCollapsed = 60;

type StyledNavBarProps = {
	theme?: Theme;
	open: boolean;
	position: string;
};

const StyledNavBar = styled('div')<StyledNavBarProps>(({ theme }) => ({
	width: '100%',
	height: '100vh',
	overflow: 'hidden',
	variants: [
		{
			props: ({ open }) => open,
			style: {
				minWidth: navbarWidthExpanded,
				maxWidth: navbarWidthExpanded,
				transition: theme.transitions.create(['width', 'min-width', 'max-width'], {
					easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
					duration: 250
				})
			}
		},
		{
			props: ({ open }) => !open,
			style: {
				minWidth: navbarWidthCollapsed,
				maxWidth: navbarWidthCollapsed,
				transition: theme.transitions.create(['width', 'min-width', 'max-width'], {
					easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
					duration: 250
				})
			}
		},
		{
			props: ({ position }) => position === 'left',
			style: { borderRight: `1px solid ${theme.vars.palette.divider}` }
		},
		{
			props: ({ position }) => position === 'right',
			style: { borderLeft: `1px solid ${theme.vars.palette.divider}` }
		}
	]
}));

const StyledNavBarMobile = styled(SwipeableDrawer)(() => ({
	'& .MuiDrawer-paper': {
		minWidth: navbarWidthExpanded,
		width: navbarWidthExpanded,
		maxWidth: navbarWidthExpanded
	}
}));

function NavbarStyle1() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));

	const settings = useFuseLayoutSettings();
	const config = settings.config as Layout1ConfigDefaultsType;

	const {
		isOpen: isNavbarOpen,
		mobileOpen: isNavbarMobileOpen,
		reset: resetNavbar,
		closeMobileNavbar
	} = useNavbarContext();

	useEffect(() => {
		return () => {
			resetNavbar();
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	return (
		<>
			{!isMobile && (
				<StyledNavBar
					className="sticky top-0 z-20 h-screen flex-auto shrink-0 flex-col"
					open={isNavbarOpen}
					position={config.navbar.position}
				>
					<NavbarStyle1Content />
				</StyledNavBar>
			)}

			{isMobile && (
				<StyledNavBarMobile
					classes={{ paper: 'flex-col flex-auto h-full' }}
					anchor={config.navbar.position as 'left' | 'top' | 'right' | 'bottom'}
					variant="temporary"
					open={isNavbarMobileOpen}
					onClose={() => closeMobileNavbar()}
					onOpen={() => {}}
					disableSwipeToOpen
					ModalProps={{ keepMounted: true }}
				>
					<NavbarStyle1Content />
				</StyledNavBarMobile>
			)}
		</>
	);
}

export default NavbarStyle1;