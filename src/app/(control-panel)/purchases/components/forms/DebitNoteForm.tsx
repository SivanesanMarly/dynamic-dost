import { useEffect } from "react";
import { useFormContext, useFieldArray, Controller } from "react-hook-form";
import {
  Autocomplete,
  Box,
  Button,
  Chip,
  Divider,
  FormControlLabel,
  IconButton,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { parseISO, format } from "date-fns";
import FuseSvgIcon from "@fuse/core/FuseSvgIcon";
import FormSection from "@/components/FormSection";
import SupplierSelect from "@/components/SupplierSelect";
import { usePurchaseReturns } from "../../api/hooks/usePurchaseReturns";
import { usePurchaseReturn } from "../../api/hooks/usePurchaseReturns";
import { usePurchaseInvoices } from "../../api/hooks/usePurchaseInvoices";
import { useProducts } from "@/app/(control-panel)/products/api/hooks/useProducts";
import { useUoms } from "@/app/(control-panel)/products/api/hooks/useUoms";
import { useTaxes } from "@/app/(control-panel)/accounting/api/hooks/useTaxes";

export default function DebitNoteForm() {
  const {
    control,
    watch,
    setValue,
    formState: { errors },
  } = useFormContext();
  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: "items",
  });
  const chargesFieldArray = useFieldArray({ control, name: "charges" });

  const supplierId = watch("supplier");
  const returnId = watch("purchase_return");
  const debitNoteType = watch("debit_note_type") ?? "standard";
  const isPriceAdjustment = debitNoteType === "price_adjustment";
  const items = watch("items") ?? [];
  const charges = watch("charges") ?? [];

  const { data: returnsData } = usePurchaseReturns({
    supplier: supplierId ?? undefined,
    status: "confirmed",
  });
  const returns = returnsData?.results ?? [];

  const { data: linkedReturn } = usePurchaseReturn(returnId);
  const { data: invoicesData } = usePurchaseInvoices({
    supplier: supplierId ?? undefined,
  });
  const invoices = invoicesData?.results ?? [];

  const { data: products = [] } = useProducts();
  const { data: uoms = [] } = useUoms();
  const { data: taxes = [] } = useTaxes();

  // Auto-fill items from linked Purchase Return (standard type only)
  useEffect(() => {
    if (!linkedReturn || isPriceAdjustment) return;
    replace(
      linkedReturn.items.map((item) => ({
        product: item.product,
        description: item.product_name ?? "",
        quantity: item.quantity,
        uom: item.uom,
        rate: item.rate,
        taxes: [],
        _product_name: item.product_name ?? "",
        _uom_name: item.uom_name ?? "",
      })),
    );
    if (linkedReturn.supplier) setValue("supplier", linkedReturn.supplier);
  }, [returnId, linkedReturn]);

  // When switching type, reset items to avoid stale qty/uom data
  const handleTypeChange = (_: React.MouseEvent<HTMLElement>, newType: string | null) => {
    if (!newType) return;
    setValue("debit_note_type", newType);
    replace([]);
    setValue("purchase_return", null);
  };

  // Compute totals
  const subtotal = items.reduce((sum: number, item: any) => {
    if (isPriceAdjustment) return sum + (Number(item.rate) || 0);
    return sum + (Number(item.quantity) * Number(item.rate) || 0);
  }, 0);

  const taxTotal = items.reduce(
    (sum: number, item: any) => sum + (Number(item.tax_amount) || 0),
    0,
  );

  const calculateChargeAmount = (index: number) => {
    const charge = watch(`charges.${index}`) || {};
    const base =
      charge.calculation_type === "percentage"
        ? (subtotal * Number(charge.rate || 0)) / 100
        : Number(charge.rate || 0);
    let chargeTax = 0;

    if (charge.taxable && charge.taxes?.length) {
      for (const taxId of charge.taxes) {
        const tax = taxes.find((t) => t.id === taxId);
        if (tax) chargeTax += base * (tax.rate / 100);
      }
    }

    return (base + chargeTax).toFixed(2);
  };

  const chargesTotal = charges.reduce(
    (sum: number, charge: { charge_type: string }, index: number) => {
      const val = Number(calculateChargeAmount(index));
      return charge.charge_type === "deduction" ? sum - val : sum + val;
    },
    0,
  );

  const grandTotal = subtotal + taxTotal + chargesTotal;

  const addBlankItem = () => {
    if (isPriceAdjustment) {
      append({ product: null, description: "", rate: 0, taxes: [], tax_amount: 0 });
    } else {
      append({ product: null, description: "", quantity: 1, uom: null, rate: 0, taxes: [], tax_amount: 0 });
    }
  };

  return (
    <div className="space-y-6 p-6">
      {/* --- Type toggle --- */}
      <FormSection title="Debit Note Type">
        <Controller
          name="debit_note_type"
          control={control}
          render={({ field }) => (
            <ToggleButtonGroup
              value={field.value ?? "standard"}
              exclusive
              onChange={handleTypeChange}
              size="small"
            >
              <ToggleButton value="standard">
                Standard (Return-based)
              </ToggleButton>
              <ToggleButton value="price_adjustment">
                Price Adjustment (No goods movement)
              </ToggleButton>
            </ToggleButtonGroup>
          )}
        />
        {isPriceAdjustment && (
          <Typography variant="body2" color="text.secondary" className="mt-2">
            Use this type when there is only a price correction — no items are physically returned.
          </Typography>
        )}
      </FormSection>

      {/* --- Header details --- */}
      <FormSection title="Debit Note Details">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Controller
            name="supplier"
            control={control}
            render={({ field }) => (
              <SupplierSelect
                value={field.value}
                onChange={(id) => {
                  field.onChange(id);
                  setValue("purchase_return", null);
                  setValue("invoice", null);
                  replace([]);
                }}
                error={!!errors.supplier}
                helperText={errors.supplier?.message as string}
                size="small"
              />
            )}
          />

          {/* Date */}
          <Controller
            name="date"
            control={control}
            render={({ field }) => (
              <DatePicker
                label="Date"
                value={field.value ? parseISO(field.value) : null}
                onChange={(d) =>
                  field.onChange(d ? format(d, "yyyy-MM-dd") : "")
                }
                slotProps={{
                  textField: {
                    size: "small",
                    fullWidth: true,
                    error: !!errors.date,
                    helperText: errors.date?.message as string,
                  },
                }}
              />
            )}
          />

          {/* Linked Purchase Return — only for standard type */}
          {!isPriceAdjustment && (
            <Controller
              name="purchase_return"
              control={control}
              render={({ field }) => (
                <Autocomplete
                  size="small"
                  options={returns}
                  getOptionLabel={(o) =>
                    `${o.return_number} — ₹${Number(o.total_amount ?? 0).toFixed(2)}`
                  }
                  value={returns.find((r) => r.id === field.value) ?? null}
                  onChange={(_, v) => field.onChange(v?.id ?? null)}
                  disabled={!supplierId}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Link to Purchase Return (optional)"
                      error={!!errors.purchase_return}
                      helperText={
                        (errors.purchase_return?.message as string) ||
                        (!supplierId ? "Select supplier first" : "")
                      }
                    />
                  )}
                />
              )}
            />
          )}

          {/* Linked Invoice */}
          <Controller
            name="invoice"
            control={control}
            render={({ field }) => (
              <Autocomplete
                size="small"
                options={invoices}
                getOptionLabel={(o) =>
                  `${o.invoice_number} — ₹${Number(o.grand_total ?? 0).toFixed(2)}`
                }
                value={invoices.find((inv) => inv.id === field.value) ?? null}
                onChange={(_, v) => field.onChange(v?.id ?? null)}
                disabled={!supplierId}
                renderInput={(params) => (
                  <TextField {...params} label="Link to Invoice (optional)" />
                )}
              />
            )}
          />

          <Controller
            name="reason"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Reason"
                size="small"
                fullWidth
                multiline
                rows={2}
                className="sm:col-span-2"
              />
            )}
          />

          <Controller
            name="remarks"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Remarks"
                size="small"
                fullWidth
                multiline
                rows={2}
              />
            )}
          />
        </div>
      </FormSection>

      {/* --- Items --- */}
      <FormSection title={isPriceAdjustment ? "Price Adjustment Lines" : "Items"} noDivider>
        <Box className="overflow-x-auto rounded border border-gray-200">
          <Table size="small">
            <TableHead>
              <TableRow className="bg-gray-50">
                <TableCell sx={{ minWidth: 180 }}>Product</TableCell>
                <TableCell sx={{ minWidth: 160 }}>Description</TableCell>
                {!isPriceAdjustment && (
                  <>
                    <TableCell sx={{ minWidth: 90 }}>UOM</TableCell>
                    <TableCell sx={{ minWidth: 100 }} align="right">Qty</TableCell>
                    <TableCell sx={{ minWidth: 110 }} align="right">Rate (₹)</TableCell>
                  </>
                )}
                {isPriceAdjustment && (
                  <TableCell sx={{ minWidth: 130 }} align="right">Adjustment Amt (₹)</TableCell>
                )}
                <TableCell sx={{ minWidth: 120 }}>Taxes</TableCell>
                <TableCell sx={{ minWidth: 110 }} align="right">Tax Amt</TableCell>
                <TableCell sx={{ minWidth: 110 }} align="right">Amount (₹)</TableCell>
                <TableCell sx={{ width: 48 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {fields.map((field, index) => {
                const qty = watch(`items.${index}.quantity`) ?? 1;
                const rate = watch(`items.${index}.rate`) ?? 0;
                const taxAmt = watch(`items.${index}.tax_amount`) ?? 0;
                const amount = isPriceAdjustment
                  ? Number(rate).toFixed(2)
                  : (Number(qty) * Number(rate)).toFixed(2);

                return (
                  <TableRow key={field.id} hover>
                    {/* Product */}
                    <TableCell>
                      <Controller
                        name={`items.${index}.product`}
                        control={control}
                        render={({ field: f }) => (
                          <Autocomplete
                            size="small"
                            options={products}
                            getOptionLabel={(o) => `[${o.id}] ${o.product_code} – ${o.name}`}
                            value={products.find((p) => p.id === f.value) ?? null}
                            onChange={(_, v) => {
                              f.onChange(v?.id ?? null);
                              setValue(`items.${index}.description`, v?.name ?? "");
                            }}
                            renderInput={(params) => (
                              <TextField {...params} placeholder="Product" />
                            )}
                            sx={{ minWidth: 220 }}
                          />
                        )}
                      />
                    </TableCell>

                    {/* Description */}
                    <TableCell>
                      <Controller
                        name={`items.${index}.description`}
                        control={control}
                        render={({ field: f }) => (
                          <TextField
                            {...f}
                            size="small"
                            placeholder="Description"
                            sx={{ minWidth: 140 }}
                          />
                        )}
                      />
                    </TableCell>

                    {/* Standard-only: UOM + Qty + Rate */}
                    {!isPriceAdjustment && (
                      <>
                        <TableCell>
                          <Controller
                            name={`items.${index}.uom`}
                            control={control}
                            render={({ field: f }) => (
                              <Autocomplete
                                size="small"
                                options={uoms}
                                getOptionLabel={(o) => o.name}
                                value={uoms.find((u) => u.id === f.value) ?? null}
                                onChange={(_, v) => f.onChange(v?.id ?? null)}
                                renderInput={(params) => (
                                  <TextField {...params} placeholder="UOM" />
                                )}
                                sx={{ minWidth: 80 }}
                              />
                            )}
                          />
                        </TableCell>

                        <TableCell align="right">
                          <Controller
                            name={`items.${index}.quantity`}
                            control={control}
                            render={({ field: f }) => (
                              <TextField
                                {...f}
                                type="number"
                                size="small"
                                inputProps={{ min: 0, step: "0.001", style: { textAlign: "right" } }}
                                sx={{ width: 90 }}
                              />
                            )}
                          />
                        </TableCell>

                        <TableCell align="right">
                          <Controller
                            name={`items.${index}.rate`}
                            control={control}
                            render={({ field: f }) => (
                              <TextField
                                {...f}
                                type="number"
                                size="small"
                                inputProps={{ min: 0, step: "0.01", style: { textAlign: "right" } }}
                                sx={{ width: 100 }}
                              />
                            )}
                          />
                        </TableCell>
                      </>
                    )}

                    {/* Price adjustment: direct amount entry (stored as rate, qty=1) */}
                    {isPriceAdjustment && (
                      <TableCell align="right">
                        <Controller
                          name={`items.${index}.rate`}
                          control={control}
                          render={({ field: f }) => (
                            <TextField
                              {...f}
                              type="number"
                              size="small"
                              inputProps={{ min: 0, step: "0.01", style: { textAlign: "right" } }}
                              sx={{ width: 120 }}
                              onChange={(e) => {
                                f.onChange(e);
                                // Recalc taxes on amount change
                                const newAmt = Number(e.target.value);
                                const selectedTaxIds = watch(`items.${index}.taxes`) ?? [];
                                let taxSum = 0;
                                selectedTaxIds.forEach((taxId: number) => {
                                  const tax = taxes.find((t) => t.id === taxId);
                                  if (tax) taxSum += newAmt * (tax.rate / 100);
                                });
                                setValue(`items.${index}.tax_amount`, parseFloat(taxSum.toFixed(2)));
                              }}
                            />
                          )}
                        />
                      </TableCell>
                    )}

                    {/* Taxes */}
                    <TableCell>
                      <Controller
                        name={`items.${index}.taxes`}
                        control={control}
                        render={({ field: f }) => (
                          <Autocomplete
                            multiple
                            size="small"
                            options={taxes}
                            getOptionLabel={(o) => `${o.name} (${o.rate}%)`}
                            value={taxes.filter((t) => (f.value ?? []).includes(t.id))}
                            onChange={(_, selected) => {
                              f.onChange(selected.map((t) => t.id));
                              const baseAmt = isPriceAdjustment
                                ? Number(rate)
                                : Number(qty) * Number(rate);
                              let taxSum = 0;
                              selected.forEach((t) => {
                                taxSum += baseAmt * (t.rate / 100);
                              });
                              setValue(
                                `items.${index}.tax_amount`,
                                parseFloat(taxSum.toFixed(2)),
                              );
                            }}
                            renderTags={(vals, getTagProps) =>
                              vals.map((t, i) => (
                                <Chip
                                  {...getTagProps({ index: i })}
                                  key={t.id}
                                  label={`${t.name} ${t.rate}%`}
                                  size="small"
                                />
                              ))
                            }
                            renderInput={(params) => (
                              <TextField {...params} placeholder="Taxes" />
                            )}
                            sx={{ minWidth: 160 }}
                          />
                        )}
                      />
                    </TableCell>

                    {/* Tax amount */}
                    <TableCell align="right">
                      <Typography variant="body2" color="text.secondary">
                        {Number(taxAmt).toFixed(2)}
                      </Typography>
                    </TableCell>

                    {/* Amount */}
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={500}>
                        {amount}
                      </Typography>
                    </TableCell>

                    {/* Remove */}
                    <TableCell>
                      <Tooltip title="Remove">
                        <IconButton size="small" color="error" onClick={() => remove(index)}>
                          <FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}

              {fields.length === 0 && (
                <TableRow>
                  <TableCell colSpan={isPriceAdjustment ? 7 : 9} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary" variant="body2">
                      {isPriceAdjustment
                        ? 'No adjustment lines added. Click "Add Line" to begin.'
                        : 'No items added. Click "Add Item" or link to a Purchase Return.'}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Box>

        <Button
          size="small"
          startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
          onClick={addBlankItem}
          className="mt-3"
        >
          {isPriceAdjustment ? "Add Line" : "Add Item"}
        </Button>

        {/* Totals summary */}
        {fields.length > 0 && (
          <>
            <Divider className="my-4" />
            <div className="flex justify-end">
              <div className="w-64 space-y-1">
                <div className="flex justify-between">
                  <Typography variant="body2" color="text.secondary">
                    {isPriceAdjustment ? "Adjustment Total" : "Subtotal"}
                  </Typography>
                  <Typography variant="body2">
                    ₹{subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </Typography>
                </div>
                <div className="flex justify-between">
                  <Typography variant="body2" color="text.secondary">Tax</Typography>
                  <Typography variant="body2">
                    ₹{taxTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </Typography>
                </div>
                {chargesTotal !== 0 && (
                  <div className="flex justify-between">
                    <Typography variant="body2" color="text.secondary">Charges</Typography>
                    <Typography
                      variant="body2"
                      color={chargesTotal >= 0 ? "text.primary" : "error.main"}
                    >
                      {chargesTotal >= 0 ? "+" : ""}₹
                      {Math.abs(chargesTotal).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </Typography>
                  </div>
                )}
                <Divider />
                <div className="flex justify-between">
                  <Typography variant="subtitle2" fontWeight={700}>Grand Total</Typography>
                  <Typography variant="subtitle2" fontWeight={700}>
                    ₹{grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </Typography>
                </div>
              </div>
            </div>
          </>
        )}
      </FormSection>

      {/* --- Other Charges --- */}
      <FormSection title="Other Charges">
        {chargesFieldArray.fields.map((charge, index) => (
          <div key={charge.id} className="flex flex-wrap items-center gap-3">
            <Controller
              name={`charges.${index}.name`}
              control={control}
              render={({ field }) => (
                <TextField {...field} label="Charge Name" size="small" sx={{ width: 180 }} />
              )}
            />
            <Controller
              name={`charges.${index}.charge_type`}
              control={control}
              defaultValue="addition"
              render={({ field }) => (
                <TextField
                  {...field}
                  select
                  label="Type"
                  size="small"
                  SelectProps={{ native: true }}
                  sx={{ width: 130 }}
                >
                  <option value="addition">Addition</option>
                  <option value="deduction">Deduction</option>
                </TextField>
              )}
            />
            <Controller
              name={`charges.${index}.calculation_type`}
              control={control}
              defaultValue="fixed"
              render={({ field }) => (
                <TextField
                  {...field}
                  select
                  label="Calculation"
                  size="small"
                  SelectProps={{ native: true }}
                  sx={{ width: 130 }}
                >
                  <option value="fixed">Fixed</option>
                  <option value="percentage">Percentage</option>
                </TextField>
              )}
            />
            <Controller
              name={`charges.${index}.rate`}
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Rate"
                  type="number"
                  size="small"
                  inputProps={{ min: 0, step: "0.01" }}
                  sx={{ width: 110 }}
                />
              )}
            />
            <Controller
              name={`charges.${index}.taxable`}
              control={control}
              defaultValue={false}
              render={({ field }) => (
                <FormControlLabel
                  control={
                    <Switch
                      size="small"
                      checked={!!field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                    />
                  }
                  label="Taxable"
                />
              )}
            />
            <Controller
              name={`charges.${index}.taxes`}
              control={control}
              render={({ field }) => (
                <Autocomplete
                  multiple
                  size="small"
                  options={taxes}
                  getOptionLabel={(o) => `${o.name} (${o.rate}%)`}
                  value={taxes.filter((t) => (field.value ?? []).includes(t.id))}
                  onChange={(_, selected) => field.onChange(selected.map((t) => t.id))}
                  renderTags={(vals, getTagProps) =>
                    vals.map((t, i) => (
                      <Chip
                        {...getTagProps({ index: i })}
                        key={t.id}
                        label={`${t.name} ${t.rate}%`}
                        size="small"
                      />
                    ))
                  }
                  renderInput={(params) => (
                    <TextField {...params} placeholder="Taxes" />
                  )}
                  sx={{ minWidth: 160 }}
                />
              )}
            />
            <TextField
              label="Amount"
              value={calculateChargeAmount(index)}
              size="small"
              InputProps={{ readOnly: true }}
              InputLabelProps={{ shrink: true }}
              sx={{ width: 110 }}
            />
            <Tooltip title="Remove">
              <IconButton
                size="small"
                color="error"
                onClick={() => chargesFieldArray.remove(index)}
              >
                <FuseSvgIcon size={16}>lucide:trash-2</FuseSvgIcon>
              </IconButton>
            </Tooltip>
          </div>
        ))}

        <Button
          size="small"
          startIcon={<FuseSvgIcon size={16}>lucide:plus</FuseSvgIcon>}
          onClick={() =>
            chargesFieldArray.append({
              name: "",
              charge_type: "addition",
              calculation_type: "fixed",
              rate: 0,
              taxable: false,
              taxes: [],
            })
          }
          className="mt-2"
        >
          Add Charge
        </Button>
      </FormSection>
    </div>
  );
}
