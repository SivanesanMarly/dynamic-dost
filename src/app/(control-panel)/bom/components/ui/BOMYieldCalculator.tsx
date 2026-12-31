'use client';

import { useEffect, useMemo, useState } from 'react';
import {
	Alert,
	Box,
	Button,
	Chip,
	MenuItem,
	Paper,
	Stack,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	TextField,
	ToggleButton,
	ToggleButtonGroup,
	Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';

export interface PlannerMaterialRow {
	key: string | number;
	name: string;
	code?: string;
	uom: string;
	inputQty: number;
	outputPieces: number;
	wastagePercent: number;
	perPieceQty: number;
}

const WHOLE_ISSUE_UOMS = new Set(['ROLL', 'PCS', 'PC', 'BOX', 'PKT', 'PACK', 'BAG', 'NOS', 'SET', 'PAIR', 'GRS']);

export function computePerPiece(inputQty: number, outputPieces: number, wastagePercent: number): number {
	if (!(inputQty > 0) || !(outputPieces > 0)) return 0;
	const waste = Math.max(0, Math.min(99.99, wastagePercent || 0));
	return (inputQty / outputPieces) * (1 + waste / 100);
}

export function formatSmartNum(val: number, maxDec = 3): string {
	if (!Number.isFinite(val)) return '0';
	return val.toLocaleString('en-IN', { maximumFractionDigits: maxDec });
}

export interface RollCalcResult {
	rollInches: number;
	cutInches: number;
	marginInches: number;
	effectivePieceInches: number;
	grossPiecesPerRoll: number;
	netPiecesPerRoll: number;
	perPieceRolls: number;
	wastagePercent: number;
	summaryRemark: string;
}

export function ZipperRollCalculatorCard({
	finishedItemName,
	targetRowLabel,
	onApply
}: {
	finishedItemName?: string;
	targetRowLabel?: string;
	onApply?: (result: RollCalcResult) => void;
}) {
	const [rollLength, setRollLength] = useState<string>('200');
	const [rollUnit, setRollUnit] = useState<'m' | 'yd' | 'in'>('m');
	const [cutLength, setCutLength] = useState<string>('24');
	const [cutUnit, setCutUnit] = useState<'in' | 'cm'>('in');
	const [marginInches, setMarginInches] = useState<string>('1.5');
	const [wastagePct, setWastagePct] = useState<string>('5');

	// Auto-detect zipper cut size & open/close end margin from finished item name (e.g. 24" Open-End or 8" Close-End)
	useEffect(() => {
		if (!finishedItemName) return;
		const inchMatch = finishedItemName.match(/(\d+(?:\.\d+)?)\s*(?:"|''|inch|in\b)/i);
		if (inchMatch) {
			setCutLength(inchMatch[1]);
			setCutUnit('in');
		}
		const lower = finishedItemName.toLowerCase();
		if (lower.includes('invisible') || lower.includes('concealed')) {
			setMarginInches('0.75');
		} else if (lower.includes('close-end') || lower.includes('close end') || lower.includes('closed')) {
			setMarginInches('1.0');
		} else if (lower.includes('open-end') || lower.includes('open end')) {
			setMarginInches('1.5');
		}
	}, [finishedItemName]);

	const calc = useMemo<RollCalcResult | null>(() => {
		const rl = Number(rollLength || 0);
		const cl = Number(cutLength || 0);
		const mg = Math.max(0, Number(marginInches || 0));
		const wp = Math.max(0, Math.min(99, Number(wastagePct || 0)));
		if (rl <= 0 || cl <= 0) return null;

		const rollInches = rollUnit === 'm' ? rl * 39.3700787 : rollUnit === 'yd' ? rl * 36 : rl;
		const cutInches = cutUnit === 'cm' ? cl / 2.54 : cl;
		const effectivePieceInches = cutInches + mg;
		if (effectivePieceInches <= 0) return null;

		const grossPiecesPerRoll = Math.floor(rollInches / effectivePieceInches);
		if (grossPiecesPerRoll <= 0) return null;

		const perPieceRolls = (1 / grossPiecesPerRoll) * (1 + wp / 100);
		const netPiecesPerRoll = 1 / perPieceRolls;
		const summaryRemark = `${rl}${rollUnit} roll ÷ ${effectivePieceInches.toFixed(2)}" = ${grossPiecesPerRoll} pcs${wp > 0 ? ` (+${wp}% waste)` : ''}`;

		return {
			rollInches,
			cutInches,
			marginInches: mg,
			effectivePieceInches,
			grossPiecesPerRoll,
			netPiecesPerRoll,
			perPieceRolls,
			wastagePercent: wp,
			summaryRemark
		};
	}, [rollLength, rollUnit, cutLength, cutUnit, marginInches, wastagePct]);

	return (
		<Paper
			variant="outlined"
			sx={{
				p: 2,
				borderRadius: 2.5,
				borderColor: 'primary.light',
				bgcolor: 'rgba(37, 99, 235, 0.03)'
			}}
		>
			<Stack
				direction={{ xs: 'column', sm: 'row' }}
				justifyContent="space-between"
				alignItems={{ sm: 'center' }}
				spacing={1}
				sx={{ mb: 1.75 }}
			>
				<Stack direction="row" spacing={1} alignItems="center">
					<FuseSvgIcon size={18} color="primary">
						lucide:calculator
					</FuseSvgIcon>
					<Box>
						<Typography variant="subtitle2" fontWeight={800}>
							Zipper Roll → Pieces Calculator (1 Roll Yield)
						</Typography>
						<Typography variant="caption" color="text.secondary">
							Set 1 Roll length, zipper cut length, end margin &amp; wastage to calculate exact usable
							pieces per roll
						</Typography>
					</Box>
				</Stack>
				<Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
					{[
						{ label: '200m Roll', val: '200', u: 'm' as const },
						{ label: '100m Roll', val: '100', u: 'm' as const },
						{ label: '50m Roll', val: '50', u: 'm' as const }
					].map((p) => (
						<Chip
							key={p.label}
							size="small"
							label={p.label}
							variant={rollLength === p.val && rollUnit === p.u ? 'filled' : 'outlined'}
							color={rollLength === p.val && rollUnit === p.u ? 'primary' : 'default'}
							onClick={() => {
								setRollLength(p.val);
								setRollUnit(p.u);
							}}
							sx={{ fontWeight: 700, fontSize: 11 }}
						/>
					))}
				</Stack>
			</Stack>

			<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
				<TextField
					size="small"
					type="number"
					label="1 Roll Length"
					value={rollLength}
					onChange={(e) => setRollLength(e.target.value)}
					slotProps={{ htmlInput: { min: 0.1, step: 'any' } }}
				/>
				<TextField
					select
					size="small"
					label="Roll Unit"
					value={rollUnit}
					onChange={(e) => setRollUnit(e.target.value as 'm' | 'yd' | 'in')}
				>
					<MenuItem value="m">Meters (m)</MenuItem>
					<MenuItem value="yd">Yards (yd)</MenuItem>
					<MenuItem value="in">Inches (&quot;)</MenuItem>
				</TextField>
				<TextField
					size="small"
					type="number"
					label="Zipper Cut Length"
					value={cutLength}
					onChange={(e) => setCutLength(e.target.value)}
					slotProps={{ htmlInput: { min: 0.1, step: 'any' } }}
				/>
				<TextField
					select
					size="small"
					label="Cut Unit"
					value={cutUnit}
					onChange={(e) => setCutUnit(e.target.value as 'in' | 'cm')}
				>
					<MenuItem value="in">Inches (&quot;)</MenuItem>
					<MenuItem value="cm">Centimeters (cm)</MenuItem>
				</TextField>
				<TextField
					size="small"
					type="number"
					label="End Margin (in)"
					value={marginInches}
					onChange={(e) => setMarginInches(e.target.value)}
					helperText="OE 1.5 / CE 1.0 / Inv 0.75"
					slotProps={{ htmlInput: { min: 0, step: 0.25 } }}
				/>
				<TextField
					size="small"
					type="number"
					label="Wastage %"
					value={wastagePct}
					onChange={(e) => setWastagePct(e.target.value)}
					helperText="Cutting / splice loss"
					slotProps={{ htmlInput: { min: 0, max: 50, step: 0.5 } }}
				/>
			</div>

			<Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 1.25 }}>
				<Typography variant="caption" color="text.secondary" fontWeight={600}>
					Margin Presets:
				</Typography>
				{[
					{ label: 'Open-End (1.5")', val: '1.5' },
					{ label: 'Close-End (1.0")', val: '1.0' },
					{ label: 'Invisible (0.75")', val: '0.75' },
					{ label: 'None (0")', val: '0' }
				].map((m) => (
					<Chip
						key={m.label}
						size="small"
						label={m.label}
						variant={marginInches === m.val ? 'filled' : 'outlined'}
						color={marginInches === m.val ? 'secondary' : 'default'}
						onClick={() => setMarginInches(m.val)}
						sx={{ height: 22, fontSize: 11 }}
					/>
				))}
			</Stack>

			{calc ? (
				<Box
					sx={{
						mt: 2,
						p: 1.5,
						borderRadius: 2,
						bgcolor: 'background.paper',
						border: '1px solid',
						borderColor: 'divider'
					}}
				>
					<div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
						<MetricBox
							label="1 Roll Total Length"
							value={`${formatSmartNum(calc.rollInches, 1)}"`}
							hint={`Effective cut: ${calc.effectivePieceInches.toFixed(2)}"/pc`}
						/>
						<MetricBox
							label="Gross Yield / 1 Roll"
							value={`${formatSmartNum(calc.grossPiecesPerRoll, 0)} pcs`}
							hint="Before wastage buffer"
						/>
						<MetricBox
							label="Net Usable / 1 Roll"
							value={`${formatSmartNum(Math.floor(calc.netPiecesPerRoll), 0)} pcs`}
							hint={
								calc.wastagePercent > 0
									? `After ${calc.wastagePercent}% waste (${calc.netPiecesPerRoll.toFixed(1)})`
									: 'No wastage deducted'
							}
							highlight
						/>
						<MetricBox
							label="Exact Rate / 1 Piece"
							value={`${calc.perPieceRolls.toFixed(6)} ROLL`}
							hint="Stored at 6-decimal precision"
						/>
						<MetricBox
							label="Needed for 1,000 pcs"
							value={`${(calc.perPieceRolls * 1000).toFixed(2)} ROLL`}
							hint={`Issue ${Math.ceil(calc.perPieceRolls * 1000)} whole rolls`}
						/>
					</div>

					{onApply && (
						<Stack
							direction={{ xs: 'column', sm: 'row' }}
							justifyContent="space-between"
							alignItems={{ sm: 'center' }}
							spacing={1}
							sx={{ mt: 1.5, pt: 1.25, borderTop: '1px dashed', borderColor: 'divider' }}
						>
							<Typography variant="caption" color="text.secondary">
								Formula: <b>1 ROLL → {calc.grossPiecesPerRoll} pcs</b>
								{calc.wastagePercent > 0 ? ` (+${calc.wastagePercent}% waste)` : ''} ={' '}
								<b>{Math.floor(calc.netPiecesPerRoll)} net usable pcs/roll</b>
							</Typography>
							<Button
								size="small"
								variant="contained"
								color="primary"
								startIcon={<FuseSvgIcon size={15}>lucide:check-circle-2</FuseSvgIcon>}
								onClick={() => onApply(calc)}
								sx={{ textTransform: 'none', fontWeight: 700 }}
							>
								{targetRowLabel ? `Apply to ${targetRowLabel}` : 'Apply to Tape Roll Row'}
							</Button>
						</Stack>
					)}
				</Box>
			) : (
				<Alert severity="info" sx={{ mt: 1.5 }}>
					Enter a valid Roll Length and Zipper Cut Length above to see the exact piece yield per roll.
				</Alert>
			)}
		</Paper>
	);
}

function MetricBox({
	label,
	value,
	hint,
	highlight
}: {
	label: string;
	value: string;
	hint: string;
	highlight?: boolean;
}) {
	return (
		<Box
			sx={{
				p: 1,
				borderRadius: 1.5,
				bgcolor: highlight ? 'rgba(22, 163, 74, 0.08)' : 'action.hover',
				border: highlight ? '1px solid rgba(22, 163, 74, 0.35)' : '1px solid transparent'
			}}
		>
			<Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 600 }}>
				{label}
			</Typography>
			<Typography
				variant="subtitle2"
				className="font-mono"
				sx={{
					fontWeight: 800,
					fontSize: 15,
					color: highlight ? 'success.main' : 'text.primary'
				}}
			>
				{value}
			</Typography>
			<Typography variant="caption" color="text.secondary" sx={{ fontSize: 10.5 }}>
				{hint}
			</Typography>
		</Box>
	);
}

export function ProductionPlannerTable({
	rows,
	defaultOrderQty = 1000
}: {
	rows: PlannerMaterialRow[];
	defaultOrderQty?: number;
}) {
	const [mode, setMode] = useState<'by_pieces' | 'by_rolls'>('by_pieces');
	const [targetPieces, setTargetPieces] = useState<number>(defaultOrderQty);
	const [availableRolls, setAvailableRolls] = useState<number>(1);

	const validRows = useMemo(
		() => rows.filter((r) => r.name && r.perPieceQty > 0),
		[rows]
	);

	// Primary roll/batch material (the material where 1 unit makes > 1 finished piece, preferring ROLL)
	const primaryRollRow = useMemo(() => {
		return (
			validRows.find((r) => r.uom.toUpperCase() === 'ROLL') ??
			validRows.find((r) => r.perPieceQty < 1) ??
			validRows[0] ??
			null
		);
	}, [validRows]);

	const effectivePieces = useMemo(() => {
		if (mode === 'by_pieces') return Math.max(1, targetPieces || 1);
		if (!primaryRollRow || primaryRollRow.perPieceQty <= 0) return 0;
		return Math.floor((availableRolls || 0) / primaryRollRow.perPieceQty);
	}, [mode, targetPieces, availableRolls, primaryRollRow]);

	if (validRows.length === 0) return null;

	return (
		<Stack spacing={2}>
			<Stack
				direction={{ xs: 'column', md: 'row' }}
				justifyContent="space-between"
				alignItems={{ md: 'center' }}
				spacing={1.5}
			>
				<ToggleButtonGroup
					size="small"
					exclusive
					value={mode}
					onChange={(_, v) => v && setMode(v)}
				>
					<ToggleButton value="by_pieces" sx={{ textTransform: 'none', fontWeight: 700, px: 1.5 }}>
						Plan by Order Pieces
					</ToggleButton>
					<ToggleButton value="by_rolls" sx={{ textTransform: 'none', fontWeight: 700, px: 1.5 }}>
						Calculate from 1+ Roll(s)
					</ToggleButton>
				</ToggleButtonGroup>

				{mode === 'by_pieces' ? (
					<Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
						<TextField
							size="small"
							type="number"
							label="Order Qty (Pieces)"
							value={targetPieces}
							onChange={(e) => setTargetPieces(Math.max(1, parseInt(e.target.value, 10) || 1))}
							slotProps={{ htmlInput: { min: 1, step: 100 } }}
							sx={{ width: 150 }}
						/>
						{[100, 500, 1000, 5000, 10000].map((q) => (
							<Chip
								key={q}
								size="small"
								label={`${q.toLocaleString('en-IN')} pcs`}
								variant={targetPieces === q ? 'filled' : 'outlined'}
								color={targetPieces === q ? 'primary' : 'default'}
								onClick={() => setTargetPieces(q)}
								sx={{ fontWeight: 700 }}
							/>
						))}
					</Stack>
				) : (
					<Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
						<TextField
							size="small"
							type="number"
							label={`Available ${primaryRollRow?.uom || 'ROLL'}(s)`}
							value={availableRolls}
							onChange={(e) => setAvailableRolls(Math.max(0.1, Number(e.target.value) || 1))}
							slotProps={{ htmlInput: { min: 0.5, step: 1 } }}
							sx={{ width: 150 }}
						/>
						{[1, 2, 5, 10, 20].map((r) => (
							<Chip
								key={r}
								size="small"
								label={`${r} ${primaryRollRow?.uom || 'ROLL'}${r > 1 ? 's' : ''}`}
								variant={availableRolls === r ? 'filled' : 'outlined'}
								color={availableRolls === r ? 'success' : 'default'}
								onClick={() => setAvailableRolls(r)}
								sx={{ fontWeight: 700 }}
							/>
						))}
					</Stack>
				)}
			</Stack>

			{mode === 'by_rolls' && primaryRollRow && (
				<Alert severity="success" icon={<FuseSvgIcon size={18}>lucide:package-check</FuseSvgIcon>}>
					From{' '}
					<b>
						{formatSmartNum(availableRolls, 2)} {primaryRollRow.uom}
					</b>{' '}
					of <b>{primaryRollRow.name}</b>, you can practically produce{' '}
					<b>{effectivePieces.toLocaleString('en-IN')} finished pieces</b> (after{' '}
					{primaryRollRow.wastagePercent}% wastage). Below are the exact companion materials needed to finish
					those {effectivePieces.toLocaleString('en-IN')} pieces:
				</Alert>
			)}

			<TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
				<Table size="small">
					<TableHead>
						<TableRow sx={{ bgcolor: 'action.hover' }}>
							<TableCell sx={{ fontWeight: 700 }}>Raw Material</TableCell>
							<TableCell sx={{ fontWeight: 700 }}>Yield Rule</TableCell>
							<TableCell align="right" sx={{ fontWeight: 700 }}>
								Net Yield / 1 Unit
							</TableCell>
							<TableCell align="right" sx={{ fontWeight: 700 }}>
								Exact Required ({effectivePieces.toLocaleString('en-IN')} pcs)
							</TableCell>
							<TableCell align="right" sx={{ fontWeight: 700 }}>
								Practical Issue Qty
							</TableCell>
							<TableCell align="right" sx={{ fontWeight: 700 }}>
								Surplus / Buffer
							</TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{validRows.map((row) => {
							const netPcsPerUnit = row.perPieceQty > 0 ? 1 / row.perPieceQty : 0;
							const exactNeeded = effectivePieces * row.perPieceQty;
							const isWholeUom = WHOLE_ISSUE_UOMS.has(row.uom.toUpperCase());
							const issueQty = isWholeUom ? Math.ceil(exactNeeded) : Number(exactNeeded.toFixed(3));
							const surplusPieces = Math.max(
								0,
								Math.floor(issueQty * netPcsPerUnit) - effectivePieces
							);

							return (
								<TableRow key={row.key} hover>
									<TableCell>
										<Typography variant="body2" fontWeight={700}>
											{row.name}
										</Typography>
										{row.code && (
											<Typography variant="caption" color="text.secondary">
												{row.code}
											</Typography>
										)}
									</TableCell>
									<TableCell>
										<Chip
											size="small"
											variant="outlined"
											label={`${formatSmartNum(row.inputQty, 2)} ${row.uom} → ${formatSmartNum(row.outputPieces, 2)} pcs${row.wastagePercent > 0 ? ` (+${row.wastagePercent}%)` : ''}`}
											sx={{ fontWeight: 600, fontSize: 11.5 }}
										/>
									</TableCell>
									<TableCell align="right" className="font-mono">
										<b>{formatSmartNum(netPcsPerUnit, 1)} pcs</b> / 1 {row.uom}
									</TableCell>
									<TableCell align="right" className="font-mono">
										{formatSmartNum(exactNeeded, 3)} {row.uom}
									</TableCell>
									<TableCell align="right">
										<Chip
											size="small"
											color="primary"
											label={`${formatSmartNum(issueQty, isWholeUom ? 0 : 2)} ${row.uom}`}
											sx={{ fontWeight: 800, fontFamily: 'monospace' }}
										/>
									</TableCell>
									<TableCell align="right">
										<Typography variant="caption" color="text.secondary" className="font-mono">
											{surplusPieces > 0
												? `+${surplusPieces.toLocaleString('en-IN')} pcs`
												: 'Exact'}
										</Typography>
									</TableCell>
								</TableRow>
							);
						})}
					</TableBody>
				</Table>
			</TableContainer>
		</Stack>
	);
}
