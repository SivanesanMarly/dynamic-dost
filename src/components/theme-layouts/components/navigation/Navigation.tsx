'use client';
import FuseNavigation from '@fuse/core/FuseNavigation';
import clsx from 'clsx';
import { useMemo } from 'react';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import { FuseNavigationProps } from '@fuse/core/FuseNavigation/FuseNavigation';
import useNavigationItems from './hooks/useNavigationItems';
import { useNavbarContext } from '../navbar/contexts/NavbarContext/useNavbarContext';
import { FuseNavItemType } from '@fuse/core/FuseNavigation/types/FuseNavItemType';

type NavigationProps = Partial<FuseNavigationProps>;

function Navigation(props: NavigationProps) {
	const { className = '', layout = 'vertical', dense, active } = props;
	const { data: navigation } = useNavigationItems();
	const { closeMobileNavbar, isOpen } = useNavbarContext();
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));

	return useMemo(() => {
		function handleItemClick(item) {
			if (item?.url && isMobile) {
				closeMobileNavbar();
			}
		}

		/**
		 * When the sidebar is collapsed (desktop only), strip children so
		 * the rail shows only top-level items — no chevrons, no nested lists.
		 */
		const railNavigation =
			!isMobile && !isOpen
				? navigation.map(
						(item): FuseNavItemType => ({
							...item,
							type: 'item', // force every entry to render as flat item
							children: undefined, // drop nested tree entirely
							hasPermission: item.hasPermission
						})
					)
				: navigation;

		return (
			<FuseNavigation
				className={clsx('navigation flex-1', className)}
				navigation={railNavigation}
				layout={layout}
				dense={dense}
				active={active}
				onItemClick={handleItemClick}
				checkPermission
			/>
		);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [isMobile, isOpen, navigation, active, className, dense, layout]);
}

export default Navigation;