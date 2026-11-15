import { useState } from 'react';
import {
  Autocomplete, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  IconButton, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography
} from '@mui/material';
import { useSnackbar } from 'notistack';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { FormCard } from 'src/components/page-kit/FormCard';
import ConfirmDialog from 'src/components/page-kit/ConfirmDialog';
import {
  useProductMinimumStocks,
  useCreateProductMinimumStock,
  useUpdateProductMinimumStock,
  useDeleteProductMinimumStock
} from '../../api/hooks/useProductMinimumStocks';
import { useUoms } from '../../api/hooks/useUoms';
import { ProductMinimumStock, UnitOfMeasure } from '../../api/types';

type FormState = { uom: UnitOfMeasure | null; quantity: string };
type DialogState = { open: boolean; mode: 'add' | 'edit'; record: ProductMinimumStock | null };
const emptyForm: FormState = { uom: null, quantity: '' };

export default function ProductMinimumStockSection({ productId }: { productId: number }) {
  const { enqueueSnackbar } = useSnackbar();
  const { data: stocks = [], isLoading } = useProductMinimumStocks(productId);
  const { data: uoms = [] } = useUoms();
  const createStock = useCreateProductMinimumStock();
  const updateStock = useUpdateProductMinimumStock();
  const deleteStock = useDeleteProductMinimumStock(productId);

  const [dialog, setDialog] = useState<DialogState>({ open: false, mode: 'add', record: null });
  const [form, setForm] = useState<FormState>(emptyForm);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const closeDialog = () => setDialog((d) => ({ ...d, open: false }));

  const openAdd = () => {
    setForm(emptyForm);
    setDialog({ open: true, mode: 'add', record: null });
  };
  const openEdit = (rec: ProductMinimumStock) => {
    setForm({ uom: uoms.find((u) => u.id === rec.uom) ?? null, quantity: String(rec.quantity) });
    setDialog({ open: true, mode: 'edit', record: rec });
  };

  const handleSave = async () => {
    if (!form.uom) return void enqueueSnackbar('Choose a unit of measure', { variant: 'error' });
    const qty = parseFloat(form.quantity);
    if (isNaN(qty) || qty <= 0) return void enqueueSnackbar('Quantity must be greater than 0', { variant: 'error' });
    try {
      if (dialog.mode === 'add') {
        await createStock.mutateAsync({ product: productId, uom: form.uom.id, quantity: qty });
        enqueueSnackbar('Minimum stock added', { variant: 'success' });
      } else {
        await updateStock.mutateAsync({ id: dialog.record!.id!, data: { product: productId, uom: form.uom.id, quantity: qty } });
        enqueueSnackbar('Minimum stock updated', { variant: 'success' });
      }
      closeDialog();
    } catch {
      enqueueSnackbar('Could not save minimum stock', { variant: 'error' });
    }
  };

  const handleDelete = async () => {
    if (deleteId === null) return;
    try {
      await deleteStock.mutateAsync(deleteId);
      enqueueSnackbar('Minimum stock removed', { variant: 'success' });
      setDeleteId(null);
    } catch {
      enqueueSnackbar('Could not remove minimum stock', { variant: 'error' });
    }
  };

  return (
    <>
      <FormCard
        title="Minimum stock"
        description="Alert level for each unit"
        icon="lucide:bell-ring"
        action={
          <Button size="small" variant="outlined" startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>} onClick={openAdd}>
            Add
          </Button>
        }
      >
        {isLoading ? (
          <div className="flex justify-center py-4"><CircularProgress size={24} /></div>
        ) : stocks.length === 0 ? (
          <div className="flex flex-col items-center gap-1 py-4 text-center">
            <FuseSvgIcon className="text-slate-300" size={28}>lucide:bell-off</FuseSvgIcon>
            <Typography variant="body2" color="text.secondary">No minimum levels set yet</Typography>
          </div>
        ) : (
          <div className="-mx-1 overflow-x-auto">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Unit</TableCell>
                  <TableCell align="right">Min. quantity</TableCell>
                  <TableCell align="right" sx={{ width: 84 }} />
                </TableRow>
              </TableHead>
              <TableBody>
                {stocks.map((s) => (
                  <TableRow key={s.id} hover>
                    <TableCell className="font-semibold">{s.uom_name}</TableCell>
                    <TableCell align="right" className="tabular-nums">{Number(s.quantity).toLocaleString('en-IN')}</TableCell>
                    <TableCell align="right" className="whitespace-nowrap">
                      <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => openEdit(s)}><FuseSvgIcon size={16}>lucide:pencil</FuseSvgIcon></IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" color="error" onClick={() => setDeleteId(s.id!)}><FuseSvgIcon size={16}>lucide:trash</FuseSvgIcon></IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </FormCard>

      <Dialog open={dialog.open} onClose={closeDialog} maxWidth="xs" fullWidth>
        <DialogTitle>{dialog.mode === 'add' ? 'Add minimum stock' : 'Edit minimum stock'}</DialogTitle>
        <DialogContent className="flex flex-col gap-4 pt-4!">
          <Autocomplete
            options={uoms}
            value={form.uom}
            onChange={(_, val) => setForm((f) => ({ ...f, uom: val }))}
            getOptionLabel={(u) => `${u.name} (${u.code})`}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            renderInput={(params) => <TextField {...params} label="Unit of measure" />}
          />
          <TextField
            label="Minimum quantity"
            type="number"
            value={form.quantity}
            onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
            slotProps={{ htmlInput: { min: 0, step: 0.001 } }}
          />
        </DialogContent>
        <DialogActions className="px-6 pb-4">
          <Button color="inherit" onClick={closeDialog}>Cancel</Button>
          <Button variant="contained" color="secondary" onClick={handleSave} disabled={createStock.isPending || updateStock.isPending}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={deleteId !== null}
        title="Remove minimum stock?"
        message="This alert level will be removed for the selected unit."
        confirmLabel="Remove"
        loading={deleteStock.isPending}
        onConfirm={handleDelete}
        onClose={() => setDeleteId(null)}
      />
    </>
  );
}
