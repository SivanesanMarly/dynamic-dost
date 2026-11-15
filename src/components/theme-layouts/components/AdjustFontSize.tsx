import { useCallback, useEffect, useState } from 'react';
import Tooltip from '@mui/material/Tooltip';
import Box from '@mui/material/Box';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';

const MIN = 0.8;
const MAX = 1.3;
const STEP = 0.05;
const KEY = 'erp_font_scale';

function readScale(): number {
	try {
		const raw = localStorage.getItem(KEY);
		const v = raw ? Number(raw) : 1;
		return Number.isFinite(v) ? Math.min(MAX, Math.max(MIN, v)) : 1;
	} catch {
		return 1;
	}
}

function AdjustFontSize({ className = '' }: { className?: string }) {
	const [scale, setScale] = useState<number>(readScale);

	const apply = useCallback((next: number) => {
		const clamped = Math.min(MAX, Math.max(MIN, Number(next.toFixed(2))));
		setScale(clamped);
		document.documentElement.style.fontSize = `${16 * clamped}px`;
		try {
			localStorage.setItem(KEY, String(clamped));
		} catch {
			/* ignore */
		}
	}, []);

	useEffect(() => {
		document.documentElement.style.fontSize = `${16 * scale}px`;
	}, []); // eslint-disable-line

	const btnSx = {
		width: 26,
		height: 24,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		cursor: 'pointer',
		borderRadius: 1,
		color: 'text.secondary',
		transition: 'background-color .15s, color .15s',
		'&:hover': { bgcolor: 'action.hover', color: 'text.primary' }
	} as const;

	const pct = Math.round(scale * 100);

	return (
		<Tooltip title={`Font size: ${pct}%`} placement="bottom" arrow>
			<Box
				className={className}
				sx={{
					display: 'flex',
					alignItems: 'center',
					gap: 0.25,
					px: 0.5,
					height: 30,
					borderRadius: 2,
					border: 1,
					borderColor: 'divider'
				}}
			>
				<Box
					component="button"
					onClick={() => apply(scale - STEP)}
					sx={btnSx}
					aria-label="Decrease font size"
				>
					<FuseSvgIcon size={12}>lucide:minus</FuseSvgIcon>
				</Box>
				<Box
					component="button"
					onClick={() => apply(1)}
					sx={{
						...btnSx,
						minWidth: 34,
						fontSize: 10,
						fontWeight: 700,
						letterSpacing: '-0.02em'
					}}
					aria-label="Reset font size"
				>
					{pct}%
				</Box>
				<Box
					component="button"
					onClick={() => apply(scale + STEP)}
					sx={btnSx}
					aria-label="Increase font size"
				>
					<FuseSvgIcon size={12}>lucide:plus</FuseSvgIcon>
				</Box>
			</Box>
		</Tooltip>
	);
}

export default AdjustFontSize;