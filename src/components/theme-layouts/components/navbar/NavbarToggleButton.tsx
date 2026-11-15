import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import _ from 'lodash';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { IconButtonProps } from '@mui/material/IconButton';
import useFuseLayoutSettings from '@fuse/core/FuseLayout/useFuseLayoutSettings';
import useFuseSettings from '@fuse/core/FuseSettings/hooks/useFuseSettings';
import { useNavbarContext } from './contexts/NavbarContext/useNavbarContext';

export type NavbarToggleButtonProps = IconButtonProps & { variant?: 'inline' | 'rail' };

function NavbarToggleButton(props: NavbarToggleButtonProps) {
	const { className = '', children, variant = 'inline', ...rest } = props;

	const { isOpen, toggleMobileNavbar, toggleNavbar } = useNavbarContext();
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const { config } = useFuseLayoutSettings();
	const { setSettings } = useFuseSettings();

	const onClick = () => {
		if (isMobile) toggleMobileNavbar();
		else if (config?.navbar?.style === 'style-2')
			setSettings(_.set({}, 'layout.config.navbar.folded', !config?.navbar?.folded));
		else toggleNavbar();
	};

	const iconName = isOpen ? 'lucide:panel-left-close' : 'lucide:panel-left-open';
	const tooltip = isOpen ? 'Collapse sidebar' : 'Expand sidebar';
	const size = variant === 'rail' ? 36 : 32;

	return (
		<Tooltip title={tooltip} placement={variant === 'rail' ? 'right' : 'bottom'} arrow>
			<IconButton
				size="small"
				onClick={onClick}
				{...rest}
				className={className}
				sx={{
					width: size,
					height: size,
					borderRadius: 2,
					color: 'text.secondary',
					transition: 'all 150ms ease',
					'&:hover': { bgcolor: 'action.hover', color: 'text.primary' }
				}}
			>
				{children ?? <FuseSvgIcon size={variant === 'rail' ? 18 : 16}>{iconName}</FuseSvgIcon>}
			</IconButton>
		</Tooltip>
	);
}

export default NavbarToggleButton;