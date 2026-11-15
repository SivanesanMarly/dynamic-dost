import { Box, Fab, Tooltip, useMediaQuery, useTheme } from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';

interface MobileAction {
	label: string;
	icon: string;
	onClick: () => void;
	color?: 'primary' | 'secondary' | 'default' | 'error' | 'info' | 'success' | 'warning';
	disabled?: boolean;
}

interface MobileActionBarProps {
	actions: MobileAction[];
}

export default function MobileActionBar({ actions }: MobileActionBarProps) {
	const theme = useTheme();
	const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

	if (!isMobile || actions.length === 0) return null;

	return (
		<Box
			sx={{
				position: 'fixed',
				bottom: 0,
				left: 0,
				right: 0,
				zIndex: theme.zIndex.appBar,
				display: 'flex',
				justifyContent: 'center',
				gap: 2,
				p: 2,
				backgroundColor: 'background.paper',
				borderTop: 1,
				borderColor: 'divider',
				boxShadow: 8
			}}
		>
			{actions.map((action) => (
				<Tooltip key={action.label} title={action.label} placement="top">
					<span>
						<Fab
							size="small"
							color={action.color ?? 'primary'}
							onClick={action.onClick}
							disabled={action.disabled}
							aria-label={action.label}
						>
							<FuseSvgIcon size={20}>{action.icon}</FuseSvgIcon>
						</Fab>
					</span>
				</Tooltip>
			))}
		</Box>
	);
}
