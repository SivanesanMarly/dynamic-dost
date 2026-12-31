'use client';

import FuseLoading from '@fuse/core/FuseLoading';
import FusePageCarded from '@fuse/core/FusePageCarded';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import Link from '@fuse/core/Link';
import NavLinkAdapter from '@fuse/core/NavLinkAdapter';
import PageBreadcrumb from 'src/components/PageBreadcrumb';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { motion } from 'motion/react';
import useParams from '@fuse/hooks/useParams';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';

import { useBOM } from '../../api/hooks/useBOMs';
import {
	computePerPiece,
	formatSmartNum,
	PlannerMaterialRow,
	ProductionPlannerTable
} from '../ui/BOMYieldCalculator';

function BOMDetailHeader({ bom }: { bom: any }) {
	return (
		<div className="flex flex-auto flex-col py-4">
			<PageBreadcrumb className="mb-2" />
			<div className="flex min-w-0 flex-auto flex-col gap-2 sm:flex-row sm:items-center">
				<motion.div
					className="flex min-w-0 flex-col"
					initial={{ x: -20 }}
					animate={{ x: 0, transition: { delay: 0.2 } }}
				>
					<Typography className="truncate text-lg font-semibold sm:text-2xl">
						{bom.bom_code}
					</Typography>
					<Typography variant="caption" color="text.secondary" className="font-medium">
						{bom.item_name}
						{bom.item_variant_name ? ` — ${bom.item_variant_name}` : ''}
					</Typography>
				</motion.div>

				<motion.div
					className="flex w-full flex-1 justify-end gap-2"
					initial={{ opacity: 0, x: 20 }}
					animate={{ opacity: 1, x: 0, transition: { delay: 0.2 } }}
				>
					<Button
						variant="outlined"
						color="inherit"
						component={Link}
						to="/apps/bom/boms"
					>
						Back
					</Button>
					<Button
						variant="contained"
						color="secondary"
						component={NavLinkAdapter}
						to={`/apps/bom/boms/${bom.id}`}
						startIcon={<FuseSvgIcon>lucide:pencil</FuseSvgIcon>}
					>
						Edit
					</Button>
				</motion.div>
			</div>
		</div>
	);
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
	return (
		<div className="flex gap-2 py-1">
			<Typography variant="body2" color="text.secondary" sx={{ minWidth: 160 }}>
				{label}
			</Typography>
			<Typography variant="body2" fontWeight={500}>
				{value || '—'}
			</Typography>
		</div>
	);
}

function BOMDetailContent({ bom }: { bom: any }) {
	const items = bom.bom_items || [];

	const plannerRows: PlannerMaterialRow[] = items.map((item: any, idx: number) => {
		const inp = Number(item.input_qty ?? 0);
		const out = Number(item.output_pieces ?? 0);
		const waste = Number(item.wastage_percent ?? 0);
		const fallbackWg = Number(item.weight_grams ?? 0);
		const perPieceQty = inp > 0 && out > 0 ? computePerPiece(inp, out, waste) : fallbackWg;
		return {
			key: item.id ?? idx,
			name: item.raw_material_name || '',
			code: item.raw_material_code || '',
			uom: item.uom || 'PCS',
			inputQty: inp > 0 ? inp : fallbackWg > 0 ? fallbackWg : 1,
			outputPieces: out > 0 ? out : 1,
			wastagePercent: waste,
			perPieceQty
		};
	});

	const rollLine = items.find((i: any) => (i.uom || '').toUpperCase() === 'ROLL');

	return (
		<div className="flex flex-col gap-6 p-4 sm:p-6">
			{/* ── Header Info ── */}
			<Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
				<Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
					BOM Details
				</Typography>
				<div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
					<div>
						<InfoRow label="BOM Code" value={bom.bom_code} />
						<InfoRow label="Version" value={`v${bom.version}`} />
						<InfoRow
							label="Status"
							value={
								<Chip
									label={bom.is_active ? 'Active' : 'Inactive'}
									color={bom.is_active ? 'success' : 'default'}
									size="small"
								/>
							}
						/>
						{rollLine && (
							<InfoRow
								label="1 Roll Yield"
								value={
									<Chip
										size="small"
										color="success"
										label={`1 ROLL → ${formatSmartNum(Number(rollLine.pieces_per_unit || 0), 1)} net pcs (${formatSmartNum(Number(rollLine.output_pieces || 0), 0)} gross, ${Number(rollLine.wastage_percent || 0)}% waste)`}
										sx={{ fontWeight: 700 }}
									/>
								}
							/>
						)}
					</div>
					<div>
						<InfoRow label="Finished Item" value={`${bom.item_name} (${bom.item_code})`} />
						<InfoRow
							label="Variant"
							value={
								bom.variant_attributes?.length
									? bom.variant_attributes
											.map((a: any) => `${a.attribute}: ${a.value}`)
											.join(' / ')
									: '—'
							}
						/>
						<InfoRow
							label="Supplier"
							value={
								bom.supplier_name
									? `${bom.supplier_code} – ${bom.supplier_name}`
									: '—'
							}
						/>
					</div>
				</div>

				{bom.remarks && (
					<>
						<Divider sx={{ my: 1.5 }} />
						<Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
							Remarks
						</Typography>
						<Typography variant="body2">{bom.remarks}</Typography>
					</>
				)}
			</Paper>

			{/* ── Raw Materials (Yield & Per-Piece Spec) ── */}
			<Paper variant="outlined" sx={{ borderRadius: 2.5, overflow: 'hidden' }}>
				<Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2, py: 1.5 }}>
					<Typography variant="subtitle1" fontWeight={700}>
						Raw Material Consumption &amp; Yield
					</Typography>
					<Chip label={`${items.length} material${items.length !== 1 ? 's' : ''}`} size="small" variant="outlined" />
				</Stack>
				<Divider />
				<TableContainer>
					<Table size="small">
						<TableHead>
							<TableRow sx={{ bgcolor: 'action.hover' }}>
								<TableCell sx={{ fontWeight: 700 }}>#</TableCell>
								<TableCell sx={{ fontWeight: 700 }}>Raw Material</TableCell>
								<TableCell sx={{ fontWeight: 700 }}>Input → Output</TableCell>
								<TableCell sx={{ fontWeight: 700 }} align="right">
									Wastage %
								</TableCell>
								<TableCell sx={{ fontWeight: 700 }} align="right">
									Net Yield / 1 Unit
								</TableCell>
								<TableCell sx={{ fontWeight: 700 }} align="right">
									Exact / 1 Piece
								</TableCell>
								<TableCell sx={{ fontWeight: 700 }} align="right">
									Per 1,000 Pieces
								</TableCell>
								<TableCell sx={{ fontWeight: 700 }}>Remarks</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{items.map((item: any, idx: number) => {
								const inp = Number(item.input_qty ?? item.weight_grams ?? 0);
								const out = Number(item.output_pieces ?? 1);
								const waste = Number(item.wastage_percent ?? 0);
								const perPc = Number(item.weight_grams ?? 0);
								const pcsPerUnit =
									Number(item.pieces_per_unit) || (perPc > 0 ? 1 / perPc : 0);
								const per1000 =
									Number(item.units_per_1000) || perPc * 1000;

								return (
									<TableRow key={item.id ?? idx} hover>
										<TableCell>{idx + 1}</TableCell>
										<TableCell>
											<Typography variant="body2" fontWeight={600}>
												{item.raw_material_name}
											</Typography>
											<Typography variant="caption" color="text.secondary">
												{item.raw_material_code}
												{item.supplier_name ? ` · ${item.supplier_name}` : ''}
											</Typography>
										</TableCell>
										<TableCell>
											<Chip
												size="small"
												variant="outlined"
												color={item.uom?.toUpperCase() === 'ROLL' ? 'primary' : 'default'}
												label={`${formatSmartNum(inp, 2)} ${item.uom} → ${formatSmartNum(out, 2)} pcs`}
												sx={{ fontWeight: 700 }}
											/>
										</TableCell>
										<TableCell align="right" className="font-mono">
											{waste > 0 ? `${waste}%` : '—'}
										</TableCell>
										<TableCell align="right">
											<Typography
												variant="body2"
												className="font-mono"
												sx={{ fontWeight: 800, color: 'success.main' }}
											>
												{formatSmartNum(pcsPerUnit, 1)} pcs / 1 {item.uom}
											</Typography>
										</TableCell>
										<TableCell align="right" className="font-mono">
											{perPc.toFixed(6)} {item.uom}
										</TableCell>
										<TableCell align="right" className="font-mono">
											<b>{formatSmartNum(per1000, 2)}</b> {item.uom}
										</TableCell>
										<TableCell>
											<Typography variant="caption" color="text.secondary">
												{item.remarks || '—'}
											</Typography>
										</TableCell>
									</TableRow>
								);
							})}
						</TableBody>
					</Table>
				</TableContainer>
			</Paper>

			{/* ── Interactive Production Planner (Order Pieces <-> Rolls) ── */}
			{plannerRows.length > 0 && (
				<Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
					<Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
						Interactive Material Calculator (Order Pieces ↔ Rolls)
					</Typography>
					<ProductionPlannerTable rows={plannerRows} defaultOrderQty={1000} />
				</Paper>
			)}

			{/* ── Audit ── */}
			<Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
				<Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
					Audit
				</Typography>
				<div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
					<InfoRow label="Created by" value={bom.created_by_name || '—'} />
					<InfoRow label="Created at" value={bom.created_at ? new Date(bom.created_at).toLocaleString() : '—'} />
					<InfoRow label="Updated by" value={bom.updated_by_name || '—'} />
					<InfoRow label="Updated at" value={bom.updated_at ? new Date(bom.updated_at).toLocaleString() : '—'} />
				</div>
			</Paper>
		</div>
	);
}

function BOMDetailView() {
	const isMobile = useThemeMediaQuery((theme) => theme.breakpoints.down('lg'));
	const routeParams = useParams();
	const { bomId } = routeParams as { bomId: string };

	const { data: bom, isLoading, isError } = useBOM(Number(bomId));

	if (isLoading) return <FuseLoading />;

	if (isError || !bom) {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1, transition: { delay: 0.1 } }}
				className="flex h-full flex-1 flex-col items-center justify-center"
			>
				<Typography color="text.secondary" variant="h5">
					BOM not found
				</Typography>
				<Button className="mt-6" component={Link} variant="outlined" to="/apps/bom/boms" color="inherit">
					Back to BOMs
				</Button>
			</motion.div>
		);
	}

	return (
		<FusePageCarded
			header={<BOMDetailHeader bom={bom} />}
			content={<BOMDetailContent bom={bom} />}
			scroll={isMobile ? 'page' : 'content'}
		/>
	);
}

export default BOMDetailView;
