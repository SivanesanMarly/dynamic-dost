import FuseScrollbars from '@fuse/core/FuseScrollbars';
import { styled } from '@mui/material/styles';
import clsx from 'clsx';
import { memo, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Navigation from 'src/components/theme-layouts/components/navigation/Navigation';
import UserMenu from 'src/components/theme-layouts/components/UserMenu';
import Logo from '../../../../components/Logo';
import NavbarToggleButton from '@/components/theme-layouts/components/navbar/NavbarToggleButton';
import { useNavbarContext } from '@/components/theme-layouts/components/navbar/contexts/NavbarContext/useNavbarContext';
import useUser from '@auth/useUser';

const STYLE_ID = 'erp-navbar-tree-styles-v7';

const NAVY_LIGHT = '#0B1530';
const NAVY_DARK = '#060B1A';
const ACCENT_1 = '#4f46e5';
const ACCENT_3 = '#14b8a6';

const TREE_CSS = `
/* ============================================================
   Scrollbar — always thin (6px), never widen on hover
   ============================================================ */
#fuse-navbar-tree {
  scrollbar-width: thin;
  scrollbar-color: rgba(255,255,255,0.2) transparent;
}
#fuse-navbar-tree::-webkit-scrollbar { width: 6px; height: 6px; }
#fuse-navbar-tree::-webkit-scrollbar-track { background: transparent; }
#fuse-navbar-tree::-webkit-scrollbar-thumb {
  background: rgba(255,255,255,0.2);
  border-radius: 999px;
  border: none;
}
#fuse-navbar-tree::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.35); }

/* ============================================================
   Base item (expanded)
   ============================================================ */
#fuse-navbar-tree .fuse-list-item {
  position: relative;
  border-radius: 12px;
  min-height: 42px;
  margin: 3px 0;
  padding: 8px 12px !important;
  justify-content: flex-start;
  color: rgba(203, 213, 225, 0.78) !important;
  font-weight: 500;
  transition: background-color 180ms ease, color 180ms ease, box-shadow 220ms ease, transform 150ms ease;
}
#fuse-navbar-tree .fuse-list-item:hover {
  background-color: rgba(255, 255, 255, 0.06) !important;
  color: #ffffff !important;
  transform: translateX(1px);
}
#fuse-navbar-tree .fuse-list-item:focus-visible {
  outline: 2px solid rgba(147, 197, 253, 0.75);
  outline-offset: -2px;
}

#fuse-navbar-tree .fuse-list-item-icon {
  flex: 0 0 30px !important;
  width: 30px !important;
  min-width: 30px !important;
  height: 30px !important;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 11px !important;
  border-radius: 9px;
  color: rgba(148, 163, 184, 0.95) !important;
  transition: background 200ms ease, color 200ms ease, box-shadow 220ms ease;
}
#fuse-navbar-tree .fuse-list-item:hover .fuse-list-item-icon {
  color: #ffffff !important;
  background: rgba(255, 255, 255, 0.08);
}

#fuse-navbar-tree .fuse-list-item-text {
  font-size: 13.5px;
  font-weight: 500;
  letter-spacing: -0.005em;
  padding-left: 0 !important;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: inherit !important;
}
#fuse-navbar-tree .fuse-list-item-text span,
#fuse-navbar-tree .fuse-list-item-text p { color: inherit !important; }

#fuse-navbar-tree .fuse-list-collapse-icon,
#fuse-navbar-tree .fuse-list-item .collapse-arrow {
  margin-left: auto !important;
  color: rgba(148, 163, 184, 0.75) !important;
  transition: transform 200ms ease, color 180ms ease;
}
#fuse-navbar-tree .fuse-list-item:hover .collapse-arrow { color: #ffffff !important; }

#fuse-navbar-tree .fuse-list-item.open,
#fuse-navbar-tree .fuse-list-item[aria-expanded="true"] {
  color: #ffffff !important;
  background-color: rgba(255, 255, 255, 0.05) !important;
}
#fuse-navbar-tree .fuse-list-item.open .fuse-list-item-icon,
#fuse-navbar-tree .fuse-list-item[aria-expanded="true"] .fuse-list-item-icon {
  color: #e2e8f0 !important;
}

/* ============================================================
   ACTIVE — top level (expanded)
   ============================================================ */
#fuse-navbar-tree .fuse-list-item.active {
  background: linear-gradient(95deg,
      rgba(79, 70, 229, 0.55) 0%,
      rgba(14, 165, 233, 0.30) 55%,
      rgba(20, 184, 166, 0.10) 100%) !important;
  color: #ffffff !important;
  box-shadow:
    inset 0 0 0 1px rgba(147, 197, 253, 0.28),
    0 10px 24px -14px rgba(79, 70, 229, 0.95);
}
#fuse-navbar-tree .fuse-list-item.active::before {
  content: "";
  position: absolute;
  left: 0;
  top: 9px;
  bottom: 9px;
  width: 3px;
  border-radius: 0 4px 4px 0;
  background: linear-gradient(180deg, #a5f3fc, #4f46e5 50%, #14b8a6);
  box-shadow: 0 0 12px 1px rgba(79, 70, 229, 0.9);
  pointer-events: none;
}
#fuse-navbar-tree .fuse-list-item.active .fuse-list-item-icon {
  color: #ffffff !important;
  background: linear-gradient(135deg, ${ACCENT_1} 0%, ${ACCENT_3} 100%);
  box-shadow:
    0 6px 14px -5px rgba(79, 70, 229, 0.95),
    inset 0 1px 0 rgba(255, 255, 255, 0.3);
}
#fuse-navbar-tree .fuse-list-item.active .fuse-list-item-text { font-weight: 650; }

#fuse-navbar-tree[data-collapsed="false"] .fuse-list-item.active:not(.fuse-list-collapse-wrapper .fuse-list-item)::after {
  content: "";
  position: absolute;
  right: 12px;
  top: 50%;
  width: 7px;
  height: 7px;
  margin-top: -3.5px;
  border-radius: 50%;
  background: #67e8f9;
  box-shadow: 0 0 0 3px rgba(103, 232, 249, 0.22), 0 0 10px #22d3ee;
  pointer-events: none;
}

/* ============================================================
   Sub-menu tree (expanded only)
   ============================================================ */
#fuse-navbar-tree .fuse-list-collapse-wrapper {
  position: relative;
  margin-left: 22px !important;
  padding-left: 16px !important;
  padding-top: 3px;
  padding-bottom: 3px;
}
#fuse-navbar-tree .fuse-list-collapse-wrapper::before {
  content: "";
  position: absolute;
  left: 0;
  top: 4px;
  bottom: 6px;
  width: 2px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  pointer-events: none;
}
#fuse-navbar-tree .fuse-list-collapse-wrapper .fuse-list-collapse-wrapper {
  margin-left: 14px !important;
  padding-left: 14px !important;
}
#fuse-navbar-tree .fuse-list-collapse-wrapper .fuse-list-item {
  min-height: 36px;
  margin: 2px 0;
  padding: 6px 10px !important;
}
#fuse-navbar-tree .fuse-list-collapse-wrapper .fuse-list-item::after {
  content: "";
  position: absolute;
  left: -16px;
  top: 50%;
  transform: translateY(-50%);
  width: 14px;
  height: 2px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.18);
  pointer-events: none;
}
#fuse-navbar-tree .fuse-list-collapse-wrapper .fuse-list-collapse-wrapper .fuse-list-item::after {
  left: -14px;
  width: 12px;
}
#fuse-navbar-tree .fuse-list-collapse-wrapper .fuse-list-item.active {
  background: rgba(14, 165, 233, 0.16) !important;
  box-shadow: inset 0 0 0 1px rgba(147, 197, 253, 0.24);
}
#fuse-navbar-tree .fuse-list-collapse-wrapper .fuse-list-item.active::before { display: none; }
#fuse-navbar-tree .fuse-list-collapse-wrapper .fuse-list-item.active::after {
  background: #22d3ee;
  width: 18px;
  height: 3px;
  box-shadow: 0 0 8px #06b6d4;
}
#fuse-navbar-tree .fuse-list-collapse-wrapper .fuse-list-item-icon {
  flex: 0 0 20px !important;
  width: 20px !important;
  min-width: 20px !important;
  height: 20px !important;
  margin-right: 8px !important;
  border-radius: 7px;
}
#fuse-navbar-tree .fuse-list-collapse-wrapper .fuse-list-item.active .fuse-list-item-icon {
  background: transparent;
  box-shadow: none;
  color: #67e8f9 !important;
}
#fuse-navbar-tree .fuse-list-collapse-wrapper .fuse-list-item-text { font-size: 12.5px; }
#fuse-navbar-tree .fuse-list-collapse-wrapper .fuse-list-item.active .fuse-list-item-text {
  font-weight: 600;
}

/* ============================================================
   COLLAPSED RAIL — compact icons, NO scrollbar, tooltips
   ============================================================ */
#fuse-navbar-tree[data-collapsed="true"] {
  scrollbar-width: none;
  -ms-overflow-style: none;
}
#fuse-navbar-tree[data-collapsed="true"]::-webkit-scrollbar {
  width: 0;
  height: 0;
  display: none;
}

#fuse-navbar-tree[data-collapsed="true"] .fuse-list {
  padding: 0 !important;
}
#fuse-navbar-tree[data-collapsed="true"] .fuse-list-item {
  width: 40px !important;
  height: 40px !important;
  min-height: 40px !important;
  margin: 3px auto !important;
  padding: 0 !important;
  border-radius: 10px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  background: transparent !important;
  box-shadow: none !important;
  transform: none !important;
  cursor: pointer;
}
#fuse-navbar-tree[data-collapsed="true"] .fuse-list-item:hover {
  background: rgba(255, 255, 255, 0.08) !important;
  transform: none !important;
}
#fuse-navbar-tree[data-collapsed="true"] .fuse-list-item-icon {
  flex: 0 0 22px !important;
  width: 22px !important;
  min-width: 22px !important;
  height: 22px !important;
  margin: 0 !important;
  border-radius: 8px;
  color: rgba(203, 213, 225, 0.85) !important;
  background: transparent !important;
  box-shadow: none !important;
}
#fuse-navbar-tree[data-collapsed="true"] .fuse-list-item:hover .fuse-list-item-icon {
  color: #ffffff !important;
  background: transparent !important;
}
#fuse-navbar-tree[data-collapsed="true"] .fuse-list-item-icon svg {
  width: 20px !important;
  height: 20px !important;
}
#fuse-navbar-tree[data-collapsed="true"] .fuse-list-item-text { display: none !important; }
#fuse-navbar-tree[data-collapsed="true"] .fuse-list-item .collapse-arrow,
#fuse-navbar-tree[data-collapsed="true"] .fuse-list-item .arrow,
#fuse-navbar-tree[data-collapsed="true"] .fuse-list-collapse-icon { display: none !important; }
#fuse-navbar-tree[data-collapsed="true"] .fuse-list-collapse-wrapper { display: none !important; }

/* Collapsed active — glowing gradient tile + edge rail */
#fuse-navbar-tree[data-collapsed="true"] .fuse-list-item.active {
  background: linear-gradient(135deg, rgba(79,70,229,0.6), rgba(20,184,166,0.38)) !important;
  box-shadow:
    inset 0 0 0 1px rgba(147,197,253,0.32),
    0 8px 18px -8px rgba(79,70,229,0.95) !important;
}
#fuse-navbar-tree[data-collapsed="true"] .fuse-list-item.active::before {
  content: "";
  position: absolute;
  left: 0;
  top: 8px;
  bottom: 8px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: linear-gradient(180deg, #a5f3fc, #4f46e5 50%, #14b8a6);
  box-shadow: 0 0 10px 1px rgba(79, 70, 229, 0.9);
  pointer-events: none;
}
#fuse-navbar-tree[data-collapsed="true"] .fuse-list-item.active::after { display: none; }
#fuse-navbar-tree[data-collapsed="true"] .fuse-list-item.active .fuse-list-item-icon {
  background: transparent !important;
  box-shadow: none !important;
  color: #ffffff !important;
}

/* Collapsed tooltip — dark glass with arrow notch */
#fuse-navbar-tree[data-collapsed="true"] .fuse-list-item[data-title] {
  position: relative;
}
#fuse-navbar-tree[data-collapsed="true"] .fuse-list-item[data-title]:hover::after {
  content: attr(data-title);
  position: absolute;
  left: calc(100% + 14px);
  top: 50%;
  transform: translateY(-50%);
  padding: 6px 10px;
  border-radius: 8px;
  background-color: rgba(11, 21, 48, 0.96);
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.01em;
  white-space: nowrap;
  pointer-events: none;
  z-index: 1500;
  box-shadow:
    0 8px 24px rgba(2, 6, 23, 0.45),
    inset 0 0 0 1px rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(8px);
}
#fuse-navbar-tree[data-collapsed="true"] .fuse-list-item[data-title]:hover::before {
  content: "";
  position: absolute;
  left: calc(100% + 8px);
  top: 50%;
  transform: translateY(-50%) rotate(45deg);
  width: 6px;
  height: 6px;
  background-color: rgba(11, 21, 48, 0.96);
  box-shadow: inset 1px 1px 0 rgba(255, 255, 255, 0.08);
  pointer-events: none;
  z-index: 1500;
}

/* ============================================================
   Reduced motion
   ============================================================ */
@media (prefers-reduced-motion: reduce) {
  #fuse-navbar-tree .fuse-list-item,
  #fuse-navbar-tree .fuse-list-item-icon {
    transition: none !important;
    transform: none !important;
  }
}
`;

const Root = styled('div')(() => ({
	position: 'relative',
	backgroundColor: NAVY_LIGHT,
	color: '#fff',
	borderRight: '1px solid rgba(255,255,255,0.06)',
	display: 'flex',
	flexDirection: 'column',
	height: '100vh',
	maxHeight: '100vh',
	overflow: 'hidden',
	'.dark &': { backgroundColor: NAVY_DARK },

	/* PerfectScrollbar — slim rail (expanded state) */
	'& .ps': { position: 'relative' },
	'& .ps > .ps__rail-y': {
		width: '6px !important',
		right: '2px !important',
		left: 'auto !important',
		backgroundColor: 'transparent !important',
		opacity: '0',
		transition: 'opacity 180ms ease',
		zIndex: 5
	},
	'& .ps > .ps__rail-y:hover, & .ps > .ps__rail-y.ps--clicking': {
		width: '6px !important',
		backgroundColor: 'transparent !important',
		opacity: '1'
	},
	'& .ps > .ps__rail-y > .ps__thumb-y': {
		width: '4px !important',
		right: '1px !important',
		left: 'auto !important',
		backgroundColor: 'rgba(255,255,255,0.22) !important',
		borderRadius: '999px',
		transition: 'background-color 180ms ease'
	},
	'& .ps > .ps__rail-y:hover > .ps__thumb-y, & .ps > .ps__rail-y.ps--clicking > .ps__thumb-y': {
		width: '4px !important',
		backgroundColor: 'rgba(255,255,255,0.4) !important'
	},
	'& .ps.ps--scrolling-y > .ps__rail-y': { opacity: '1', width: '6px !important' },
	'& .ps:hover > .ps__rail-y': { opacity: '1' },
	'& .ps__thumb-y, & .ps__rail-x, & .ps__thumb-x': { maxWidth: '4px !important' },

	'[dir="rtl"] & .ps > .ps__rail-y': {
		left: '2px !important',
		right: 'auto !important'
	},

	/* ============================================================
	   COLLAPSED — hide PerfectScrollbar rail completely
	   ============================================================ */
	'&[data-collapsed="true"] .ps > .ps__rail-y': {
		display: 'none !important',
		opacity: '0 !important',
		width: '0 !important'
	},
	'&[data-collapsed="true"] .ps > .ps__rail-x': {
		display: 'none !important',
		opacity: '0 !important',
		height: '0 !important'
	},
	'&[data-collapsed="true"] .ps > .ps__rail-y > .ps__thumb-y': {
		display: 'none !important',
		width: '0 !important'
	}
}));

const ScrollArea = styled(FuseScrollbars)(() => ({
	position: 'relative',
	flex: '1 1 0',
	minHeight: 0,
	height: '100%',
	overflow: 'hidden',
	paddingRight: '6px',
	boxSizing: 'border-box',
	'& > .ps': {
		height: '100% !important',
		maxHeight: '100% !important',
		position: 'relative'
	},
	'[dir="rtl"] &': {
		paddingRight: 0,
		paddingLeft: '6px'
	}
}));

const ScrollFade = styled('div')(() => ({
	position: 'absolute',
	left: 0,
	right: 0,
	height: 22,
	pointerEvents: 'none',
	zIndex: 2,
	'&.top': { top: 0, background: `linear-gradient(to bottom, ${NAVY_LIGHT}, transparent)` },
	'&.bottom': { bottom: 0, background: `linear-gradient(to top, ${NAVY_LIGHT}, transparent)` },
	'.dark &.top': { background: `linear-gradient(to bottom, ${NAVY_DARK}, transparent)` },
	'.dark &.bottom': { background: `linear-gradient(to top, ${NAVY_DARK}, transparent)` }
}));

const toggleWrapSx = {
	'& .MuiIconButton-root': {
		color: 'rgba(226,232,240,0.7)',
		'&:hover': { backgroundColor: 'rgba(255,255,255,0.1)', color: '#fff' }
	}
};

const userMenuPopover = {
	anchorOrigin: { vertical: 'top', horizontal: 'right' },
	transformOrigin: { vertical: 'bottom', horizontal: 'left' }
} as const;

type NavbarStyle1ContentProps = { className?: string };

function NavbarStyle1Content(props: NavbarStyle1ContentProps) {
	const { className = '' } = props;
	const { isOpen, openNavbar } = useNavbarContext();
	const { data: user } = useUser();
	const [headerHovered, setHeaderHovered] = useState(false);

	/* Inject tree styles */
	useEffect(() => {
		if (typeof document === 'undefined') return;
		let el = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
		if (!el) {
			el = document.createElement('style');
			el.id = STYLE_ID;
			document.head.appendChild(el);
		}
		el.textContent = TREE_CSS;
	}, []);

	const userRole = Array.isArray(user?.auth_role)
		? user.auth_role.find((r) => r !== 'authenticated' && r !== 'superuser')
		: undefined;

	return (
		<Root
			data-collapsed={isOpen ? 'false' : 'true'}
			className={clsx('flex h-full flex-auto flex-col overflow-hidden', className)}
		>
			{/* Texture + glow orbs */}
			<Box
				aria-hidden="true"
				sx={{
					pointerEvents: 'none',
					position: 'absolute',
					inset: 0,
					opacity: 0.04,
					backgroundImage:
						'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
					backgroundSize: '40px 40px'
				}}
			/>
			<Box
				aria-hidden="true"
				sx={{
					pointerEvents: 'none',
					position: 'absolute',
					top: -120,
					right: -120,
					width: 260,
					height: 260,
					borderRadius: '50%',
					bgcolor: 'rgba(79,130,246,0.28)',
					filter: 'blur(60px)',
					opacity: isOpen ? 1 : 0.5,
					transition: 'opacity 250ms ease'
				}}
			/>
			<Box
				aria-hidden="true"
				sx={{
					pointerEvents: 'none',
					position: 'absolute',
					bottom: -140,
					left: -120,
					width: 260,
					height: 260,
					borderRadius: '50%',
					bgcolor: 'rgba(20,184,166,0.22)',
					filter: 'blur(60px)',
					opacity: isOpen ? 1 : 0.5,
					transition: 'opacity 250ms ease'
				}}
			/>

			{/* Header — logo / centered toggle on hover */}
			<Box
				onMouseEnter={() => setHeaderHovered(true)}
				onMouseLeave={() => setHeaderHovered(false)}
				className="relative z-10 flex h-16 shrink-0 items-center"
				sx={{
					borderBottom: '1px solid rgba(255,255,255,0.08)',
					justifyContent: isOpen ? 'space-between' : 'center',
					px: isOpen ? 3 : 0
				}}
			>
				{isOpen ? (
					<>
						<Logo tone="dark" />
						<Box sx={toggleWrapSx}>
							<NavbarToggleButton variant="inline" />
						</Box>
					</>
				) : (
					<Box
						sx={{
							position: 'relative',
							width: 40,
							height: 40,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center'
						}}
					>
						<Box
							sx={{
								position: 'absolute',
								inset: 0,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								opacity: headerHovered ? 0 : 1,
								transform: headerHovered ? 'scale(0.9)' : 'scale(1)',
								transition: 'opacity 180ms ease, transform 180ms ease',
								pointerEvents: 'none'
							}}
						>
							<div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-blue-600 to-teal-500 text-[16px] font-extrabold text-white shadow-md shadow-indigo-600/30 ring-1 ring-white/20">
								D
							</div>
						</Box>
						<Box
							sx={{
								position: 'absolute',
								inset: 0,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								opacity: headerHovered ? 1 : 0,
								transform: headerHovered ? 'scale(1)' : 'scale(0.9)',
								transition: 'opacity 180ms ease, transform 180ms ease',
								pointerEvents: headerHovered ? 'auto' : 'none',
								...toggleWrapSx
							}}
						>
							<NavbarToggleButton variant="rail" />
						</Box>
					</Box>
				)}
			</Box>

			{/* Nav */}
			<Box
				sx={{
					position: 'relative',
					zIndex: 1,
					flex: '1 1 0',
					minHeight: 0,
					display: 'flex',
					flexDirection: 'column',
					overflow: 'hidden'
				}}
			>
				<ScrollFade className="top" />
				<ScrollArea
					className={clsx(
						'flex min-h-0 flex-1 flex-col pt-2 pb-3',
						isOpen ? 'px-2.5' : 'px-0'
					)}
					option={{ suppressScrollX: true, wheelPropagation: false }}
				>
					{isOpen && (
						<Typography
							sx={{
								px: 1.5,
								pt: 1,
								pb: 0.75,
								fontSize: 10.5,
								fontWeight: 700,
								letterSpacing: '0.16em',
								textTransform: 'uppercase',
								color: 'rgba(148,163,184,0.7)'
							}}
						>
							Menu
						</Typography>
					)}
					<Box
	id="fuse-navbar-tree"
	data-collapsed={isOpen ? 'false' : 'true'}
	sx={{ width: '100%' }}
	onPointerDownCapture={(e) => {
		/* Fire on pointer-down so expansion happens before navigation.
		   Works for mouse, touch and pen. Only when collapsed. */
		if (isOpen) return;
		const target = e.target as HTMLElement | null;
		if (!target) return;
		const item = target.closest('.fuse-list-item');
		if (!item) return;

		/* Prevent the NavLink / button default before it navigates */
		e.preventDefault();
		e.stopPropagation();
		openNavbar();
	}}
	onClickCapture={(e) => {
		/* Belt & braces: some browsers may not deliver pointerdown for
		   keyboard activation (Enter/Space on a focused item). Catch
		   those too. */
		if (isOpen) return;
		const target = e.target as HTMLElement | null;
		if (!target) return;
		const item = target.closest('.fuse-list-item');
		if (!item) return;
		e.preventDefault();
		e.stopPropagation();
		openNavbar();
	}}
>
	<Navigation
		layout="vertical"
		onItemClick={() => {
			/* If collapsed, expand instead of navigating.
			   Navigation's own handler (closeMobileNavbar) is bypassed
			   because we replaced it here. */
			if (!isOpen) openNavbar();
		}}
	/>
</Box>
				</ScrollArea>
				<ScrollFade className="bottom" />
			</Box>

			{/* Footer — user card */}
			<Box
				className="relative z-10 shrink-0"
				sx={{
					borderTop: '1px solid rgba(255,255,255,0.08)',
					p: isOpen ? 1.25 : 1,
					pb: 'calc(10px + env(safe-area-inset-bottom, 0px))',
					display: 'flex',
					justifyContent: isOpen ? 'stretch' : 'center'
				}}
			>
				{isOpen ? (
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: 1.25,
							minHeight: 56,
							width: '100%',
							borderRadius: '14px',
							border: '1px solid rgba(255,255,255,0.1)',
							background:
								'linear-gradient(135deg, rgba(255,255,255,0.09), rgba(255,255,255,0.03))',
							p: 1,
							transition: 'border-color 180ms ease, background 180ms ease',
							'&:hover': {
								borderColor: 'rgba(147,197,253,0.35)',
								background:
									'linear-gradient(135deg, rgba(255,255,255,0.12), rgba(255,255,255,0.04))'
							}
						}}
					>
						<Box sx={{ position: 'relative', flexShrink: 0, display: 'flex' }}>
							<UserMenu
								onlyAvatar
								dense
								className="w-auto"
								popoverProps={userMenuPopover}
							/>
							<Box
								aria-hidden="true"
								sx={{
									position: 'absolute',
									right: -2,
									bottom: -2,
									width: 10,
									height: 10,
									borderRadius: '50%',
									bgcolor: '#34d399',
									border: `2px solid ${NAVY_LIGHT}`,
									pointerEvents: 'none',
									boxShadow: '0 0 6px rgba(52,211,153,0.7)',
									'.dark &': { borderColor: NAVY_DARK }
								}}
							/>
						</Box>
						<Box sx={{ flex: 1, minWidth: 0 }}>
							<Typography
								noWrap
								sx={{ fontSize: 13.5, fontWeight: 700, color: '#fff', lineHeight: 1.25 }}
							>
								{user?.displayName ?? 'User'}
							</Typography>
							<Typography
								noWrap
								sx={{
									fontSize: 11.5,
									color: 'rgba(148,163,184,0.95)',
									textTransform: 'capitalize',
									lineHeight: 1.3
								}}
							>
								{userRole ?? user?.email ?? 'Member'}
							</Typography>
						</Box>
					</Box>
				) : (
					<Box sx={{ position: 'relative', display: 'flex' }}>
						<UserMenu
							onlyAvatar
							dense
							className="w-auto"
							popoverProps={userMenuPopover}
						/>
						<Box
							aria-hidden="true"
							sx={{
								position: 'absolute',
								right: -2,
								bottom: -2,
								width: 10,
								height: 10,
								borderRadius: '50%',
								bgcolor: '#34d399',
								border: `2px solid ${NAVY_LIGHT}`,
								pointerEvents: 'none',
								boxShadow: '0 0 6px rgba(52,211,153,0.7)',
								'.dark &': { borderColor: NAVY_DARK }
							}}
						/>
					</Box>
				)}
			</Box>
		</Root>
	);
}

export default memo(NavbarStyle1Content);