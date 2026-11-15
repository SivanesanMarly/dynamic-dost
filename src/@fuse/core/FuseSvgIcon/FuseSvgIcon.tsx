'use client';
import { styled } from '@mui/material/styles';
import { Box, BoxProps } from '@mui/material';
import Icon from '@mui/material/Icon';
import clsx from 'clsx';
import { SVGProps } from 'react';

type FuseSvgIconProps = BoxProps &
	SVGProps<SVGSVGElement> & {
		fill?: string;
		xmlns?: string;
		viewBox?: string;
		size?: number | string;
		color?: 'inherit' | 'disabled' | 'primary' | 'secondary' | 'action' | 'error' | 'info' | 'success' | 'warning';
		ref?: React.RefObject<SVGSVGElement>;
	};

/**
 * Lucide renamed a number of icons. The sprite in /assets/icons/lucide.svg only contains the
 * current names, so an old name renders as an empty box. Map the common legacy names here so a
 * stale icon name can never produce a blank icon.
 */
const LUCIDE_ALIASES: Record<string, string> = {
	'alert-triangle': 'triangle-alert',
	'alert-circle': 'circle-alert',
	'alert-octagon': 'octagon-alert',
	'x-circle': 'circle-x',
	'x-square': 'square-x',
	'check-circle': 'circle-check-big',
	'check-circle-2': 'circle-check',
	'help-circle': 'circle-help',
	'play-circle': 'circle-play',
	'pause-circle': 'circle-pause',
	'plus-circle': 'circle-plus',
	'minus-circle': 'circle-minus',
	'bar-chart': 'chart-no-axes-column-increasing',
	'bar-chart-2': 'chart-no-axes-column',
	'bar-chart-3': 'chart-column',
	'line-chart': 'chart-line',
	'pie-chart': 'chart-pie',
	'edit': 'square-pen',
	'edit-2': 'pen',
	'edit-3': 'pen-line',
	'unlock': 'lock-open',
	'home': 'house',
	'filter': 'funnel',
	'sliders': 'sliders-vertical',
	'more-vertical': 'ellipsis-vertical',
	'more-horizontal': 'ellipsis'
};

/**
 * The Root styled component is used to style the root div of the FuseSvgIcon component.
 * It uses the styled function from the MUI styles library to create a styled component.
 */
const Root = styled(Box)<FuseSvgIconProps>(({ theme, size = 16, color = 'inherit' }) => ({
	width: size,
	height: size,
	minWidth: size,
	minHeight: size,
	fontSize: size,
	lineHeight: size,
	color: {
		primary: theme.vars.palette.primary.main,
		secondary: theme.vars.palette.secondary.main,
		info: theme.vars.palette.info.main,
		success: theme.vars.palette.success.main,
		warning: theme.vars.palette.warning.main,
		action: theme.vars.palette.action.active,
		error: theme.vars.palette.error.main,
		disabled: theme.vars.palette.action.disabled,
		inherit: 'currentColor'
	}[color] as string
}));

/**
 * The FuseSvgIcon component is responsible for rendering an SVG icon with a specified size and color.
 * It uses various MUI components to render the icon.
 * The component is memoized to prevent unnecessary re-renders.
 */
function FuseSvgIcon(props: FuseSvgIconProps) {
	const { children, className = '', color = 'inherit', ref } = props;

	if (typeof children !== 'string') {
		return null;
	}

	if (!children.includes(':')) {
		return (
			<Box
				component={Icon}
				ref={ref}
				{...props}
			/>
		);
	}

	const isLucideIcon = children.startsWith('lucide:');
	const resolvedName = isLucideIcon
		? `lucide:${LUCIDE_ALIASES[children.slice('lucide:'.length)] ?? children.slice('lucide:'.length)}`
		: children;
	const iconPath = resolvedName.replace(':', '.svg#');

	return (
		<Root
			{...props}
			as="svg"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			viewBox={isLucideIcon ? '0 0 24 24' : '0 0 100 100'}
			className={clsx('shrink-0', isLucideIcon ? 'stroke-current' : 'fill-current', className)}
			{...(isLucideIcon && {
				stroke: 'currentColor',
				strokeWidth: 2,
				strokeLinecap: 'round',
				strokeLinejoin: 'round'
			})}
			ref={ref}
			color={color}
		>
			<use xlinkHref={`/assets/icons/${iconPath}`} />
		</Root>
	);
}

export default FuseSvgIcon;
