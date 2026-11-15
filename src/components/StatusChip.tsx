import { Chip, Tooltip, Box } from '@mui/material';
import { MouseEvent } from 'react';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';

type ChipColor = 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';

interface StatusConfig {
	color: ChipColor;
	icon: string;
	label: string;
	tooltip?: string;
}

const STATUS_CONFIG: Record<string, StatusConfig> = {
	draft: {
		color: 'default',
		icon: 'lucide:file-pen',
		label: 'Draft',
		tooltip: 'Not yet submitted for approval',
	},
	approved: {
		color: 'primary',
		icon: 'lucide:check-circle',
		label: 'Approved',
	},
	ordered: {
		color: 'warning',
		icon: 'lucide:shopping-cart',
		label: 'Ordered',
		tooltip: 'Purchase order placed with supplier',
	},
	received: {
		color: 'success',
		icon: 'lucide:package-check',
		label: 'Received',
		tooltip: 'All goods received',
	},
	cancelled: {
		color: 'error',
		icon: 'lucide:ban',
		label: 'Cancelled',
	},
	verified: {
		color: 'info',
		icon: 'lucide:shield-check',
		label: 'Verified',
		tooltip: 'Invoice verified by accountant',
	},
	rejected: {
		color: 'error',
		icon: 'lucide:circle-x',
		label: 'Rejected',
	},
	pending: {
		color: 'warning',
		icon: 'lucide:clock',
		label: 'Pending',
		tooltip: 'Awaiting approval — click to act',
	},
	paid: {
		color: 'success',
		icon: 'lucide:circle-check-big',
		label: 'Paid',
	},
	partial: {
		color: 'info',
		icon: 'lucide:clock-3',
		label: 'Partial',
		tooltip: 'Partially paid',
	},
	complete: {
		color: 'success',
		icon: 'lucide:package-check',
		label: 'Complete',
	},
};

interface StatusChipProps {
	status: string;
	size?: 'small' | 'medium';
	colorMap?: Record<string, ChipColor>;
	onClick?: (e: MouseEvent<HTMLDivElement>) => void;
	clickable?: boolean;
}

export default function StatusChip({
	status,
	size = 'small',
	colorMap,
	onClick,
	clickable,
}: StatusChipProps) {
	const lower = (status ?? '').toLowerCase();
	const config: StatusConfig = STATUS_CONFIG[lower] ?? {
		color: 'default',
		icon: 'lucide:circle',
		label: status ? status.charAt(0).toUpperCase() + status.slice(1).toLowerCase() : 'Unknown',
	};
	const color = colorMap?.[lower] ?? config.color;

	const chip = (
		<Chip
			label={
				<Box
					component="span"
					sx={{
						display: 'inline-flex',
						alignItems: 'center',
						gap: '4px',
						lineHeight: 1,
					}}
				>
					<FuseSvgIcon size={size === 'small' ? 11 : 13}>{config.icon}</FuseSvgIcon>
					{config.label}
				</Box>
			}
			color={color}
			size={size}
			onClick={onClick}
			clickable={clickable}
			sx={{ fontWeight: 600 }}
		/>
	);

	return config.tooltip ? (
		<Tooltip title={config.tooltip} placement="top" arrow>
			<span>{chip}</span>
		</Tooltip>
	) : (
		chip
	);
}
