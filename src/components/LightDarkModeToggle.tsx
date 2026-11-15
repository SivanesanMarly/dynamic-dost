import { useState } from 'react';
import Tooltip from '@mui/material/Tooltip';
import Box from '@mui/material/Box';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { FuseThemeOption } from '@fuse/core/FuseThemeSelector/ThemePreview';
import { useMainTheme } from '@fuse/core/FuseSettings/hooks/fuseThemeHooks';
import useFuseSettings from '@fuse/core/FuseSettings/hooks/useFuseSettings';
import { FuseSettingsConfigType } from '@fuse/core/FuseSettings/FuseSettings';
import useUser from '@auth/useUser';
import { useSnackbar } from 'notistack';

type LightDarkModeToggleProps = {
	className?: string;
	lightTheme: FuseThemeOption;
	darkTheme: FuseThemeOption;
};

/**
 * Sun / moon sliding switch — indigo→teal thread accent when dark.
 */
function LightDarkModeToggle(props: LightDarkModeToggleProps) {
	const { className = '', lightTheme, darkTheme } = props;
	const { setSettings } = useFuseSettings();
	const { isGuest, updateUserSettings } = useUser();
	const { enqueueSnackbar } = useSnackbar();
	const mainTheme = useMainTheme();
	const [animating, setAnimating] = useState(false);

	const isDark = mainTheme.palette.mode === 'dark';

	async function handleThemeSelect(theme: FuseThemeOption) {
		const _newSettings = setSettings({
			theme: { ...theme?.section }
		} as Partial<FuseSettingsConfigType>);
		if (!isGuest) {
			const updatedUserData = await updateUserSettings(_newSettings);
			if (updatedUserData) {
				enqueueSnackbar('Theme preference saved.', { variant: 'success' });
			}
		}
	}

	const toggle = () => {
		if (animating) return;
		setAnimating(true);
		handleThemeSelect(isDark ? lightTheme : darkTheme).finally(() => {
			setTimeout(() => setAnimating(false), 400);
		});
	};

	return (
		<Tooltip
			title={isDark ? 'Switch to light' : 'Switch to dark'}
			placement="bottom"
			arrow
		>
			<Box
				onClick={toggle}
				role="switch"
				aria-checked={isDark}
				aria-label="Toggle dark mode"
				tabIndex={0}
				onKeyDown={(e) => {
					if (e.key === 'Enter' || e.key === ' ') {
						e.preventDefault();
						toggle();
					}
				}}
				className={className}
				sx={{
					position: 'relative',
					width: 54,
					height: 28,
					borderRadius: 999,
					cursor: 'pointer',
					userSelect: 'none',
					p: '2px',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					bgcolor: isDark
						? 'rgba(79, 70, 229, 0.22)'
						: 'rgba(148, 163, 184, 0.22)',
					border: '1px solid',
					borderColor: isDark
						? 'rgba(99, 102, 241, 0.4)'
						: 'rgba(148, 163, 184, 0.35)',
					transition:
						'background-color 0.35s ease, border-color 0.35s ease, box-shadow 0.35s ease',
					'&:hover': {
						borderColor: isDark
							? 'rgba(99, 102, 241, 0.65)'
							: 'rgba(148, 163, 184, 0.6)',
						boxShadow: isDark
							? '0 0 0 3px rgba(99,102,241,0.1)'
							: '0 0 0 3px rgba(148,163,184,0.12)'
					},
					'&:focus-visible': {
						outline: 'none',
						boxShadow: '0 0 0 3px rgba(99, 102, 241, 0.35)'
					}
				}}
			>
				{/* Sun */}
				<Box
					sx={{
						width: 20,
						height: 20,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						color: isDark ? 'rgba(148, 163, 184, 0.5)' : '#f59e0b',
						transition: 'color 0.35s ease, transform 0.35s ease',
						transform: isDark ? 'scale(0.85)' : 'scale(1)'
					}}
				>
					<FuseSvgIcon size={14}>lucide:sun</FuseSvgIcon>
				</Box>

				{/* Moon */}
				<Box
					sx={{
						width: 20,
						height: 20,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						color: isDark ? '#a5b4fc' : 'rgba(100, 116, 139, 0.5)',
						transition: 'color 0.35s ease, transform 0.35s ease',
						transform: isDark ? 'scale(1)' : 'scale(0.85)'
					}}
				>
					<FuseSvgIcon size={14}>lucide:moon</FuseSvgIcon>
				</Box>

				{/* Thumb */}
				<Box
					sx={{
						position: 'absolute',
						top: 2,
						left: 2,
						width: 24,
						height: 22,
						borderRadius: 999,
						bgcolor: isDark ? '#6366f1' : '#ffffff',
						boxShadow: isDark
							? '0 2px 10px rgba(99, 102, 241, 0.55)'
							: '0 2px 6px rgba(15, 23, 42, 0.15)',
						transform: isDark ? 'translateX(26px)' : 'translateX(0)',
						transition:
							'transform 0.35s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.35s ease, box-shadow 0.35s ease'
					}}
				/>
			</Box>
		</Tooltip>
	);
}

export default LightDarkModeToggle;