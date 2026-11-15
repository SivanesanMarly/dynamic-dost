'use client';
import { useEffect, useRef } from 'react';
import Box from '@mui/material/Box';
import FuseSearch from '@fuse/core/FuseSearch';
import useNavigationItems from './hooks/useNavigationItems';

type NavigationSearchProps = {
	className?: string;
	variant?: 'basic' | 'full';
};

/**
 * Single-source search. Renders FuseSearch ONCE — FuseSearch owns its own
 * trigger + modal. We restyle the trigger into a full-width pill and bind
 * Ctrl/Cmd+K to the same button.
 */
function NavigationSearch(props: NavigationSearchProps) {
	const { className, variant = 'full' } = props;
	const { flattenData: navigation } = useNavigationItems();
	const wrapperRef = useRef<HTMLDivElement | null>(null);

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
				e.preventDefault();
				const btn = wrapperRef.current?.querySelector('button');
				if (btn instanceof HTMLElement) btn.click();
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, []);

	const isMac =
		typeof navigator !== 'undefined' &&
		/Mac|iPod|iPhone|iPad/.test(navigator.platform);
	const shortcut = isMac ? '⌘ K' : 'Ctrl K';

	if (variant === 'basic') {
		return (
			<Box className={className}>
				<FuseSearch variant="basic" navigation={navigation} />
			</Box>
		);
	}

	return (
		<Box
			ref={wrapperRef}
			className={className}
			sx={{
				position: 'relative',
				width: '100%',

				'& > *': { width: '100%' },

				/* --- Restyle Fuse's trigger into a search pill --- */
				'& button': {
					position: 'relative',
					display: 'flex !important',
					alignItems: 'center',
					justifyContent: 'flex-start',
					gap: '10px',
					width: '100% !important',
					height: '40px !important',
					minHeight: '40px !important',
					minWidth: '0 !important',
					px: '14px !important',
					py: '0 !important',
					borderRadius: '999px !important',
					border: '1px solid',
					borderColor: (theme: any) =>
						theme.palette.mode === 'dark'
							? 'rgba(148,163,184,0.16)'
							: 'rgba(15,23,42,0.08)',
					backgroundColor: (theme: any) =>
						theme.palette.mode === 'dark'
							? 'rgba(15,23,42,0.55) !important'
							: 'rgba(248,250,252,0.9) !important',
					color: (theme: any) => theme.palette.text.secondary,
					boxShadow: 'none !important',
					textTransform: 'none',
					fontSize: '13.5px !important',
					fontWeight: '500 !important',
					letterSpacing: '0 !important',
					transition: 'border-color 160ms ease, box-shadow 160ms ease, background 160ms ease',
					cursor: 'pointer',

					'&:hover': {
						borderColor: (theme: any) =>
							theme.palette.mode === 'dark'
								? 'rgba(99,102,241,0.5)'
								: 'rgba(79,70,229,0.35)',
						backgroundColor: (theme: any) =>
							theme.palette.mode === 'dark'
								? 'rgba(15,23,42,0.8) !important'
								: 'rgba(255,255,255,1) !important'
					},
					'&:focus-visible': {
						outline: 'none',
						borderColor: '#4f46e5',
						boxShadow: '0 0 0 3px rgba(79,70,229,0.18)'
					},

					'& svg': {
						width: 16,
						height: 16,
						flexShrink: 0,
						color: 'rgb(148, 163, 184)'
					},

					'& kbd, & .shortcut, & .hotkey': { display: 'none !important' }
				},

				/* Placeholder */
				'& button::after': {
					content: '"Search menus, actions…"',
					flex: '1 1 auto',
					textAlign: 'left',
					color: 'inherit',
					fontSize: '13.5px',
					fontWeight: 500,
					whiteSpace: 'nowrap',
					overflow: 'hidden',
					textOverflow: 'ellipsis'
				},

				/* Shortcut badge */
				'& button::before': {
					content: `"${shortcut}"`,
					order: 999,
					display: 'inline-flex',
					alignItems: 'center',
					justifyContent: 'center',
					px: '6px',
					py: '1px',
					borderRadius: '4px',
					border: '1px solid',
					borderColor: (theme: any) =>
						theme.palette.mode === 'dark'
							? 'rgba(148,163,184,0.2)'
							: 'rgba(15,23,42,0.1)',
					backgroundColor: (theme: any) =>
						theme.palette.mode === 'dark'
							? 'rgba(148,163,184,0.1)'
							: 'rgba(15,23,42,0.04)',
					fontSize: '10.5px',
					fontWeight: 700,
					color: (theme: any) => theme.palette.text.secondary,
					letterSpacing: '0.02em',
					lineHeight: '1.4',
					flexShrink: 0
				},

				'@media (max-width: 599.95px)': {
					'& button::before': { display: 'none' }
				}
			}}
		>
			<FuseSearch variant="basic" navigation={navigation} />
		</Box>
	);
}

export default NavigationSearch;