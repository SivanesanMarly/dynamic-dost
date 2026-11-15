// src/app/(control-panel)/products/components/ui/ProductUOMsSection.tsx
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import StarIcon from '@mui/icons-material/Star';
import {
	Alert, Autocomplete, Box, Button, Checkbox, CircularProgress, Dialog,
	DialogActions, DialogContent, DialogTitle, FormControl, FormControlLabel,
	FormLabel, IconButton, Paper, Table, TableBody, TableCell, TableHead,
	TableRow, TextField, Tooltip, Typography
} from '@mui/material';
import { useSnackbar } from 'notistack';
import { useState } from 'react';
import { useCreateProductUOM } from '../../api/hooks/useCreateProductUOM';
import { useDeleteProductUOM } from '../../api/hooks/useDeleteProductUOM';
import { useProductUOMs } from '../../api/hooks/useProductUOMs';
import { useUpdateProductUOM } from '../../api/hooks/useUpdateProductUOM';
import { useUoms } from '../../api/hooks/useUoms';
import { ProductUOM, UnitOfMeasure } from '../../api/types';
import { ADMIN_ACCENTS } from '@/components/admin/AdminUI';

const accent = ADMIN_ACCENTS.products;

interface FormState {
	uom: UnitOfMeasure | null;
	conversion_factor: string;
	weight_grams: string;
	is_primary: boolean;
}

interface DialogState {
	open: boolean;
	mode: 'add' | 'edit';
	record: ProductUOM | null;
}

const emptyForm: FormState = { uom: null, conversion_factor: '', weight_grams: '', is_primary: false };

function ProductUOMsSection({ productId }: { productId: number }) {
	const { enqueueSnackbar } = useSnackbar();
	const { data: uomConversions, isLoading } = useProductUOMs(productId);
	const { data: uoms = [] } = useUoms();
	const createMutation = useCreateProductUOM(productId);
	const updateMutation = useUpdateProductUOM(productId);
	const deleteMutation = useDeleteProductUOM(productId);

	const [dialog, setDialog] = useState<DialogState>({ open: false, mode: 'add', record: null });
	const [form, setForm] = useState<FormState>(emptyForm);
	const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
	const [confirmId, setConfirmId] = useState<number | null>(null);

	const openAdd = () => { setForm(emptyForm); setErrors({}); setDialog({ open: true, mode: 'add', record: null }); };
	const openEdit = (r: ProductUOM) => {
		setForm({
			uom: uoms.find((u) => u.id === r.uom) ?? null,
			conversion_factor: r.conversion_factor,
			weight_grams: r.weight_grams,
			is_primary: r.is_primary
		});
		setErrors({});
		setDialog({ open: true, mode: 'edit', record: r });
	};
	const closeDialog = () => setDialog((d) => ({ ...d, open: false }));

	const validate = () => {
		const e: Partial<Record<keyof FormState, string>> = {};
		if (!form.uom) e.uom = 'UOM is required';
		const cf = parseFloat(form.conversion_factor);
		if (form.conversion_factor === '' || isNaN(cf) || cf <= 0) e.conversion_factor = 'Must be > 0';
		const wg = parseFloat(form.weight_grams);
		if (form.weight_grams === '' || isNaN(wg) || wg < 0) e.weight_grams = 'Must be ≥ 0';
		setErrors(e);
		return Object.keys(e).length === 0;
	};

	const handleSave = async () => {
		if (!validate()) return;
		const payload = {
			product: productId,
			uom: form.uom!.id,
			conversion_factor: form.conversion_factor,
			weight_grams: form.weight_grams,
			is_primary: form.is_primary
		};
		try {
			if (dialog.mode === 'add') {
				await createMutation.mutateAsync(payload);
				enqueueSnackbar('UOM conversion added', { variant: 'success' });
			} else {
				await updateMutation.mutateAsync({ id: dialog.record!.id, data: payload });
				enqueueSnackbar('UOM conversion updated', { variant: 'success' });
			}
			closeDialog();
		} catch {
			enqueueSnackbar('Save failed', { variant: 'error' });
		}
	};

	const handleDelete = async (id: number) => {
		try {
			await deleteMutation.mutateAsync(id);
			enqueueSnackbar('UOM conversion removed', { variant: 'success' });
			setConfirmId(null);
		} catch {
			enqueueSnackbar('Delete failed', { variant: 'error' });
		}
	};

	const isSaving = createMutation.isPending || updateMutation.isPending;

	return (
		<>
			<Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
				<Box sx={{
					display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5,
					px: { xs: 2, sm: 3 }, py: 2, borderBottom: 1, borderColor: 'divider'
				}}>
					<Box sx={{
						width: 34, height: 34, borderRadius: 2, bgcolor: accent.tint,
						color: accent.solid, display: 'flex', alignItems: 'center', justifyContent: 'center'
					}}>
						<Box component="span" sx={{ fontWeight: 800, fontSize: 14 }}>UOM</Box>
					</Box>
					<Box sx={{ flex: '1 1 160px', minWidth: 0 }}>
						<Typography sx={{ fontWeight: 700, fontSize: 15 }}>UOM conversions & weight</Typography>
						<Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
							Conversion factor and weight in grams for each unit
						</Typography>
					</Box>
					<Button
						variant="outlined"
						size="small"
						startIcon={<AddIcon />}
						onClick={openAdd}
						sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
					>
						Add UOM
					</Button>
				</Box>
				<Box sx={{ p: { xs: 2, sm: 3 } }}>
					{isLoading ? (
						<Box className="flex justify-center py-6"><CircularProgress size={24} /></Box>
					) : !uomConversions?.length ? (
						<Typography variant="body2" color="text.secondary" className="py-4 text-center">
							No UOM conversions yet. Click "Add UOM" to get started.
						</Typography>
					) : (
						<Table size="small">
							<TableHead>
								<TableRow>
									<TableCell>UOM</TableCell>
									<TableCell align="right">Conversion factor</TableCell>
									<TableCell align="right">Weight (g)</TableCell>
									<TableCell align="center">Primary</TableCell>
									<TableCell align="right">Actions</TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{uomConversions.map((row) => (
									<TableRow key={row.id} hover>
										<TableCell>
											<span className="font-mono font-semibold">{row.uom_code}</span>
											<span className="ml-1 text-xs text-gray-500">{row.uom_name}</span>
										</TableCell>
										<TableCell align="right">
											<span className="font-mono">
												{parseFloat(row.conversion_factor).toLocaleString(undefined, { maximumFractionDigits: 6 })}
											</span>
										</TableCell>
										<TableCell align="right">
											<span className="font-mono">
												{parseFloat(row.weight_grams).toLocaleString(undefined, { maximumFractionDigits: 4 })} g
											</span>
										</TableCell>
										<TableCell align="center">
											{row.is_primary && (
												<Tooltip title="Primary / base UOM">
													<StarIcon fontSize="small" color="warning" />
												</Tooltip>
											)}
										</TableCell>
										<TableCell align="right">
											<Tooltip title="Edit">
												<IconButton size="small" onClick={() => openEdit(row)}>
													<EditIcon fontSize="small" />
												</IconButton>
											</Tooltip>
											<Tooltip title="Delete">
												<IconButton size="small" color="error" onClick={() => setConfirmId(row.id)}>
													<DeleteIcon fontSize="small" />
												</IconButton>
											</Tooltip>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</Box>
			</Paper>

			{/* Add/Edit Dialog */}
			<Dialog open={dialog.open} onClose={closeDialog} fullWidth maxWidth="sm">
				<DialogTitle sx={{ fontWeight: 700 }}>
					{dialog.mode === 'add' ? 'Add UOM conversion' : 'Edit UOM conversion'}
				</DialogTitle>
				<DialogContent className="flex flex-col gap-4 pt-4!">
					<FormControl fullWidth error={!!errors.uom}>
						<FormLabel>Unit of measure</FormLabel>
						<Autocomplete
							disablePortal
							options={uoms}
							value={form.uom}
							onChange={(_, v) => setForm((f) => ({ ...f, uom: v }))}
							getOptionLabel={(o) => `${o.name} (${o.code})`}
							isOptionEqualToValue={(a, b) => a.id === b.id}
							renderInput={(params) => (
								<TextField
									{...params}
									error={!!errors.uom}
									helperText={errors.uom}
									placeholder="Select UOM"
								/>
							)}
						/>
					</FormControl>
					<FormControl fullWidth error={!!errors.conversion_factor}>
						<FormLabel>Conversion factor</FormLabel>
						<TextField
							type="number"
							value={form.conversion_factor}
							onChange={(e) => setForm((f) => ({ ...f, conversion_factor: e.target.value }))}
							error={!!errors.conversion_factor}
							helperText={errors.conversion_factor || '1 [this UOM] = factor × [base UOM]'}
							slotProps={{ htmlInput: { step: 'any', min: 0 } }}
						/>
					</FormControl>
					<FormControl fullWidth error={!!errors.weight_grams}>
						<FormLabel>Weight per unit (grams)</FormLabel>
						<TextField
							type="number"
							value={form.weight_grams}
							onChange={(e) => setForm((f) => ({ ...f, weight_grams: e.target.value }))}
							error={!!errors.weight_grams}
							helperText={errors.weight_grams || 'Weight of 1 unit of this UOM in grams'}
							slotProps={{ htmlInput: { step: 'any', min: 0 } }}
						/>
					</FormControl>
					<FormControlLabel
						control={
							<Checkbox
								checked={form.is_primary}
								onChange={(e) => setForm((f) => ({ ...f, is_primary: e.target.checked }))}
							/>
						}
						label="Mark as primary / base UOM (conversion factor = 1)"
					/>
				</DialogContent>
				<DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
					<Button onClick={closeDialog} disabled={isSaving} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>
						Cancel
					</Button>
					<Button
						variant="contained" onClick={handleSave} disabled={isSaving}
						startIcon={isSaving ? <CircularProgress size={16} /> : null}
						disableElevation
						sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
					>
						Save
					</Button>
				</DialogActions>
			</Dialog>

			<Dialog open={confirmId !== null} onClose={() => setConfirmId(null)} maxWidth="xs">
				<DialogTitle sx={{ fontWeight: 700 }}>Remove UOM conversion?</DialogTitle>
				<DialogContent>
					<Alert severity="warning" sx={{ borderRadius: 2 }}>
						This UOM conversion will be permanently removed from the item.
					</Alert>
				</DialogContent>
				<DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
					<Button onClick={() => setConfirmId(null)} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>
						Cancel
					</Button>
					<Button
						color="error" variant="contained" disableElevation
						onClick={() => confirmId !== null && handleDelete(confirmId)}
						disabled={deleteMutation.isPending}
						sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
					>
						{deleteMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Remove'}
					</Button>
				</DialogActions>
			</Dialog>
		</>
	);
}

export default ProductUOMsSection;