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
import TableFooter from '@mui/material/TableFooter';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { motion } from 'motion/react';
import useParams from '@fuse/hooks/useParams';
import useThemeMediaQuery from '@fuse/hooks/useThemeMediaQuery';

import { useBOM } from '../../api/hooks/useBOMs';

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
			<Typography variant="body2" fontWeight={500}>{value || '—'}</Typography>
		</div>
	);
}

function BOMDetailContent({ bom }: { bom: any }) {
	const items = bom.bom_items || [];

	const totalWeightG = items.reduce((sum: number, item: any) => {
		return sum + (item.uom === 'g' ? Number(item.weight_grams) : 0);
	}, 0);

	return (
		<div className="flex flex-col gap-6 p-4 sm:p-6">
			{/* ── Header Info ── */}
			<Paper variant="outlined" sx={{ p: 2 }}>
				<Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
					BOM Details
				</Typography>
				<div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
					<div>
						<InfoRow label="BOM Code" value={bom.bom_code} />
						<InfoRow label="Version" value={`v${bom.version}`} />
						<InfoRow label="Status" value={
							<Chip
								label={bom.is_active ? 'Active' : 'Inactive'}
								color={bom.is_active ? 'success' : 'default'}
								size="small"
							/>
						} />
						<InfoRow label="Total Weight" value={`${Number(bom.total_weight_grams).toFixed(3)} g`} />
					</div>
					<div>
						<InfoRow label="Finished Item" value={`${bom.item_name} (${bom.item_code})`} />
						<InfoRow
							label="Variant"
							value={
								bom.variant_attributes?.length
									? bom.variant_attributes.map((a: any) => `${a.attribute}: ${a.value}`).join(' / ')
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

			{/* ── Raw Materials ── */}
			<Paper variant="outlined">
				<Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2, py: 1.5 }}>
					<Typography variant="subtitle1" fontWeight={700}>
						Raw Materials
					</Typography>
					<Chip label={`${items.length} item${items.length !== 1 ? 's' : ''}`} size="small" variant="outlined" />
				</Stack>
				<Divider />
				<Table size="small">
					<TableHead>
						<TableRow sx={{ bgcolor: 'grey.50' }}>
							<TableCell sx={{ fontWeight: 600 }}>#</TableCell>
							<TableCell sx={{ fontWeight: 600 }}>Raw Material</TableCell>
							<TableCell sx={{ fontWeight: 600 }}>Code</TableCell>
							<TableCell sx={{ fontWeight: 600 }}>Type</TableCell>
							<TableCell sx={{ fontWeight: 600 }}>Supplier</TableCell>
							<TableCell sx={{ fontWeight: 600 }} align="right">Quantity</TableCell>
							<TableCell sx={{ fontWeight: 600 }}>UOM</TableCell>
							{totalWeightG > 0 && (
								<TableCell sx={{ fontWeight: 600 }} align="right">% Weight</TableCell>
							)}
							<TableCell sx={{ fontWeight: 600 }}>Remarks</TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{items.map((item: any, idx: number) => (
							<TableRow key={item.id ?? idx} hover>
								<TableCell>{idx + 1}</TableCell>
								<TableCell>
									<Typography variant="body2" fontWeight={500}>
										{item.raw_material_name}
									</Typography>
								</TableCell>
								<TableCell>
									<Typography variant="body2" color="text.secondary">
										{item.raw_material_code}
									</Typography>
								</TableCell>
								<TableCell>
									<Chip
										label={item.raw_material_type || '—'}
										size="small"
										variant="outlined"
									/>
								</TableCell>
								<TableCell>
									<Typography variant="body2" color="text.secondary">
										{item.supplier_name
											? `${item.supplier_code} – ${item.supplier_name}`
											: '—'}
									</Typography>
								</TableCell>
								<TableCell align="right">
									<Typography variant="body2" className="font-mono font-semibold">
										{Number(item.weight_grams).toLocaleString(undefined, { maximumFractionDigits: 3 })}
									</Typography>
								</TableCell>
								<TableCell>{item.uom}</TableCell>
								{totalWeightG > 0 && (
									<TableCell align="right">
										<Typography variant="body2" color="text.secondary" className="font-mono">
											{item.weight_percentage && item.weight_percentage !== '—'
												? `${item.weight_percentage}%`
												: '—'}
										</Typography>
									</TableCell>
								)}
								<TableCell>
									<Typography variant="body2" color="text.secondary">
										{item.remarks || '—'}
									</Typography>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
					<TableFooter>
						<TableRow>
							<TableCell colSpan={totalWeightG > 0 ? 8 : 7}>
								<Typography variant="body2" fontWeight={600}>
									Total Weight
								</Typography>
							</TableCell>
							<TableCell colSpan={2}>
								<Typography variant="body2" fontWeight={700} className="font-mono" color="primary">
									{Number(bom.total_weight_grams).toFixed(3)} g
									<Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
										({(Number(bom.total_weight_grams) / 1000).toFixed(3)} kg)
									</Typography>
								</Typography>
							</TableCell>
						</TableRow>
					</TableFooter>
				</Table>
			</Paper>

			{/* ── Audit ── */}
			<Paper variant="outlined" sx={{ p: 2 }}>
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
