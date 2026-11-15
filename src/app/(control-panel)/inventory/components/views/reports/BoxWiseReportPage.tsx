// inventory/components/views/reports/BoxWiseReportPage.tsx
import { useEffect, useMemo, useState } from 'react';
import {
	Accordion, AccordionDetails, AccordionSummary,
	Box, Chip, FormControl, IconButton, InputAdornment, InputLabel,
	LinearProgress, MenuItem, Paper, Select, Stack,
	Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
	TextField, Typography
} from '@mui/material';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/utils/api';
import { useWarehousesMinimal } from '../../../api/hooks/useInventory';
import type { PackingBox } from 'src/app/(control-panel)/delivery/api/types';
import { ChipColor, fmtQty, ReportShell } from './shared';

const BOX_STATUS_FILTER: { value: string; label: string }[] = [
	{ value: 'open',             label: 'Open' },
	{ value: 'packed',           label: 'Packed' },
	{ value: 'partial_dispatch', label: 'Partial Dispatch' },
	{ value: 'dispatched',       label: 'Dispatched' },
	{ value: 'delivered',        label: 'Delivered' }
];

const BOX_DELIVERY_STATUS: Record<string, { label: string; color: ChipColor }> = {
	open:             { label: 'Open',             color: 'warning' },
	packed:           { label: 'Packed',           color: 'info'    },
	pending_dc:       { label: 'Pending DC',       color: 'info'    },
	part_delivered:   { label: 'Part Delivered',   color: 'warning' },
	partial_dispatch: { label: 'Partial Dispatch', color: 'warning' },
	dispatched:       { label: 'Dispatched',       color: 'info'    },
	fully_dispatched: { label: 'Fully Dispatched', color: 'success' },
	delivered:        { label: 'Delivered',        color: 'success' }
};

const PAGE_SIZES = [10, 20, 50];

export default function BoxWiseReportPage() {
	const [warehouse, setWarehouse] = useState('');
	const [status, setStatus] = useState('');
	const [search, setSearch] = useState('');
	const [debouncedSearch, setDebouncedSearch] = useState('');
	const [page, setPage] = useState(1);
	const [pageSize, setPageSize] = useState(20);
	const [expanded, setExpanded] = useState<number | null>(null);
	const { data: warehouses } = useWarehousesMinimal();

	useEffect(() => {
		const t = setTimeout(() => { setDebouncedSearch(search); setPage(1); }, 400);
		return () => clearTimeout(t);
	}, [search]);

	const queryParams: Record<string, string> = {
		page: String(page),
		page_size: String(pageSize)
	};
	if (warehouse)       queryParams.warehouse = warehouse;
	if (status)          queryParams.status    = status;
	if (debouncedSearch) queryParams.search    = debouncedSearch;

	const { data: boxData, isLoading } = useQuery<{ results: PackingBox[]; count: number }>({
		queryKey: ['reports', 'box-wise', page, pageSize, warehouse, status, debouncedSearch],
		queryFn:  () => api.get('delivery/packing-boxes/', { searchParams: queryParams }).json()
	});

	const boxes      = boxData?.results ?? [];
	const totalCount = boxData?.count ?? 0;
	const totalPages = Math.ceil(totalCount / pageSize);

	const uomTotals = useMemo(() => {
		const map: Record<string, { packed: number; dispatched: number; pending: number; balance: number }> = {};
		for (const box of boxes) {
			for (const it of box.items) {
				const uom = it.uom_code ?? '';
				if (!uom) continue;
				if (!map[uom]) map[uom] = { packed: 0, dispatched: 0, pending: 0, balance: 0 };
				map[uom].packed     += Number(it.quantity);
				map[uom].dispatched += Number(it.dispatched_qty ?? 0);
				map[uom].pending    += Number(it.pending_qty ?? 0);
				map[uom].balance    += Number(it.balance_qty ?? it.quantity);
			}
		}
		return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
	}, [boxes]);

	function resetPage() { setPage(1); setExpanded(null); }
	const hasFilters = !!(warehouse || status || search);

	return (
		<ReportShell
			icon="lucide:box"
			title="Box Wise Report"
			subtitle="Packed, dispatched, pending and balance quantities per box"
			kpis={[
				{ label: 'Total Boxes', value: totalCount },
				{ label: 'On Page', value: boxes.length }
			]}
			filters={
				<>
					<FormControl size="small" sx={{ minWidth: 160 }}>
						<InputLabel>Warehouse</InputLabel>
						<Select label="Warehouse" value={warehouse}
							onChange={e => { setWarehouse(e.target.value); resetPage(); }}>
							<MenuItem value="">All</MenuItem>
							{warehouses?.map(w => <MenuItem key={w.id} value={String(w.id)}>{w.name}</MenuItem>)}
						</Select>
					</FormControl>
					<FormControl size="small" sx={{ minWidth: 180 }}>
						<InputLabel>Status</InputLabel>
						<Select label="Status" value={status}
							onChange={e => { setStatus(e.target.value); resetPage(); }}>
							<MenuItem value="">All Statuses</MenuItem>
							{BOX_STATUS_FILTER.map(({ value, label }) => (
								<MenuItem key={value} value={value}>{label}</MenuItem>
							))}
						</Select>
					</FormControl>
					<TextField
						size="small" placeholder="Search box no. or product…" value={search}
						onChange={e => setSearch(e.target.value)} sx={{ minWidth: 260 }}
						InputProps={{
							startAdornment: (
								<InputAdornment position="start">
									<FuseSvgIcon size={16}>lucide:search</FuseSvgIcon>
								</InputAdornment>
							)
						}}
					/>
					{hasFilters && (
						<Chip label="Clear" size="small" variant="outlined"
							onClick={() => { setWarehouse(''); setStatus(''); setSearch(''); resetPage(); }} />
					)}
				</>
			}
		>
			{isLoading && <LinearProgress sx={{ mb: 2 }} />}

			{uomTotals.length > 0 && (
				<Paper variant="outlined" sx={{ p: 1.5, mb: 2, bgcolor: 'grey.50' }}>
					<Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.5}>
						UOM Wise Summary
						<Typography component="span" variant="caption" color="text.disabled"> (this page)</Typography>
					</Typography>
					<Stack direction="row" spacing={3} flexWrap="wrap">
						{uomTotals.map(([uom, t]) => (
							<Box key={uom} sx={{ minWidth: 140 }}>
								<Typography variant="caption" color="primary.main" fontWeight={600} display="block">{uom}</Typography>
								<Stack direction="row" spacing={1.5}>
									<Box>
										<Typography variant="caption" color="text.secondary" display="block">Packed</Typography>
										<Typography variant="body2" fontWeight={700}>{fmtQty(t.packed)}</Typography>
									</Box>
									<Box>
										<Typography variant="caption" color="info.main" display="block">Dispatched</Typography>
										<Typography variant="body2" fontWeight={700} color="info.main">{fmtQty(t.dispatched)}</Typography>
									</Box>
									{t.pending > 0 && (
										<Box>
											<Typography variant="caption" color="warning.main" display="block">Pending</Typography>
											<Typography variant="body2" fontWeight={700} color="warning.main">{fmtQty(t.pending)}</Typography>
										</Box>
									)}
									<Box>
										<Typography variant="caption" color="success.main" display="block">Balance</Typography>
										<Typography variant="body2" fontWeight={700} color="success.main">{fmtQty(t.balance)}</Typography>
									</Box>
								</Stack>
							</Box>
						))}
					</Stack>
				</Paper>
			)}

			{boxes.length === 0 && !isLoading && (
				<Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
					No packing boxes found.
				</Typography>
			)}

			<Stack spacing={0.75}>
				{boxes.map(box => {
					const ds = box.delivery_status ?? box.status;
					const { label: dsLabel, color: dsColor } = BOX_DELIVERY_STATUS[ds] ?? { label: ds, color: 'default' as ChipColor };
					const isOpen = expanded === box.id;
					const totalPacked     = box.items.reduce((s, it) => s + Number(it.quantity), 0);
					const totalDispatched = box.items.reduce((s, it) => s + Number(it.dispatched_qty ?? 0), 0);
					const totalPending    = box.items.reduce((s, it) => s + Number(it.pending_qty ?? 0), 0);
					const totalBalance    = box.items.reduce((s, it) => s + Number(it.balance_qty ?? it.quantity), 0);

					return (
						<Accordion key={box.id} expanded={isOpen}
							onChange={() => setExpanded(isOpen ? null : box.id)}
							disableGutters elevation={0}
							sx={{
								border: '1px solid', borderColor: 'divider', borderRadius: '8px !important',
								overflow: 'hidden', '&:before': { display: 'none' }
							}}>
							<AccordionSummary
								expandIcon={<FuseSvgIcon size={16}>lucide:chevron-down</FuseSvgIcon>}
								sx={{ minHeight: 56, '& .MuiAccordionSummary-content': { my: 0.5 } }}>
								<Stack direction="row" spacing={2} alignItems="center"
									sx={{ flex: 1, mr: 1, flexWrap: 'wrap' }}>
									<Typography fontWeight={700} fontFamily="monospace" sx={{ minWidth: 140 }}>
										{box.box_number}
									</Typography>
									<Chip label={dsLabel} size="small" color={dsColor} />
									<Typography variant="caption" color="text.secondary">{box.warehouse_name}</Typography>
									{box.category_name && (
										<Chip label={box.category_name} size="small" variant="outlined" />
									)}
									<Box sx={{ flex: 1 }} />
									<Stack direction="row" spacing={2} sx={{ mr: 1 }}>
										<Box sx={{ textAlign: 'right' }}>
											<Typography variant="caption" color="text.secondary" display="block">Items</Typography>
											<Typography variant="body2" fontWeight={700}>{box.item_count}</Typography>
										</Box>
										<Box sx={{ textAlign: 'right' }}>
											<Typography variant="caption" color="text.secondary" display="block">Packed</Typography>
											<Typography variant="body2" fontWeight={700}>{fmtQty(totalPacked)}</Typography>
										</Box>
										{totalDispatched > 0 && (
											<Box sx={{ textAlign: 'right' }}>
												<Typography variant="caption" color="info.main" display="block">Dispatched</Typography>
												<Typography variant="body2" fontWeight={700} color="info.main">{fmtQty(totalDispatched)}</Typography>
											</Box>
										)}
										{totalPending > 0 && (
											<Box sx={{ textAlign: 'right' }}>
												<Typography variant="caption" color="warning.main" display="block">Pending</Typography>
												<Typography variant="body2" fontWeight={700} color="warning.main">{fmtQty(totalPending)}</Typography>
											</Box>
										)}
										<Box sx={{ textAlign: 'right' }}>
											<Typography variant="caption" color="success.main" display="block">Balance</Typography>
											<Typography variant="body2" fontWeight={700}
												color={totalBalance <= 0 ? 'text.disabled' : 'success.main'}>
												{fmtQty(totalBalance)}
											</Typography>
										</Box>
									</Stack>
								</Stack>
							</AccordionSummary>
							<AccordionDetails sx={{ p: 0, borderTop: '1px solid', borderColor: 'divider' }}>
								<TableContainer sx={{ maxHeight: 360, overflowX: 'auto', overflowY: 'auto' }}>
								<Table size="small" stickyHeader sx={{ minWidth: 560 }}>
									<TableHead>
										<TableRow sx={{ '& th': { bgcolor: 'background.paper' } }}>
											<TableCell sx={{ fontWeight: 700, width: 120 }}>Code</TableCell>
											<TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
											<TableCell sx={{ fontWeight: 700, width: 90 }} align="right">Packed</TableCell>
											<TableCell sx={{ fontWeight: 700, width: 90 }} align="right">Dispatched</TableCell>
											<TableCell sx={{ fontWeight: 700, width: 90 }} align="right">Pending</TableCell>
											<TableCell sx={{ fontWeight: 700, width: 90 }} align="right">Balance</TableCell>
											<TableCell sx={{ fontWeight: 700, width: 60 }}>UOM</TableCell>
										</TableRow>
									</TableHead>
									<TableBody>
										{box.items.length === 0 ? (
											<TableRow>
												<TableCell colSpan={7}>
													<Typography variant="caption" color="text.secondary">No items.</Typography>
												</TableCell>
											</TableRow>
										) : box.items.map((it, i) => {
											const packed     = Number(it.quantity);
											const dispatched = Number(it.dispatched_qty ?? 0);
											const pending    = Number(it.pending_qty ?? 0);
											const balance    = Number(it.balance_qty ?? packed);
											const pctD = packed > 0 ? Math.round((dispatched / packed) * 100) : 0;
											const pctP = packed > 0 ? Math.round((pending    / packed) * 100) : 0;
											const pctB = packed > 0 ? Math.round((balance    / packed) * 100) : 0;
											return (
												<TableRow key={i} sx={{ bgcolor: i % 2 === 1 ? 'action.hover' : undefined }}>
													<TableCell>
														<Typography variant="caption" fontFamily="monospace" fontWeight={700}>
															{it.product_code}
														</Typography>
													</TableCell>
													<TableCell>
														<Typography variant="caption">{it.product_name}</Typography>
														{packed > 0 && (
															<Box sx={{
																display: 'flex', height: 4, borderRadius: 2, overflow: 'hidden',
																mt: 0.3, bgcolor: 'action.hover', maxWidth: 160
															}}>
																{pctD > 0 && <Box sx={{ width: `${pctD}%`, bgcolor: 'info.main' }} />}
																{pctP > 0 && <Box sx={{ width: `${pctP}%`, bgcolor: 'warning.main' }} />}
																{pctB > 0 && <Box sx={{ width: `${pctB}%`, bgcolor: balance <= 0 ? 'action.disabled' : 'success.light' }} />}
															</Box>
														)}
													</TableCell>
													<TableCell align="right">
														<Typography variant="caption" fontFamily="monospace">{fmtQty(packed)}</Typography>
													</TableCell>
													<TableCell align="right">
														<Typography variant="caption" fontFamily="monospace"
															color={dispatched > 0 ? 'info.main' : 'text.disabled'}>
															{fmtQty(dispatched)}
														</Typography>
													</TableCell>
													<TableCell align="right">
														<Typography variant="caption" fontFamily="monospace"
															color={pending > 0 ? 'warning.main' : 'text.disabled'}>
															{fmtQty(pending)}
														</Typography>
													</TableCell>
													<TableCell align="right">
														<Typography variant="caption" fontFamily="monospace" fontWeight={700}
															color={balance <= 0 ? 'text.disabled' : balance < packed ? 'warning.main' : 'success.main'}>
															{fmtQty(balance)}
														</Typography>
													</TableCell>
													<TableCell>
														<Typography variant="caption" color="text.secondary">{it.uom_code}</Typography>
													</TableCell>
												</TableRow>
											);
										})}
									</TableBody>
								</Table>
								</TableContainer>
							</AccordionDetails>
						</Accordion>
					);
				})}
			</Stack>

			{totalPages > 0 && (
				<Stack direction="row" spacing={2} mt={2} alignItems="center"
					justifyContent="space-between" flexWrap="wrap">
					<Stack direction="row" spacing={1} alignItems="center">
						<Typography variant="caption" color="text.secondary">Rows per page:</Typography>
						<Select size="small" value={pageSize}
							onChange={e => { setPageSize(Number(e.target.value)); resetPage(); }}
							sx={{ height: 32, fontSize: 13 }}>
							{PAGE_SIZES.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
						</Select>
					</Stack>
					<Stack direction="row" spacing={1} alignItems="center">
						<Typography variant="caption" color="text.secondary">
							{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, totalCount)} of {totalCount}
						</Typography>
						<IconButton size="small" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
							<FuseSvgIcon size={16}>lucide:chevron-left</FuseSvgIcon>
						</IconButton>
						<Typography variant="caption" fontWeight={600}>{page} / {totalPages}</Typography>
						<IconButton size="small" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
							<FuseSvgIcon size={16}>lucide:chevron-right</FuseSvgIcon>
						</IconButton>
					</Stack>
				</Stack>
			)}
		</ReportShell>
	);
}