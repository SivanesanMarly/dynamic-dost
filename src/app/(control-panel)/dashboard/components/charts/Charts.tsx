import { ReactNode, useEffect, useId, useState } from 'react';
import { Box, Button, Card, Typography } from '@mui/material';
import { alpha, Theme } from '@mui/material/styles';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';

/**
 * Flat, dependency-free charts (SVG + CSS). Every colour that is not a data colour comes from
 * the MUI theme, so the cards look right in light and dark mode.
 *
 * Alignment rules:
 *  - bars and their labels share the same CSS grid, so each label sits under its bar
 *  - every ChartCard is a flex column: header, headline, a centred chart area and a footer
 *    pinned to the bottom, so cards in the same row line up
 */
export interface Datum {
	label: string;
	value: number;
	color: string;
}

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
const noMotion = { '@media (prefers-reduced-motion: reduce)': { transition: 'none' } };

const sum = (d: Datum[]) => d.reduce((s, x) => s + x.value, 0);
const pctOf = (v: number, total: number) => (total > 0 ? Math.round((v / total) * 1000) / 10 : 0);
const fmt = (n: number) => n.toLocaleString();

/** Rounds a max value up so the axis has 4 clean, equal steps (whole numbers at minimum) */
function niceMax(n: number) {
	const raw = Math.max(n, 1) / 4;
	const p = Math.pow(10, Math.floor(Math.log10(raw)));
	const f = raw / p;
	const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
	return Math.max(1, nf * p) * 4;
}

function useMounted(delay = 60) {
	const [m, setM] = useState(false);
	useEffect(() => {
		const t = setTimeout(() => setM(true), delay);
		return () => clearTimeout(t);
	}, [delay]);
	return m;
}

/* ───────────────────────── Tooltip ───────────────────────── */
function Tip({ d, total, suffix, sx }: { d: Datum; total: number; suffix?: string; sx?: object }) {
	return (
		<Box
			sx={{
				position: 'absolute',
				transform: 'translateX(-50%)',
				zIndex: 6,
				pointerEvents: 'none',
				px: 1.25,
				py: 0.75,
				borderRadius: '10px',
				bgcolor: 'background.paper',
				border: 1,
				borderColor: 'divider',
				boxShadow: '0 12px 28px -12px rgba(15,23,42,0.35)',
				whiteSpace: 'nowrap',
				textAlign: 'center',
				...sx
			}}
		>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, justifyContent: 'center' }}>
				<Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: d.color }} />
				<Typography variant="caption" color="text.secondary">
					{d.label}
				</Typography>
			</Box>
			<Typography variant="subtitle2" fontWeight={800} lineHeight={1.25}>
				{fmt(d.value)}
				{suffix ? ` ${suffix}` : ''}{' '}
				<Box component="span" sx={{ color: 'text.secondary', fontWeight: 600, fontSize: '0.72rem' }}>
					{'\u00B7'} {pctOf(d.value, total)}%
				</Box>
			</Typography>
		</Box>
	);
}

/* ───────────────────────── Card shell ───────────────────────── */
export function StatRow({ label, value, color }: { label: string; value: ReactNode; color?: string }) {
	return (
		<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1, py: 0.4 }}>
			<Typography variant="caption" color="text.secondary">
				{label}
			</Typography>
			<Typography variant="caption" fontWeight={700} sx={{ color: color ?? 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
				{value}
			</Typography>
		</Box>
	);
}

export function ChartCard({
	icon,
	title,
	headline,
	headlineLabel,
	onView,
	accent = '#2563eb',
	footer,
	minBodyHeight = 220,
	children
}: {
	icon: string;
	title: string;
	headline?: ReactNode;
	headlineLabel?: string;
	onView?: () => void;
	accent?: string;
	footer?: ReactNode;
	minBodyHeight?: number;
	children: ReactNode;
}) {
	return (
		<Card
			sx={{
				position: 'relative',
				overflow: 'hidden',
				display: 'flex',
				flexDirection: 'column',
				height: '100%',
				minWidth: 0,
				borderRadius: '18px',
				border: 1,
				borderColor: 'divider',
				backgroundImage: 'none',
				bgcolor: 'background.paper',
				boxShadow: (t: Theme) =>
					t.palette.mode === 'dark'
						? '0 18px 40px -28px rgba(0,0,0,0.8)'
						: '0 1px 2px rgba(15,23,42,0.04), 0 14px 32px -24px rgba(15,23,42,0.28)',
				transition: 'box-shadow .2s, border-color .2s',
				'&:hover': { borderColor: alpha(accent, 0.5) },
				...noMotion
			}}
		>
			<Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, bgcolor: accent }} />

			<Box sx={{ p: 2.5, pt: 2.75, display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
				{/* header */}
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minHeight: 32 }}>
					<Box sx={{ width: 32, height: 32, flexShrink: 0, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: alpha(accent, 0.12), color: accent }}>
						<FuseSvgIcon size={16}>{icon}</FuseSvgIcon>
					</Box>
					<Typography variant="subtitle2" fontWeight={700} noWrap sx={{ flex: 1, minWidth: 0 }}>
						{title}
					</Typography>
					{onView && (
						<Button
							size="small"
							onClick={onView}
							aria-label={`View ${title}`}
							sx={{ flexShrink: 0, textTransform: 'none', fontWeight: 600 }}
							endIcon={<FuseSvgIcon size={14}>lucide:arrow-right</FuseSvgIcon>}
						>
							View
						</Button>
					)}
				</Box>

				{/* headline */}
				{headline !== undefined && (
					<Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mt: 1.75, flexWrap: 'wrap' }}>
						<Typography variant="h4" fontWeight={800} sx={{ letterSpacing: '-0.02em', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
							{headline}
						</Typography>
						{headlineLabel && (
							<Typography variant="caption" color="text.secondary">
								{headlineLabel}
							</Typography>
						)}
					</Box>
				)}

				{/* chart area: grows, content centred so every card in a row lines up */}
				<Box sx={{ flex: 1, minHeight: minBodyHeight, mt: 2.5, display: 'flex', flexDirection: 'column', justifyContent: 'center', minWidth: 0 }}>{children}</Box>

				{/* footer pinned to the bottom */}
				{footer && (
					<Box sx={{ mt: 2, pt: 1.25, borderTop: 1, borderColor: 'divider' }}>{footer}</Box>
				)}
			</Box>
		</Card>
	);
}

/* ───────────────────────── Donut ───────────────────────── */
function Ring({
	slices,
	size,
	thickness,
	centerValue,
	centerLabel,
	active,
	onActive
}: {
	slices: Datum[];
	size: number;
	thickness: number;
	centerValue?: string | number;
	centerLabel?: string;
	active: number | null;
	onActive?: (i: number | null) => void;
}) {
	const mounted = useMounted();
	const total = sum(slices);
	const r = (size - thickness - 8) / 2;
	const c = size / 2;
	const circ = 2 * Math.PI * r;
	const act = active !== null ? slices[active] : null;

	let offset = 0;
	const arcs = slices.map((s, index) => {
		const len = total > 0 ? (s.value / total) * circ : 0;
		const a = { ...s, index, len, offset };
		offset += len;
		return a;
	});

	return (
		<Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
			<svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: 'block' }}>
				<g transform={`rotate(-90 ${c} ${c})`}>
					<circle cx={c} cy={c} r={r} fill="none" stroke="currentColor" strokeOpacity={0.1} strokeWidth={thickness} />
					{arcs.map((a) => {
						if (a.len <= 0) return null;
						const gap = a.len > 4 ? 2 : 0;
						const dash = mounted ? Math.max(a.len - gap, 0) : 0;
						return (
							<circle
								key={a.label}
								cx={c}
								cy={c}
								r={r}
								fill="none"
								stroke={a.color}
								strokeLinecap="butt"
								strokeWidth={active === a.index ? thickness + 6 : thickness}
								strokeDasharray={`${dash} ${circ - dash}`}
								strokeDashoffset={-a.offset}
								opacity={active !== null && active !== a.index ? 0.3 : 1}
								style={{ transition: `stroke-dasharray 0.9s ${EASE}, opacity .2s, stroke-width .2s`, cursor: 'pointer' }}
								onMouseEnter={() => onActive?.(a.index)}
								onMouseLeave={() => onActive?.(null)}
							/>
						);
					})}
				</g>
			</svg>
			<Box sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
				<Typography variant="h5" fontWeight={800} lineHeight={1} sx={{ color: act ? act.color : 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
					{act ? fmt(act.value) : (centerValue ?? fmt(total))}
				</Typography>
				<Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, maxWidth: size * 0.55, textAlign: 'center', lineHeight: 1.15 }}>
					{act ? `${act.label} \u00B7 ${pctOf(act.value, total)}%` : centerLabel}
				</Typography>
			</Box>
		</Box>
	);
}

/** Donut with a legend. Hover a slice or a legend row to focus it. */
export function DonutChart({ slices, size = 164, thickness = 20, centerValue, centerLabel }: { slices: Datum[]; size?: number; thickness?: number; centerValue?: string | number; centerLabel?: string }) {
	const [active, setActive] = useState<number | null>(null);
	const total = sum(slices);

	return (
		<Box sx={{ display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'wrap', justifyContent: 'center', color: 'text.primary' }}>
			<Ring slices={slices} size={size} thickness={thickness} centerValue={centerValue} centerLabel={centerLabel} active={active} onActive={setActive} />
			<Box sx={{ flex: '1 1 170px', minWidth: 170, display: 'flex', flexDirection: 'column', gap: 0.25 }} onMouseLeave={() => setActive(null)}>
				{slices.map((s, i) => (
					<Box
						key={s.label}
						onMouseEnter={() => setActive(i)}
						sx={{ px: 1, py: 0.6, borderRadius: '8px', cursor: 'pointer', bgcolor: active === i ? 'action.hover' : 'transparent', opacity: active !== null && active !== i ? 0.5 : 1, transition: 'background-color .15s, opacity .15s' }}
					>
						<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
							<Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: s.color, flexShrink: 0 }} />
							<Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>
								{s.label}
							</Typography>
							<Typography variant="caption" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums' }}>
								{fmt(s.value)}
							</Typography>
							<Typography variant="caption" color="text.secondary" sx={{ width: 42, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
								{pctOf(s.value, total)}%
							</Typography>
						</Box>
					</Box>
				))}
			</Box>
		</Box>
	);
}

/* ───────────────────────── Single value gauge ───────────────────────── */
export function RingGauge({ value, color, size = 150, thickness = 16, centerValue, centerLabel }: { value: number; color: string; size?: number; thickness?: number; centerValue?: string; centerLabel?: string }) {
	const pct = Math.min(Math.max(value, 0), 100);
	return (
		<Box sx={{ color: 'text.primary' }}>
			<Ring
				slices={[
					{ label: centerLabel ?? 'Value', value: pct, color },
					{ label: 'Rest', value: 100 - pct, color: 'transparent' }
				]}
				size={size}
				thickness={thickness}
				centerValue={centerValue ?? `${pct}%`}
				centerLabel={centerLabel}
				active={null}
			/>
		</Box>
	);
}

/* ───────────────────────── Vertical bars ───────────────────────── */
export function BarChart({ data, height = 170, barMaxWidth = 52 }: { data: Datum[]; height?: number; barMaxWidth?: number }) {
	const mounted = useMounted();
	const [hover, setHover] = useState<number | null>(null);
	const total = sum(data);
	const top = niceMax(Math.max(...data.map((d) => d.value), 0));
	const ticks = [4, 3, 2, 1, 0].map((i) => (top * i) / 4);
	const cols = `repeat(${data.length}, minmax(0, 1fr))`;

	return (
		<Box sx={{ pt: 3.5 }} onMouseLeave={() => setHover(null)}>
			<Box sx={{ display: 'grid', gridTemplateColumns: '38px minmax(0, 1fr)', columnGap: 1 }}>
				{/* y axis */}
				<Box sx={{ position: 'relative', height }}>
					{ticks.map((t, i) => (
						<Typography key={i} color="text.secondary" sx={{ position: 'absolute', right: 0, top: `${(i / 4) * 100}%`, transform: 'translateY(-50%)', fontSize: '0.65rem', fontVariantNumeric: 'tabular-nums' }}>
							{fmt(t)}
						</Typography>
					))}
				</Box>

				{/* plot */}
				<Box sx={{ position: 'relative', height }}>
					{ticks.map((_, i) => (
						<Box key={i} sx={{ position: 'absolute', left: 0, right: 0, top: `${(i / 4) * 100}%`, borderTop: '1px', borderTopStyle: i === 4 ? 'solid' : 'dashed', borderColor: 'divider' }} />
					))}
					<Box sx={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: cols, alignItems: 'end', justifyItems: 'center' }}>
						{data.map((d, i) => {
							const pct = (d.value / top) * 100;
							const on = hover === i;
							return (
								<Box
									key={d.label}
									onMouseEnter={() => setHover(i)}
									sx={{ position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', cursor: 'pointer' }}
								>
									{on && <Tip d={d} total={total} sx={{ left: '50%', bottom: `calc(${pct}% + 30px)` }} />}
									<Typography variant="caption" fontWeight={800} sx={{ position: 'absolute', left: 0, right: 0, textAlign: 'center', bottom: `calc(${mounted ? pct : 0}% + 5px)`, transition: `bottom 0.9s ${EASE}`, fontVariantNumeric: 'tabular-nums', ...noMotion }}>
										{fmt(d.value)}
									</Typography>
									<Box
										sx={{
											width: '62%',
											maxWidth: barMaxWidth,
											height: `${mounted ? pct : 0}%`,
											bgcolor: d.color,
											borderRadius: '8px 8px 2px 2px',
											opacity: hover !== null && !on ? 0.45 : 1,
											transition: `height 0.9s ${EASE}, opacity .2s`,
											...noMotion
										}}
									/>
								</Box>
							);
						})}
					</Box>
				</Box>

				{/* x labels on the same grid as the bars */}
				<Box />
				<Box sx={{ display: 'grid', gridTemplateColumns: cols, justifyItems: 'center', mt: 1 }}>
					{data.map((d, i) => (
						<Box key={d.label} sx={{ textAlign: 'center', minWidth: 0 }}>
							<Typography variant="caption" noWrap fontWeight={hover === i ? 800 : 600} sx={{ display: 'block' }}>
								{d.label}
							</Typography>
							<Typography variant="caption" sx={{ fontSize: '0.66rem', fontWeight: 700, color: d.color }}>
								{pctOf(d.value, total)}%
							</Typography>
						</Box>
					))}
				</Box>
			</Box>
		</Box>
	);
}

/* ───────────────────────── Horizontal bars ───────────────────────── */
export function HBarChart({ data }: { data: Datum[] }) {
	const mounted = useMounted();
	const [hover, setHover] = useState<number | null>(null);
	const max = Math.max(...data.map((d) => d.value), 1);
	const total = sum(data);

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }} onMouseLeave={() => setHover(null)}>
			{data.map((d, i) => {
				const pct = mounted ? Math.max((d.value / max) * 100, d.value > 0 ? 3 : 0) : 0;
				const on = hover === i;
				return (
					<Box
						key={d.label}
						onMouseEnter={() => setHover(i)}
						sx={{ px: 1, py: 0.9, mx: -1, borderRadius: '10px', cursor: 'pointer', bgcolor: on ? 'action.hover' : 'transparent', opacity: hover !== null && !on ? 0.55 : 1, transition: 'background-color .2s, opacity .2s' }}
					>
						<Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 0.75 }}>
							<Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: d.color, alignSelf: 'center' }} />
							<Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>
								{d.label}
							</Typography>
							<Typography variant="caption" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums' }}>
								{fmt(d.value)}
							</Typography>
							<Typography variant="caption" sx={{ width: 42, textAlign: 'right', color: d.color, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
								{pctOf(d.value, total)}%
							</Typography>
						</Box>
						<Box sx={{ height: 10, borderRadius: 99, bgcolor: (t: Theme) => alpha(t.palette.text.primary, 0.08), overflow: 'hidden' }}>
							<Box sx={{ height: '100%', width: `${pct}%`, borderRadius: 99, bgcolor: d.color, transition: `width 0.9s ${EASE}`, ...noMotion }} />
						</Box>
					</Box>
				);
			})}
		</Box>
	);
}

/* ───────────────────────── Area / line ───────────────────────── */
function smoothPath(pts: ReadonlyArray<readonly [number, number]>) {
	if (pts.length < 2) return '';
	let d = `M${pts[0][0]},${pts[0][1]}`;
	for (let i = 0; i < pts.length - 1; i++) {
		const p0 = pts[i - 1] ?? pts[i];
		const p1 = pts[i];
		const p2 = pts[i + 1];
		const p3 = pts[i + 2] ?? p2;
		const c1x = p1[0] + (p2[0] - p0[0]) / 6;
		const c1y = p1[1] + (p2[1] - p0[1]) / 6;
		const c2x = p2[0] - (p3[0] - p1[0]) / 6;
		const c2y = p2[1] - (p3[1] - p1[1]) / 6;
		d += ` C${c1x},${c1y} ${c2x},${c2y} ${p2[0]},${p2[1]}`;
	}
	return d;
}

export function AreaChart({ points, labels, color = '#2563eb', height = 150, suffix = 'deliveries' }: { points: number[]; labels: string[]; color?: string; height?: number; suffix?: string }) {
	const uid = useId().replace(/:/g, '');
	const W = 320;
	const PX = 14;
	const PT = 14;
	const PB = 8;
	const n = points.length;
	const top = niceMax(Math.max(...points, 0));
	const total = points.reduce((a, b) => a + b, 0);
	const xOf = (i: number) => PX + (i / Math.max(n - 1, 1)) * (W - PX * 2);
	const yOf = (p: number) => PT + (1 - p / top) * (height - PT - PB);
	const coords = points.map((p, i) => [xOf(i), yOf(p)] as const);
	const line = smoothPath(coords);
	const area = `${line} L${xOf(n - 1)},${height - PB} L${xOf(0)},${height - PB} Z`;
	const [hi, setHi] = useState<number | null>(null);

	return (
		<Box sx={{ color: 'text.primary' }}>
			<Box
				sx={{ position: 'relative' }}
				onMouseMove={(e) => {
					const rect = e.currentTarget.getBoundingClientRect();
					const x = ((e.clientX - rect.left) / rect.width) * W;
					setHi(Math.min(Math.max(Math.round(((x - PX) / (W - PX * 2)) * (n - 1)), 0), n - 1));
				}}
				onMouseLeave={() => setHi(null)}
			>
				<svg viewBox={`0 0 ${W} ${height}`} width="100%" style={{ display: 'block', cursor: 'crosshair', overflow: 'visible' }}>
					<defs>
						<linearGradient id={`ar-${uid}`} x1="0" y1="0" x2="0" y2="1">
							<stop offset="0%" stopColor={color} stopOpacity={0.35} />
							<stop offset="100%" stopColor={color} stopOpacity={0.02} />
						</linearGradient>
					</defs>
					{[0, 1, 2, 3, 4].map((i) => {
						const y = PT + (i / 4) * (height - PT - PB);
						return <line key={i} x1={PX} x2={W - PX} y1={y} y2={y} stroke="currentColor" strokeOpacity={i === 4 ? 0.18 : 0.1} strokeDasharray={i === 4 ? undefined : '3 4'} />;
					})}
					<path d={area} fill={`url(#ar-${uid})`} />
					<path d={line} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
					{coords.map(([x, y], i) => (
						<circle key={i} cx={x} cy={y} r={hi === i ? 5.5 : 3.5} fill="#fff" stroke={color} strokeWidth={2.5} style={{ transition: 'r .15s' }} />
					))}
					{hi !== null && <line x1={xOf(hi)} x2={xOf(hi)} y1={PT} y2={height - PB} stroke={color} strokeOpacity={0.4} strokeDasharray="3 3" />}
				</svg>
				{hi !== null && (
					<Tip d={{ label: labels[hi], value: points[hi], color }} total={total} suffix={suffix} sx={{ left: `${(xOf(hi) / W) * 100}%`, top: `${(yOf(points[hi]) / height) * 100}%`, mt: '-58px' }} />
				)}
			</Box>

			{/* labels centred under their points */}
			<Box sx={{ position: 'relative', height: 34, mt: 0.5 }}>
				{labels.map((l, i) => (
					<Box key={l} sx={{ position: 'absolute', left: `${(xOf(i) / W) * 100}%`, transform: 'translateX(-50%)', textAlign: 'center', opacity: hi !== null && hi !== i ? 0.5 : 1, transition: 'opacity .2s' }}>
						<Typography variant="caption" fontWeight={800} display="block" sx={{ color: hi === i ? color : 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
							{points[i]}
						</Typography>
						<Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.62rem', whiteSpace: 'nowrap' }}>
							{l}
						</Typography>
					</Box>
				))}
			</Box>
		</Box>
	);
}